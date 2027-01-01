import {
  EmailAuthProvider,
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { deleteObject, listAll, ref } from 'firebase/storage';
import {
  auth,
  db,
  functions,
  googleProvider,
  handleFirestoreError,
  OperationType,
  storage,
} from '../firebase';

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 15;
export const USERNAME_REGEX = /^[A-Za-z0-9_.]{3,15}$/;
const USERNAME_ALLOWED_CHARS_RE = /^[A-Za-z0-9_.]+$/;
export const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_DATA_URL_MAX_CHARS = 45000;
const AVATAR_TARGET_DATA_URL_CHARS = 24000;
const AVATAR_DATA_URL_RE = /^data:(image\/(?:webp|jpeg|png));base64,[A-Za-z0-9+/=]+$/;

const ALLOWED_PHOTO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function validateProfilePhotoFile(file: File): string | null {
  if (!ALLOWED_PHOTO_MIME_TYPES.has(file.type.toLowerCase())) {
    return 'Please choose a JPG, PNG, WebP, or GIF image.';
  }
  if (file.size > PROFILE_PHOTO_MAX_BYTES) {
    return 'Please choose an image smaller than 5 MB.';
  }
  return null;
}

export function sanitizeUsernameInput(raw: string): { value: string; stripped: boolean } {
  const hasInvalidChars = /[^A-Za-z0-9_.]/.test(raw);
  const cleaned = raw.replace(/[^A-Za-z0-9_.]/g, '').slice(0, USERNAME_MAX_LENGTH);
  return { value: cleaned, stripped: hasInvalidChars };
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  username: string;
  usernameLower: string;
  photoURL: string;
  dateOfBirth: string;
  /** Strictly derived from dateOfBirth — never persisted or manually edited. */
  age: number | null;
  gender: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuthProviderInfo {
  hasPassword: boolean;
  hasGoogle: boolean;
  isGoogleOnly: boolean;
}

export interface UsernameValidationResult {
  valid: boolean;
  username: string;
  usernameLower: string;
  error?: string;
}

export interface UsernameAvailabilityResult {
  available: boolean;
  normalizedLower: string;
  error?: string;
}

export function getAuthProviderInfo(user: User | null): AuthProviderInfo {
  if (!user) return { hasPassword: false, hasGoogle: false, isGoogleOnly: false };
  const ids = user.providerData.map((p) => p.providerId);
  const hasPassword = ids.includes('password');
  const hasGoogle = ids.includes('google.com');
  return {
    hasPassword,
    hasGoogle,
    isGoogleOnly: hasGoogle && !hasPassword,
  };
}

/**
 * Validates username without silently altering characters.
 * Allowed: letters, numbers, underscores (_), and full stops (.), 3–15 chars.
 */
export function validateUsernameFormat(raw: string): UsernameValidationResult {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (!trimmed) {
    return {
      valid: false,
      username: trimmed,
      usernameLower: lower,
      error: 'Please enter a username.',
    };
  }
  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      username: trimmed,
      usernameLower: lower,
      error: 'Usernames cannot contain spaces.',
    };
  }
  if (trimmed.length < USERNAME_MIN_LENGTH) {
    return {
      valid: false,
      username: trimmed,
      usernameLower: lower,
      error: `Username must be at least ${USERNAME_MIN_LENGTH} characters.`,
    };
  }
  if (trimmed.length > USERNAME_MAX_LENGTH) {
    return {
      valid: false,
      username: trimmed,
      usernameLower: lower,
      error: `Username must be ${USERNAME_MAX_LENGTH} characters or fewer.`,
    };
  }
  if (!USERNAME_ALLOWED_CHARS_RE.test(trimmed) || !USERNAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      username: trimmed,
      usernameLower: lower,
      error: 'Use only English letters, numbers, underscores (_), and full stops (.).',
    };
  }
  return { valid: true, username: trimmed, usernameLower: lower };
}

/**
 * Checks case-insensitive availability against /usernames/{usernameLower} (no PII).
 */
