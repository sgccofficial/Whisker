import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export type CreationExperienceType =
  | 'best-friend-card'
  | 'occasion-card'
  | 'deck'
  | 'quiz'
  | 'open-when'
  | 'letter-for-you'
  | 'scrapbook'
  | 'reasons'
  | 'gift-box';

export interface CloudCreationRecord {
  id: string;
  ownerId: string;
  experienceType: CreationExperienceType;
  templateId: string;
  title: string;
  content: Record<string, unknown>;
  paletteConfig?: Record<string, unknown>;
  creatorAnswers?: Record<string, unknown>;
  order: number;
  published: boolean;
  shareId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SharedSnapshotRecord {
  shareId: string;
  creationId: string;
  ownerId: string;
  experienceType: CreationExperienceType;
  templateId: string;
  title: string;
  content: Record<string, unknown>;
  creatorAnswers?: Record<string, unknown>;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ShareResponseRecord {
  responseId: string;
  shareId: string;
  ownerId: string;
  answers: Record<string, unknown>;
  locked: boolean;
  submittedAt?: unknown;
}

function generateSecureId(prefix: string, length = 20): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const token = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return `${prefix}-${token}`;
}

export function createCreationId(templateId: string): string {
  const slug = templateId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'exp';
  return generateSecureId(slug, 14);
}

export function createShareId(): string {
  return generateSecureId('wh', 20);
}

export function getShareIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('s')?.trim() ?? '';
  if (!raw || raw.length < 12 || raw.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(raw)) {
    return null;
  }
  return raw;
}

export function buildShareUrl(shareId: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('s', shareId);
  return url.toString();
}

function getLockedResponseStorageKey(shareId: string): string {
  return `whisker_submitted_resp_${shareId}`;
}

export function getStoredResponseId(shareId: string): string | null {
  try {
    return window.localStorage.getItem(getLockedResponseStorageKey(shareId));
  } catch {
    return null;
  }
}

export function rememberSubmittedResponseId(shareId: string, responseId: string): void {
  try {
    window.localStorage.setItem(getLockedResponseStorageKey(shareId), responseId);
  } catch {
    // Ignore storage quota issues
  }
}

export function sanitizeForFirestore<T>(value: T): T {
  if (value === undefined) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}

function assertVerifiedOwner() {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to save to your account.');
  if (!user.emailVerified) {
    throw new Error('Please verify your email address before saving or publishing.');
  }
  return user;
}

