import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase';
import {
  AuthProviderInfo,
  UserProfileRecord,
  changeUserPassword,
  deleteAccountAndData,
  ensureUserProfileDoc,
  getAuthProviderInfo,
  loadUserProfile,
  loginWithEmailOrUsername,
  loginWithGoogle,
  refreshAuthUser,
  registerWithEmail,
  removeProfilePhoto,
  requestEmailChange,
  resendVerificationEmail,
  sendResetEmail,
  signOutUser,
  updateCreatorProfileDetails,
  uploadProfilePhoto,
} from '../services/authService';
import { clearUserMigrationRegistry } from '../services/migrationService';
import { clearAccountCaches } from '../services/creationService';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  loading: boolean;
  isEmailVerified: boolean;
  providerInfo: AuthProviderInfo;
  signInEmail: (identifier: string, password: string) => Promise<User>;
  registerEmail: (
    email: string,
    password: string,
    displayName: string,
    username: string
  ) => Promise<User>;
  signInGoogle: () => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  sendVerification: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  updateProfileDetails: (input: {
    displayName: string;
    username: string;
    dateOfBirth: string;
    gender: string;
  }) => Promise<UserProfileRecord>;
  uploadAvatar: (file: File) => Promise<string>;
  removeAvatar: () => Promise<void>;
  changeEmail: (nextEmail: string, currentPassword?: string) => Promise<void>;
  changePassword: (currentPassword: string, nextPassword: string) => Promise<void>;
  deleteAccount: (currentPassword?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailVerified, setEmailVerified] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser?.emailVerified));
      setLoading(false);
      if (nextUser) {
        // Clear any previous profile immediately before loading next account
        setProfile(null);
        ensureUserProfileDoc(nextUser)
          .then((loaded) => {
            if (auth.currentUser?.uid === nextUser.uid) {
              setProfile(loaded);
            }
          })
          .catch(() => {
            // Non-fatal on offline boot; account screen will retry on action
          });
      } else {
        setProfile(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      return;
    }
    try {
      const loaded = await loadUserProfile(auth.currentUser);
      setProfile(loaded);
    } catch {
      // Keep current profile if offline
    }
  }, []);

  const signInEmail = useCallback(async (identifier: string, password: string) => {
    const signedIn = await loginWithEmailOrUsername(identifier, password);
    setUser(signedIn);
    setEmailVerified(Boolean(signedIn.emailVerified));
    const loaded = await loadUserProfile(signedIn).catch(() => null);
    if (loaded) setProfile(loaded);
    return signedIn;
  }, []);

  const registerEmail = useCallback(
    async (email: string, password: string, displayName: string, username: string) => {
      const created = await registerWithEmail(email, password, displayName, username);
      setUser(created);
      setEmailVerified(Boolean(created.emailVerified));
      const loaded = await loadUserProfile(created).catch(() => null);
      if (loaded) setProfile(loaded);
      return created;
    },
    []
  );

  const signInGoogle = useCallback(async () => {
    const signedIn = await loginWithGoogle();
    setUser(signedIn);
    setEmailVerified(Boolean(signedIn.emailVerified));
    const loaded = await loadUserProfile(signedIn).catch(() => null);
    if (loaded) setProfile(loaded);
    return signedIn;
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendResetEmail(email);
  }, []);

  const sendVerification = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    await resendVerificationEmail(auth.currentUser);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return false;
    const updated = await refreshAuthUser(auth.currentUser);
    setUser(updated);
    setEmailVerified(Boolean(updated.emailVerified));
    const loaded = await loadUserProfile(updated).catch(() => null);
    if (loaded) setProfile(loaded);
    return Boolean(updated.emailVerified);
  }, []);

  const updateProfileDetails = useCallback(
    async (input: {
      displayName: string;
      username: string;
      dateOfBirth: string;
      gender: string;
    }) => {
      if (!auth.currentUser) throw new Error('Please sign in first.');
      const updated = await updateCreatorProfileDetails(auth.currentUser, input);
      setProfile(updated);
      setUser(auth.currentUser);
      return updated;
    },
    []
  );

  const updateDisplayName = useCallback(
    async (displayName: string) => {
      if (!auth.currentUser) throw new Error('Please sign in first.');
      const current = profile ?? (await loadUserProfile(auth.currentUser));
      await updateProfileDetails({
        displayName,
        username: current.username,
        dateOfBirth: current.dateOfBirth,
        gender: current.gender,
      });
    },
    [profile, updateProfileDetails]
  );

  const uploadAvatar = useCallback(async (file: File) => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    const url = await uploadProfilePhoto(auth.currentUser, file);
    setProfile((prev) => (prev ? { ...prev, photoURL: url } : prev));
    return url;
  }, []);

  const removeAvatar = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    await removeProfilePhoto(auth.currentUser);
    setProfile((prev) => (prev ? { ...prev, photoURL: '' } : prev));
  }, []);

  const changeEmail = useCallback(async (nextEmail: string, currentPassword?: string) => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    await requestEmailChange(auth.currentUser, nextEmail, currentPassword);
  }, []);

  const changePassword = useCallback(async (currentPassword: string, nextPassword: string) => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    await changeUserPassword(auth.currentUser, currentPassword, nextPassword);
  }, []);

  const signOut = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    await signOutUser();
    if (uid) {
      clearAccountCaches(uid);
    }
    setUser(null);
    setProfile(null);
    setEmailVerified(false);
  }, []);

  const deleteAccount = useCallback(async (currentPassword?: string) => {
    const current = auth.currentUser;
    if (!current) throw new Error('Please sign in first.');
    await deleteAccountAndData(current, currentPassword, (uid) => {
      clearAccountCaches(uid);
      clearUserMigrationRegistry(uid);
    });
    setUser(null);
    setProfile(null);
    setEmailVerified(false);
  }, []);

  const providerInfo = getAuthProviderInfo(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isEmailVerified: emailVerified,
        providerInfo,
        signInEmail,
        registerEmail,
        signInGoogle,
        sendPasswordReset,
        sendVerification,
        refreshUser,
        refreshProfile,
        updateDisplayName,
        updateProfileDetails,
        uploadAvatar,
        removeAvatar,
        changeEmail,
        changePassword,
        deleteAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