export async function checkUsernameAvailability(
  rawUsername: string,
  currentUid?: string
): Promise<UsernameAvailabilityResult> {
  const check = validateUsernameFormat(rawUsername);
  if (!check.valid) {
    return {
      available: false,
      normalizedLower: check.usernameLower,
      error: check.error,
    };
  }
  try {
    const snap = await getDoc(doc(db, 'usernames', check.usernameLower));
    if (!snap.exists()) {
      return { available: true, normalizedLower: check.usernameLower };
    }
    const data = snap.data() as { uid?: string };
    if (currentUid && data.uid === currentUid) {
      return { available: true, normalizedLower: check.usernameLower };
    }
    return {
      available: false,
      normalizedLower: check.usernameLower,
      error: 'That username is already taken.',
    };
  } catch {
    return {
      available: false,
      normalizedLower: check.usernameLower,
      error: 'Could not check username availability right now.',
    };
  }
}

/**
 * Calculates age accurately from an ISO YYYY-MM-DD date of birth.
 */
export function calculateAgeFromDob(dob: string): number | null {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [y, m, d] = dob.split('-').map(Number);
  if (!y || !m || !d) return null;
  const birth = new Date(y, m - 1, d);
  if (
    birth.getFullYear() !== y ||
    birth.getMonth() !== m - 1 ||
    birth.getDate() !== d
  ) {
    return null;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (birth > today) return null;
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() - (m - 1);
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : null;
}

function isStorageBucketMissingError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code) : '';
  const status = 'status_' in error ? Number((error as { status_?: unknown }).status_) : 0;
  return (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    (code === 'storage/unknown' && status === 404)
  );
}

export function mapAuthError(error: unknown): string {
  if (error instanceof Error && error.name === 'StorageNotConfiguredError') {
    return error.message;
  }

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');

  if (isStorageBucketMissingError(error)) {
    console.warn('Firebase Storage bucket is not provisioned yet (HTTP 404). Enable Storage in Firebase Console and deploy storage.rules.');
    return 'Profile photo storage is not enabled in Firebase Console for this project yet. Your previous photo was kept.';
  }

  // Log unexpected technical error details for debugging without exposing raw Firebase payloads to users
  if (error) {
    console.warn('Auth/Storage/Profile error:', { code, message: rawMessage });
  }

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Those sign-in details did not match.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/requires-recent-login':
      return 'Please confirm your password or sign in again to continue.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Could not reach the authentication service. Check your connection and try again.';
    case 'auth/invalid-new-email':
      return 'Please enter a valid new email address.';
    case 'storage/unauthorized':
      return 'Photo upload is blocked by Firebase Storage permissions. Please check Storage rules.';
    case 'storage/unauthenticated':
      return 'Please sign in again before uploading a profile photo.';
    case 'storage/bucket-not-found':
    case 'storage/project-not-found':
      return 'Firebase Storage is not set up for this project yet. Enable Storage in the Firebase Console to upload photos.';
    case 'storage/unknown':
      return 'Profile photo upload could not reach Firebase Storage. Make sure Storage is enabled and Storage rules are deployed in the Firebase Console.';
    case 'storage/canceled':
      return 'Photo upload was cancelled.';
    case 'storage/quota-exceeded':
      return 'Storage quota has been reached. Please try again later.';
    case 'storage/retry-limit-exceeded':
      return 'Upload timed out. Check your connection and try again.';
    case 'permission-denied':
      return 'You do not have permission to make this change right now.';
    default: {
      // Never leak raw Firebase error codes, stack traces, or serialized JSON payloads to the UI
      if (
        !rawMessage ||
        rawMessage.startsWith('Firebase:') ||
        rawMessage.includes('storage/') ||
        rawMessage.includes('auth/') ||
        rawMessage.includes('firestore') ||
        rawMessage.trim().startsWith('{') ||
        rawMessage.includes('Missing or insufficient permissions')
      ) {
        return 'Something went wrong. Please try again.';
      }
      return rawMessage;
    }
  }
}