export async function listUserCreations(): Promise<CloudCreationRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  const path = 'creations';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', user.uid),
      orderBy('updatedAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudCreationRecord);
  } catch (err) {
    // Fallback without orderBy in case composite index is still building
    try {
      const qFallback = query(collection(db, path), where('ownerId', '==', user.uid));
      const snap = await getDocs(qFallback);
      const list = snap.docs.map((d) => d.data() as CloudCreationRecord);
      return list.sort((a, b) => {
        const ta =
          a.updatedAt && typeof a.updatedAt === 'object' && 'toMillis' in a.updatedAt
            ? Number((a.updatedAt as { toMillis: () => number }).toMillis())
            : 0;
        const tb =
          b.updatedAt && typeof b.updatedAt === 'object' && 'toMillis' in b.updatedAt
            ? Number((b.updatedAt as { toMillis: () => number }).toMillis())
            : 0;
        return tb - ta;
      });
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getCreationById(creationId: string): Promise<CloudCreationRecord | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const path = `creations/${creationId}`;
  try {
    const snap = await getDoc(doc(db, 'creations', creationId));
    if (!snap.exists()) return null;
    const data = snap.data() as CloudCreationRecord;
    return data.ownerId === user.uid ? data : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function upsertCreation(input: {
  id: string;
  experienceType: CreationExperienceType;
  templateId: string;
  title: string;
  content: Record<string, unknown>;
  paletteConfig?: Record<string, unknown>;
  creatorAnswers?: Record<string, unknown>;
  order?: number;
  published?: boolean;
  shareId?: string;
  isNew?: boolean;
}): Promise<CloudCreationRecord> {
  const user = assertVerifiedOwner();
  const ref = doc(db, 'creations', input.id);
  const path = `creations/${input.id}`;
  const cleanTitle = (input.title.trim() || 'Untitled creation').slice(0, 160);
  const cleanContent = sanitizeForFirestore(input.content);

  let existing: CloudCreationRecord | null = null;
  if (!input.isNew) {
    try {
      const snap = await getDoc(ref);
      existing = snap.exists() ? (snap.data() as CloudCreationRecord) : null;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  if (!existing) {
    const record = {
      id: input.id,
      ownerId: user.uid,
      experienceType: input.experienceType,
      templateId: input.templateId.slice(0, 128),
      title: cleanTitle,
      content: cleanContent,
      ...(input.paletteConfig ? { paletteConfig: sanitizeForFirestore(input.paletteConfig) } : {}),
      ...(input.creatorAnswers ? { creatorAnswers: sanitizeForFirestore(input.creatorAnswers) } : {}),
      order: Number.isInteger(input.order) ? Math.max(0, Number(input.order)) : 0,
      published: Boolean(input.published),
      shareId: (input.shareId ?? '').slice(0, 128),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(ref, record);
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  const updatePayload: Record<string, unknown> = {
    title: cleanTitle,
    content: cleanContent,
    order: Number.isInteger(input.order) ? Math.max(0, Number(input.order)) : existing.order,
    published: input.published ?? existing.published,
    shareId: input.shareId ?? existing.shareId,
    updatedAt: serverTimestamp(),
  };
  if (input.paletteConfig !== undefined) {
    updatePayload.paletteConfig = sanitizeForFirestore(input.paletteConfig);
  }
  if (input.creatorAnswers !== undefined) {
    updatePayload.creatorAnswers = sanitizeForFirestore(input.creatorAnswers);
  }
  try {
    await updateDoc(ref, updatePayload);
    return {
      ...existing,
      ...updatePayload,
    } as CloudCreationRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function duplicateCreation(source: CloudCreationRecord): Promise<CloudCreationRecord> {
  const newId = createCreationId(source.templateId);
  const copyTitle = `${source.title} (Copy)`.slice(0, 160);
  return upsertCreation({
    id: newId,
    experienceType: source.experienceType,
    templateId: source.templateId,
    title: copyTitle,
    content: source.content,
    paletteConfig: source.paletteConfig,
    creatorAnswers: source.creatorAnswers,
    order: source.order + 1,
    published: false,
    shareId: '',
    isNew: true,
  });
}

export async function renameCreation(
  creation: CloudCreationRecord,
  nextTitle: string
): Promise<CloudCreationRecord> {
  assertVerifiedOwner();
  const cleanTitle = nextTitle.trim().slice(0, 160);
  if (!cleanTitle) {
    throw new Error('Title cannot be empty.');
  }
  const ref = doc(db, 'creations', creation.id);
  const path = `creations/${creation.id}`;
  try {
    await updateDoc(ref, {
      title: cleanTitle,
      updatedAt: serverTimestamp(),
    });
    return {
      ...creation,
      title: cleanTitle,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCreation(creation: CloudCreationRecord): Promise<void> {
  assertVerifiedOwner();
  try {
    if (creation.shareId) {
      const shareRef = doc(db, 'shares', creation.shareId);
      const shareSnap = await getDoc(shareRef);
      if (shareSnap.exists()) {
        await updateDoc(shareRef, { active: false, updatedAt: serverTimestamp() });
      }
    }
    await deleteDoc(doc(db, 'creations', creation.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `creations/${creation.id}`);
  }
}

export async function publishCreationShare(creation: CloudCreationRecord): Promise<{
  shareId: string;
  url: string;
}> {
  const user = assertVerifiedOwner();
  const hasExistingShareId = Boolean(creation.shareId && creation.shareId.length >= 12);
  const shareId = hasExistingShareId ? creation.shareId : createShareId();
  const shareRef = doc(db, 'shares', shareId);
  const path = `shares/${shareId}`;

  try {
    const shareExists = hasExistingShareId ? (await getDoc(shareRef)).exists() : false;
    const snapshotData = {
      title: creation.title.slice(0, 160),
      content: sanitizeForFirestore(creation.content),
      ...(creation.creatorAnswers
        ? { creatorAnswers: sanitizeForFirestore(creation.creatorAnswers) }
        : {}),
      active: true,
      updatedAt: serverTimestamp(),
    };

    if (!shareExists) {
      await setDoc(shareRef, {
        shareId,
        creationId: creation.id,
        ownerId: user.uid,
        experienceType: creation.experienceType,
        templateId: creation.templateId,
        ...snapshotData,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(shareRef, snapshotData);
    }

    await updateDoc(doc(db, 'creations', creation.id), {
      published: true,
      shareId,
      updatedAt: serverTimestamp(),
    });

    return { shareId, url: buildShareUrl(shareId) };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function revokeCreationShare(creation: CloudCreationRecord): Promise<void> {
  assertVerifiedOwner();
  if (!creation.shareId) return;
  try {
    const shareRef = doc(db, 'shares', creation.shareId);
    const shareSnap = await getDoc(shareRef);
    if (shareSnap.exists()) {
      await updateDoc(shareRef, {
        active: false,
        updatedAt: serverTimestamp(),
      });
    }
    await updateDoc(doc(db, 'creations', creation.id), {
      published: false,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shares/${creation.shareId}`);
  }
}

export async function fetchActiveShare(shareId: string): Promise<SharedSnapshotRecord | null> {
  if (!shareId || shareId.length < 12) return null;
  const path = `shares/${shareId}`;
  try {
    const snap = await getDoc(doc(db, 'shares', shareId));
    if (!snap.exists()) return null;
    const data = snap.data() as SharedSnapshotRecord;
    return data.active === true ? data : null;
  } catch (err) {
    // Permission denied means share was revoked or does not exist publicly
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      return null;
    }
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchShareResponseById(
  shareId: string,
  responseId: string
): Promise<ShareResponseRecord | null> {
  if (!shareId || !responseId) return null;
  try {
    const snap = await getDoc(doc(db, 'shares', shareId, 'responses', responseId));
    if (!snap.exists()) return null;
    return snap.data() as ShareResponseRecord;
  } catch {
    return null;
  }
}

export async function submitLockedShareResponse(
  share: SharedSnapshotRecord,
  answers: Record<string, unknown>
): Promise<ShareResponseRecord> {
  const existingId = getStoredResponseId(share.shareId);
  if (existingId) {
    const alreadySubmitted = await fetchShareResponseById(share.shareId, existingId);
    if (alreadySubmitted) return alreadySubmitted;
  }

  const responseId = generateSecureId('resp', 16);
  const path = `shares/${share.shareId}/responses/${responseId}`;
  const cleanAnswers = sanitizeForFirestore(answers);
  const payload = {
    responseId,
    shareId: share.shareId,
    ownerId: share.ownerId,
    answers: cleanAnswers,
    locked: true,
    submittedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'shares', share.shareId, 'responses', responseId), payload);
    rememberSubmittedResponseId(share.shareId, responseId);
    return { ...payload, locked: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listShareResponses(shareId: string): Promise<ShareResponseRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !shareId) return [];
  const path = `shares/${shareId}/responses`;
  try {
    const q = query(
      collection(db, 'shares', shareId, 'responses'),
      where('ownerId', '==', user.uid)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ShareResponseRecord);
  } catch {
    return [];
  }
}

export interface PendingCloudWrite {
  id: string;
  experienceType: CreationExperienceType;
  templateId: string;
  title: string;
  content: Record<string, unknown>;
  order: number;
  published: boolean;
  shareId: string;
  queuedAt: number;
}

function getOfflineQueueKey(uid: string): string {
  return `whisker_cloud_queue_${uid}`;
}

export function enqueueOfflineCreation(uid: string, item: PendingCloudWrite): void {
  if (!uid) return;
  try {
    const key = getOfflineQueueKey(uid);
    const raw = window.localStorage.getItem(key);
    const list: PendingCloudWrite[] = raw ? JSON.parse(raw) : [];
    const next = list.filter((x) => x.id !== item.id);
    next.push(item);
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
}

export function removeOfflineCreation(uid: string, creationId: string): void {
  if (!uid) return;
  try {
    const key = getOfflineQueueKey(uid);
    const raw = window.localStorage.getItem(key);
    if (!raw) return;
    const list: PendingCloudWrite[] = JSON.parse(raw);
    const next = list.filter((x) => x.id !== creationId);
    if (next.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(next));
    }
  } catch {
    // Ignore
  }
}

export async function flushOfflineQueue(uid: string): Promise<number> {
  if (!uid || !auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    return 0;
  }
  let list: PendingCloudWrite[] = [];
  try {
    const raw = window.localStorage.getItem(getOfflineQueueKey(uid));
    list = raw ? JSON.parse(raw) : [];
  } catch {
    return 0;
  }
  let flushed = 0;
  for (const item of list) {
    try {
      await upsertCreation({
        id: item.id,
        experienceType: item.experienceType,
        templateId: item.templateId,
        title: item.title,
        content: item.content,
        order: item.order,
        published: item.published,
        shareId: item.shareId,
      });
      removeOfflineCreation(uid, item.id);
      flushed += 1;
    } catch {
      // Retain in queue for next retry
    }
  }
  return flushed;
}

/**
 * Removes only authenticated account-scoped caches/queues for the specified UID.
 * Never touches independent Guest creations.
 */
export function clearAccountCaches(uid: string): void {
  if (!uid) return;
  try {
    window.localStorage.removeItem(getOfflineQueueKey(uid));
  } catch {
    // Ignore
  }
}