async function loadUserAvatarDataUrl(uid: string): Promise<string> {
  try {
    const snap = await getDoc(doc(db, 'userAvatars', uid));
    if (!snap.exists()) return '';
    const data = snap.data() as { dataUrl?: unknown };
    return typeof data.dataUrl === 'string' && AVATAR_DATA_URL_RE.test(data.dataUrl)
      ? data.dataUrl
      : '';
  } catch {
    return '';
  }
}

export async function loadUserProfile(user: User): Promise<UserProfileRecord> {
  const docRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  const fallback: UserProfileRecord = {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || user.email?.split('@')[0] || 'Creator',
    username: '',
    usernameLower: '',
    photoURL: user.photoURL || '',
    dateOfBirth: '',
    age: null,
    gender: '',
  };
  try {
    const [snap, avatarDataUrl] = await Promise.all([
      getDoc(docRef),
      loadUserAvatarDataUrl(user.uid),
    ]);
    if (!snap.exists()) {
      return avatarDataUrl ? { ...fallback, photoURL: avatarDataUrl } : fallback;
    }
    const data = snap.data() as Partial<UserProfileRecord>;
    const dob = typeof data.dateOfBirth === 'string' ? data.dateOfBirth : '';
    const rawUsername = typeof data.username === 'string' ? data.username : '';
    const rawLower =
      typeof data.usernameLower === 'string'
        ? data.usernameLower
        : rawUsername.toLowerCase();
    const profilePhoto =
      typeof data.photoURL === 'string' ? data.photoURL : fallback.photoURL;
    return {
      uid: user.uid,
      email: user.email || data.email || '',
      displayName: data.displayName || fallback.displayName,
      username: rawUsername,
      usernameLower: rawLower,
      photoURL: avatarDataUrl || profilePhoto,
      dateOfBirth: dob,
      age: calculateAgeFromDob(dob),
      gender: typeof data.gender === 'string' ? data.gender : '',
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function ensureUserProfileDoc(
  user: User,
  fallbackDisplayName?: string
): Promise<UserProfileRecord> {
  const refDoc = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  const email = user.email || '';
  if (!email) {
    return {
      uid: user.uid,
      email: '',
      displayName: user.displayName || fallbackDisplayName || 'Creator',
      username: '',
      usernameLower: '',
      photoURL: user.photoURL || '',
      dateOfBirth: '',
      age: null,
      gender: '',
    };
  }
  try {
    const [snap, avatarDataUrl] = await Promise.all([
      getDoc(refDoc),
      loadUserAvatarDataUrl(user.uid),
    ]);
    const displayName = (
      user.displayName ||
      fallbackDisplayName ||
      email.split('@')[0] ||
      'Creator'
    ).slice(0, 120);
    const authPhotoURL = (user.photoURL || '').slice(0, 1000);
    if (!snap.exists()) {
      const created: UserProfileRecord = {
        uid: user.uid,
        email,
        displayName,
        username: '',
        usernameLower: '',
        photoURL: avatarDataUrl || authPhotoURL,
        dateOfBirth: '',
        age: null,
        gender: '',
      };
      await setDoc(refDoc, {
        uid: created.uid,
        email: created.email,
        displayName: created.displayName,
        username: '',
        usernameLower: '',
        photoURL: authPhotoURL,
        dateOfBirth: '',
        gender: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return created;
    } else {
      const data = snap.data() as Partial<UserProfileRecord>;
      const nextEmail = email;
      const nextName = data.displayName || displayName;
      const storedPhoto = typeof data.photoURL === 'string' ? data.photoURL : '';
      const nextProfilePhoto = storedPhoto || authPhotoURL || '';
      const dob = typeof data.dateOfBirth === 'string' ? data.dateOfBirth : '';
      const rawUsername = typeof data.username === 'string' ? data.username : '';
      const rawLower =
        typeof data.usernameLower === 'string'
          ? data.usernameLower
          : rawUsername.toLowerCase();
      if (data.email !== nextEmail || !data.displayName) {
        await updateDoc(refDoc, {
          email: nextEmail,
          displayName: nextName,
          photoURL: nextProfilePhoto,
          updatedAt: serverTimestamp(),
        });
      }
      return {
        uid: user.uid,
        email: nextEmail,
        displayName: nextName,
        username: rawUsername,
        usernameLower: rawLower,
        photoURL: avatarDataUrl || nextProfilePhoto,
        dateOfBirth: dob,
        age: calculateAgeFromDob(dob),
        gender: typeof data.gender === 'string' ? data.gender : '',
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Registers an email/password account and atomically reserves the case-insensitive
 * unique username in /usernames/{usernameLower} (zero email PII stored there).
 */
export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
  username: string
): Promise<User> {
  const cleanName = displayName.trim().slice(0, 120);
  if (!cleanName) {
    throw new Error('Please enter your name.');
  }
  const uCheck = validateUsernameFormat(username);
  if (!uCheck.valid) {
    throw new Error(uCheck.error || 'Please choose a valid username.');
  }

  // Check username availability BEFORE creating the Auth user
  const availability = await checkUsernameAvailability(uCheck.username);
  if (!availability.available) {
    throw new Error(availability.error || 'That username is already taken.');
  }

  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const uid = cred.user.uid;
  const userDocRef = doc(db, 'users', uid);
  const usernameDocRef = doc(db, 'usernames', uCheck.usernameLower);

  try {
    await runTransaction(db, async (tx) => {
      const existingUsername = await tx.get(usernameDocRef);
      if (existingUsername.exists()) {
        throw new Error('USERNAME_TAKEN');
      }
      tx.set(usernameDocRef, {
        uid,
        usernameLower: uCheck.usernameLower,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.set(userDocRef, {
        uid,
        email: cred.user.email || email.trim().toLowerCase(),
        displayName: cleanName,
        username: uCheck.username,
        usernameLower: uCheck.usernameLower,
        photoURL: (cred.user.photoURL || '').slice(0, 1000),
        dateOfBirth: '',
        gender: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    // Roll back Auth user if reservation failed due to a race so no orphan account remains
    await deleteUser(cred.user).catch(() => {});
    if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
      throw new Error('That username was just claimed. Please choose another.');
    }
    throw err;
  }

  await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  await sendEmailVerification(cred.user).catch(() => {
    // User can resend verification email from My Account
  });
  return cred.user;
}

/**
 * Resolves a username to its account email through a secure server-side endpoint
 * (Firebase Callable Function `resolveUsernameForLogin` or optional VITE_USERNAME_LOOKUP_URL).
 * Never exposes email addresses in public Firestore collections or downloads user lists.
 */
async function resolveUsernameToEmail(usernameInput: string): Promise<string> {
  const check = validateUsernameFormat(usernameInput);
  if (!check.valid) {
    throw new Error(check.error || 'Please enter a valid username or email address.');
  }

  const customUrl = import.meta.env.VITE_USERNAME_LOOKUP_URL as string | undefined;
  if (customUrl) {
    const res = await fetch(customUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: check.usernameLower }),
    });
    if (res.status === 404) {
      throw new Error('Those sign-in details did not match.');
    }
    if (!res.ok) {
      throw new Error('Username sign-in is unavailable right now. Please sign in with your email address.');
    }
    const data = (await res.json()) as { email?: unknown };
    if (typeof data.email === 'string' && data.email.includes('@')) {
      return data.email;
    }
    throw new Error('Those sign-in details did not match.');
  }

  try {
    const callable = httpsCallable<{ username: string }, { email?: string }>(
      functions,
      'resolveUsernameForLogin'
    );
    const result = await callable({ username: check.usernameLower });
    const resolved = result.data?.email;
    if (typeof resolved === 'string' && resolved.includes('@')) {
      return resolved;
    }
    throw new Error('Those sign-in details did not match.');
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'functions/not-found') {
      throw new Error('Those sign-in details did not match.');
    }
    if (code === 'functions/invalid-argument') {
      throw new Error('Please enter a valid username.');
    }
    throw new Error(
      'Username sign-in needs the lookup Cloud Function deployed first. Please sign in with your email address for now.'
    );
  }
}

export async function loginWithEmailOrUsername(
  identifier: string,
  password: string
): Promise<User> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    throw new Error('Please enter your email address or username.');
  }
  const email = trimmed.includes('@') ? trimmed : await resolveUsernameToEmail(trimmed);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserProfileDoc(cred.user);
  return cred.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  return loginWithEmailOrUsername(email, password);
}

export async function loginWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureUserProfileDoc(cred.user);
  return cred.user;
}

export async function sendResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function refreshAuthUser(user: User): Promise<User> {
  await reload(user);
  await user.getIdToken(true);
  if (auth.currentUser?.email) {
    await ensureUserProfileDoc(auth.currentUser).catch(() => {});
  }
  return auth.currentUser ?? user;
}

export async function reauthenticateCurrentUser(
  user: User,
  currentPassword?: string
): Promise<void> {
  const info = getAuthProviderInfo(user);
  if (info.hasPassword) {
    if (!user.email || !currentPassword) {
      throw new Error('Please enter your current password to confirm.');
    }
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    return;
  }
  if (info.hasGoogle) {
    await reauthenticateWithPopup(user, googleProvider);
    return;
  }
  throw new Error('Please sign in again before completing this action.');
}

async function compressProfileAvatarDataUrl(
  file: File
): Promise<{ dataUrl: string; mimeType: 'image/webp' | 'image/jpeg' | 'image/png' }> {
  const validationError = validateProfilePhotoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const passes: Array<[number, number]> = [
        [256, 0.8],
        [256, 0.68],
        [224, 0.65],
        [192, 0.62],
        [160, 0.58],
        [128, 0.52],
        [128, 0.4],
      ];

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process that image in this browser.'));
        return;
      }

      const formats: Array<'image/webp' | 'image/jpeg'> = ['image/webp', 'image/jpeg'];
      let bestUrl = '';
      let bestMime: 'image/webp' | 'image/jpeg' = 'image/webp';

      for (const [maxDim, quality] of passes) {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        canvas.width = width;
        canvas.height = height;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        for (const fmt of formats) {
          const candidate = canvas.toDataURL(fmt, quality);
          const match = candidate.match(AVATAR_DATA_URL_RE);
          if (!match) continue;
          const actualMime = match[1] as 'image/webp' | 'image/jpeg';
          if (!bestUrl || candidate.length < bestUrl.length) {
            bestUrl = candidate;
            bestMime = actualMime;
          }
          if (candidate.length <= AVATAR_TARGET_DATA_URL_CHARS) {
            resolve({ dataUrl: candidate, mimeType: actualMime });
            return;
          }
        }
      }

      if (bestUrl && bestUrl.length <= AVATAR_DATA_URL_MAX_CHARS) {
        resolve({ dataUrl: bestUrl, mimeType: bestMime });
        return;
      }
      reject(new Error('That image is too large even after compression. Please try another photo.'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read that image file.'));
    };
    img.src = objectUrl;
  });
}

export async function uploadProfilePhoto(user: User, file: File): Promise<string> {
  if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
    throw new Error('Please sign in again before uploading a profile photo.');
  }
  const { dataUrl, mimeType } = await compressProfileAvatarDataUrl(file);
  const avatarRef = doc(db, 'userAvatars', user.uid);
  const path = `userAvatars/${user.uid}`;

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(avatarRef);
      if (snap.exists()) {
        tx.update(avatarRef, {
          dataUrl,
          mimeType,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(avatarRef, {
          uid: user.uid,
          dataUrl,
          mimeType,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }

  return dataUrl;
}

export async function removeProfilePhoto(user: User): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
    throw new Error('Please sign in again before removing your profile photo.');
  }
  try {
    await deleteDoc(doc(db, 'userAvatars', user.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `userAvatars/${user.uid}`);
  }
  // Clear any external photoURL (e.g. Google avatar) so removing photo falls back cleanly to initials
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (snap.exists() && typeof snap.data()?.photoURL === 'string' && snap.data()?.photoURL) {
      await updateDoc(userRef, {
        photoURL: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
  }
  if (user.photoURL) {
    await updateProfile(user, { photoURL: '' }).catch((err) => {
      console.warn('Could not clear Auth photoURL:', err);
    });
  }
}

/**
 * Updates profile details including atomic case-insensitive username claim/release.
 * Age is strictly auto-calculated from dateOfBirth and never manually persisted.
 */
export async function updateCreatorProfileDetails(
  user: User,
  input: {
    displayName: string;
    username: string;
    dateOfBirth: string;
    gender: string;
  }
): Promise<UserProfileRecord> {
  const cleanName = input.displayName.trim().slice(0, 120);
  if (!cleanName) throw new Error('Name cannot be empty.');

  const cleanDob = input.dateOfBirth.trim();
  if (cleanDob && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
    throw new Error('Please choose a valid date of birth.');
  }
  if (cleanDob && calculateAgeFromDob(cleanDob) === null) {
    throw new Error('Date of birth cannot be in the future.');
  }

  const trimmedUsername = input.username.trim();
  let nextUsername = '';
  let nextUsernameLower = '';
  if (trimmedUsername) {
    const check = validateUsernameFormat(trimmedUsername);
    if (!check.valid) {
      throw new Error(check.error || 'Please choose a valid username.');
    }
    nextUsername = check.username;
    nextUsernameLower = check.usernameLower;
  }

  const cleanGender = input.gender.trim().slice(0, 40);
  const userDocRef = doc(db, 'users', user.uid);
  let savedPhotoURL = user.photoURL || '';

  try {
    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userDocRef);
      const currentData = userSnap.exists()
        ? (userSnap.data() as Partial<UserProfileRecord>)
        : {};
      const oldLower =
        typeof currentData.usernameLower === 'string' && currentData.usernameLower
          ? currentData.usernameLower
          : typeof currentData.username === 'string'
            ? currentData.username.toLowerCase()
            : '';
      savedPhotoURL =
        typeof currentData.photoURL === 'string' ? currentData.photoURL : user.photoURL || '';

      // If username changed, verify & claim new username atomically and release old one
      if (nextUsernameLower && nextUsernameLower !== oldLower) {
        const nextRef = doc(db, 'usernames', nextUsernameLower);
        const nextSnap = await tx.get(nextRef);
        if (nextSnap.exists() && (nextSnap.data() as { uid?: string }).uid !== user.uid) {
          throw new Error('USERNAME_TAKEN');
        }
        if (!nextSnap.exists()) {
          tx.set(nextRef, {
            uid: user.uid,
            usernameLower: nextUsernameLower,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (oldLower) {
          const oldRef = doc(db, 'usernames', oldLower);
          const oldSnap = await tx.get(oldRef);
          if (oldSnap.exists() && (oldSnap.data() as { uid?: string }).uid === user.uid) {
            tx.delete(oldRef);
          }
        }
      } else if (!nextUsernameLower && oldLower) {
        // User cleared their optional username; release reservation
        const oldRef = doc(db, 'usernames', oldLower);
        const oldSnap = await tx.get(oldRef);
        if (oldSnap.exists() && (oldSnap.data() as { uid?: string }).uid === user.uid) {
          tx.delete(oldRef);
        }
      }

      tx.update(userDocRef, {
        displayName: cleanName,
        username: nextUsername,
        usernameLower: nextUsernameLower,
        dateOfBirth: cleanDob,
        gender: cleanGender,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
      throw new Error('That username is already taken.');
    }
    handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
  }

  await updateProfile(user, { displayName: cleanName }).catch(() => {});
  const avatarDataUrl = await loadUserAvatarDataUrl(user.uid);

  return {
    uid: user.uid,
    email: user.email || '',
    displayName: cleanName,
    username: nextUsername,
    usernameLower: nextUsernameLower,
    photoURL: avatarDataUrl || savedPhotoURL,
    dateOfBirth: cleanDob,
    age: calculateAgeFromDob(cleanDob),
    gender: cleanGender,
  };
}

export async function updateCreatorDisplayName(user: User, nextName: string): Promise<void> {
  const profile = await loadUserProfile(user);
  await updateCreatorProfileDetails(user, {
    displayName: nextName,
    username: profile.username,
    dateOfBirth: profile.dateOfBirth,
    gender: profile.gender,
  });
}

/**
 * Initiates Firebase's secure verified email change. Does not mutate Firestore
 * email until the user verifies the new address.
 */
export async function requestEmailChange(
  user: User,
  nextEmail: string,
  currentPassword?: string
): Promise<void> {
  const cleanEmail = nextEmail.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (user.email && cleanEmail === user.email.toLowerCase()) {
    throw new Error('That is already your current email address.');
  }
  await reauthenticateCurrentUser(user, currentPassword);
  await verifyBeforeUpdateEmail(user, cleanEmail);
}

/**
 * Changes password for email/password accounts after reauthentication.
 */
export async function changeUserPassword(
  user: User,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const info = getAuthProviderInfo(user);
  if (!info.hasPassword) {
    throw new Error('Password changes are managed by your Google account.');
  }
  if (newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }
  await reauthenticateCurrentUser(user, currentPassword);
  await updatePassword(user, newPassword);
}

async function deleteStorageFolderRecursive(path: string): Promise<void> {
  try {
    const folderRef = ref(storage, path);
    const result = await listAll(folderRef);
    await Promise.all(result.items.map((item) => deleteObject(item).catch(() => {})));
    await Promise.all(
      result.prefixes.map((prefix) => deleteStorageFolderRecursive(prefix.fullPath))
    );
  } catch {
    // Folder may not exist or Storage may have no files for this user
  }
}

/**
 * Cascading owner-authenticated account deletion. Removes Storage uploads
 * (including profile photo), Firestore share responses, shares, creations,
 * legacy gifts, username reservation, and user profile, then deletes the
 * Firebase Auth identity. Does NOT touch local Guest data.
 */
export async function deleteAccountAndData(
  user: User,
  currentPassword?: string,
  clearLocalAccountCaches?: (uid: string) => void
): Promise<void> {
  const uid = user.uid;
  await reauthenticateCurrentUser(user, currentPassword);

  // Read username reservation before deleting profile document
  let usernameLower = '';
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      const data = userSnap.data() as Partial<UserProfileRecord>;
      usernameLower = (data.usernameLower || data.username || '').toLowerCase();
    }
  } catch {
    // Continue cleanup
  }

  // 1. Delete Storage media owned by this user (profile photo + creation uploads)
  await deleteStorageFolderRecursive(`users/${uid}`);

  // 2. Delete all shares & their responses owned by this user
  try {
    const sharesSnap = await getDocs(
      query(collection(db, 'shares'), where('ownerId', '==', uid))
    );
    for (const shareDoc of sharesSnap.docs) {
      try {
        const respSnap = await getDocs(
          query(
            collection(db, 'shares', shareDoc.id, 'responses'),
            where('ownerId', '==', uid)
          )
        );
        await Promise.all(respSnap.docs.map((r) => deleteDoc(r.ref)));
      } catch {
        // Continue cleanup
      }
      await deleteDoc(shareDoc.ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shares (owner ${uid})`);
  }

  // 3. Delete all creations owned by this user
  try {
    const creationsSnap = await getDocs(
      query(collection(db, 'creations'), where('ownerId', '==', uid))
    );
    await Promise.all(creationsSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `creations (owner ${uid})`);
  }

  // 4. Delete any legacy gifts owned by this user
  try {
    const giftsSnap = await getDocs(
      query(collection(db, 'gifts'), where('ownerId', '==', uid))
    );
    await Promise.all(giftsSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // Non-fatal if user has no legacy gifts
  }

  // 5. Release username reservation if held by this user
  if (usernameLower) {
    try {
      await deleteDoc(doc(db, 'usernames', usernameLower));
    } catch {
      // Non-fatal if reservation was already removed
    }
  }

  // 6. Delete separate avatar document and profile document
  try {
    await deleteDoc(doc(db, 'userAvatars', uid));
  } catch {
    // Non-fatal if user had no custom avatar document
  }
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }

  // 7. Clear ONLY this account's local session caches (never Guest creations)
  clearLocalAccountCaches?.(uid);

  // 8. Delete Firebase Auth identity
  await deleteUser(user);
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}
