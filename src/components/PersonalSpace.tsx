import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronRight,
  Copy,
  Link2,
  Lock,
  LogOut,
  Mail,
  Pencil,
  ShieldAlert,
  Trash2,
  UploadCloud,
  UserRound,
} from 'lucide-react';
import { EXPERIENCE_TEMPLATES, ExperienceTemplate } from '../data/catalogue';
import {
  LocalCreationItem,
  loadLocalCreations,
  removeLocalCreation,
  renameLocalCreation,
} from '../data/localCreations';
import { useAuth } from '../contexts/AuthContext';
import {
  CloudCreationRecord,
  deleteCreation,
  duplicateCreation,
  listUserCreations,
  renameCreation,
} from '../services/creationService';
import {
  MigrationSummary,
  getPendingLocalCreations,
  hasHandledGuestMigration,
  markGuestMigrationHandled,
  migrateLocalCreationsToCloud,
} from '../services/migrationService';
import {
  USERNAME_MAX_LENGTH,
  calculateAgeFromDob,
  checkUsernameAvailability,
  mapAuthError,
  sanitizeUsernameInput,
  validateProfilePhotoFile,
  validateUsernameFormat,
} from '../services/authService';
import { AuthCard, AuthMode, EmailVerificationBanner } from './AuthViews';
import { MochiCharacter } from './Characters';
import { ConfirmDialog } from './ConfirmDialog';
import { RenameDialog } from './RenameDialog';
import { TemplatePreview } from './ExperiencePreviews';
import { WhiskerDatePicker, formatReadableDate } from './WhiskerDatePicker';
import { WhiskerPageEnding } from './WhiskerPageEnding';
import { WhiskerSelect } from './WhiskerSelect';
import { useBackHandler } from '../utils/backNavigation';

const GENDER_OPTIONS = [
  { value: '', label: 'Prefer not to say' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'other', label: 'Other' },
];

const FILTER_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'best-friend-card', label: 'Best Friend Card' },
  { value: 'occasion-card', label: 'Occasion Cards' },
  { value: 'deck', label: 'Decks' },
  { value: 'quiz', label: 'Quizzes' },
  { value: 'open-when', label: 'Open When Letters' },
  { value: 'letter-for-you', label: 'Letters' },
  { value: 'scrapbook', label: 'Scrapbooks' },
  { value: 'reasons', label: 'Reasons' },
  { value: 'gift-box', label: 'Gift Boxes' },
];

export type SpaceTab = 'account' | 'creations';

type UsernameStatus =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'available' }
  | { kind: 'invalid'; text: string };

type DeleteTarget =
  | { kind: 'cloud'; item: CloudCreationRecord }
  | { kind: 'guest'; item: LocalCreationItem };

type RenameTarget =
  | { kind: 'cloud'; item: CloudCreationRecord }
  | { kind: 'guest'; item: LocalCreationItem };

interface PersonalSpaceProps {
  initialTab?: SpaceTab;
  onTabChange?: (tab: SpaceTab) => void;
  onBack: () => void;
  onGoHome: () => void;
  onExploreCatalogue: () => void;
  onOpenTemplate: (template: ExperienceTemplate, deckStorageId?: string) => void;
  onOpenCloudCreation?: (creation: CloudCreationRecord) => void;
  onShareCloudCreation?: (creation: CloudCreationRecord) => void;
  onAfterSignOut?: () => void;
}

export const PersonalSpace: React.FC<PersonalSpaceProps> = ({
  initialTab = 'creations',
  onTabChange,
  onBack,
  onGoHome,
  onExploreCatalogue,
  onOpenTemplate,
  onOpenCloudCreation,
  onShareCloudCreation,
  onAfterSignOut,
}) => {
  const {
    user,
    profile,
    loading,
    isEmailVerified,
    providerInfo,
    refreshProfile,
    updateProfileDetails,
    uploadAvatar,
    removeAvatar,
    changeEmail,
    changePassword,
    deleteAccount,
    signOut,
  } = useAuth();

  const [tab, setTab] = useState<SpaceTab>(initialTab);
  const [accountSubView, setAccountSubView] = useState<'main' | 'privacy'>('main');
  const [guestAuthMode, setGuestAuthMode] = useState<AuthMode | null>(null);

  // Authenticated cloud creations state
  const [cloudCreations, setCloudCreations] = useState<CloudCreationRecord[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('all');

  // Independent Guest workspace state
  const [guestCreations, setGuestCreations] = useState<LocalCreationItem[]>(() =>
    loadLocalCreations()
  );

  // Single-step confirmation dialog for deleting a creation (Cloud or Guest)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deletingTarget, setDeletingTarget] = useState(false);
  const [deleteTargetError, setDeleteTargetError] = useState<string | null>(null);

  // Rename dialog for any saved creation (Cloud or Guest)
  const [renameTarget, setRenameTarget] = useState<RenameTarget | null>(null);
  const [renamingTarget, setRenamingTarget] = useState(false);
  const [renameTargetError, setRenameTargetError] = useState<string | null>(null);

  // Safe Guest-to-account transition state
  const [pendingMigration, setPendingMigration] = useState<LocalCreationItem[]>([]);
  const [showMigrationPrompt, setShowMigrationPrompt] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<MigrationSummary | null>(null);

  // Edit-gated profile form state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [usernameCharNotice, setUsernameCharNotice] = useState<string | null>(null);
  const [dobInput, setDobInput] = useState('');
  const [genderInput, setGenderInput] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>({ kind: 'idle' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Staged profile photo changes (previewed immediately, saved only on "Save changes")
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [pendingPhotoPreviewUrl, setPendingPhotoPreviewUrl] = useState<string | null>(null);
  const [pendingRemovePhoto, setPendingRemovePhoto] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [showRemovePhotoConfirm, setShowRemovePhotoConfirm] = useState(false);

  // Single-step confirmation for logging out
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Privacy Settings: Secure email change state
  const [showEmailChange, setShowEmailChange] = useState(false);
  const [nextEmailInput, setNextEmailInput] = useState('');
  const [emailPasswordInput, setEmailPasswordInput] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Privacy Settings: Change password state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [pwdStatus, setPwdStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Danger Zone: Delete Account single-step confirmation dialog state
  const [showDeleteAccountDialog, setShowDeleteAccountDialog] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePwd, setDeletePwd] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);

  const originalValues = useMemo(
    () => ({
      displayName: (profile?.displayName ?? user?.displayName ?? '').trim(),
      username: (profile?.username ?? '').trim(),
      dateOfBirth: (profile?.dateOfBirth ?? '').trim(),
      gender: (profile?.gender ?? '').trim(),
      photoURL: (profile?.photoURL ?? user?.photoURL ?? '').trim(),
    }),
    [profile, user]
  );

  const revokePreviewUrl = useCallback((url: string | null) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const clearPendingPhoto = useCallback(() => {
    setPendingPhotoPreviewUrl((prev) => {
      revokePreviewUrl(prev);
      return null;
    });
    setPendingPhotoFile(null);
    setPendingRemovePhoto(false);
  }, [revokePreviewUrl]);

  useEffect(() => {
    return () => {
      if (pendingPhotoPreviewUrl && pendingPhotoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pendingPhotoPreviewUrl);
      }
    };
  }, [pendingPhotoPreviewUrl]);

  const hasPhotoChange = useMemo(() => {
    if (pendingPhotoFile !== null) return true;
    if (pendingRemovePhoto && originalValues.photoURL.length > 0) return true;
    return false;
  }, [pendingPhotoFile, pendingRemovePhoto, originalValues.photoURL]);

  const hasFieldChanges = useMemo(() => {
    return (
      nameInput.trim() !== originalValues.displayName ||
      usernameInput.trim() !== originalValues.username ||
      dobInput.trim() !== originalValues.dateOfBirth ||
      genderInput.trim() !== originalValues.gender
    );
  }, [nameInput, usernameInput, dobInput, genderInput, originalValues]);

  const hasAnyChanges = hasFieldChanges || hasPhotoChange;

  const resetProfileDraft = useCallback(() => {
    setNameInput(originalValues.displayName);
    setUsernameInput(originalValues.username);
    setUsernameCharNotice(null);
    setDobInput(originalValues.dateOfBirth);
    setGenderInput(originalValues.gender);
    setUsernameStatus({ kind: 'idle' });
    setPhotoStatus(null);
    clearPendingPhoto();
  }, [originalValues, clearPendingPhoto]);

  const selectTab = useCallback(
    (next: SpaceTab) => {
      setTab(next);
      setAccountSubView('main');
      setGuestAuthMode(null);
      setIsEditingProfile(false);
      resetProfileDraft();
      setProfileStatus(null);
      onTabChange?.(next);
    },
    [onTabChange, resetProfileDraft]
  );

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Reset in-memory authenticated data immediately whenever account UID changes
  const activeUid = user?.uid ?? null;
  useEffect(() => {
    setCloudCreations([]);
    setCloudError(null);
    setMigrationResult(null);
    setAccountSubView('main');
    setIsEditingProfile(false);
    setShowEmailChange(false);
    setShowDeleteAccountDialog(false);
    setShowRemovePhotoConfirm(false);
    setShowLogoutConfirm(false);
    setDeleteTarget(null);
    setDeleteConfirmText('');
    setDeletePwd('');
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setProfileStatus(null);
    setPhotoStatus(null);
    setEmailStatus(null);
    setPwdStatus(null);
    setDeleteAccountError(null);
    setUsernameStatus({ kind: 'idle' });
    setUsernameCharNotice(null);
    clearPendingPhoto();

    if (activeUid) {
      setGuestAuthMode(null);
      refreshProfile();
      const pending = getPendingLocalCreations(activeUid);
      setPendingMigration(pending);
      setShowMigrationPrompt(pending.length > 0 && !hasHandledGuestMigration(activeUid));
    } else {
      setPendingMigration([]);
      setShowMigrationPrompt(false);
      setGuestCreations(loadLocalCreations());
    }
  }, [activeUid, refreshProfile, clearPendingPhoto]);

  useEffect(() => {
    if (!isEditingProfile) {
      setNameInput(originalValues.displayName);
      setUsernameInput(originalValues.username);
      setUsernameCharNotice(null);
      setDobInput(originalValues.dateOfBirth);
      setGenderInput(originalValues.gender);
      setUsernameStatus({ kind: 'idle' });
    }
  }, [originalValues, isEditingProfile]);

  // Live username validation & availability check when editing
  useEffect(() => {
    if (!isEditingProfile || !user) {
      setUsernameStatus({ kind: 'idle' });
      return;
    }
    const raw = usernameInput.trim();
    if (!raw) {
      setUsernameStatus({ kind: 'idle' });
      return;
    }
    const fmt = validateUsernameFormat(raw);
    if (!fmt.valid) {
      setUsernameStatus({
        kind: 'invalid',
        text: fmt.error || 'Invalid username format.',
      });
      return;
    }
    if (fmt.usernameLower === originalValues.username.toLowerCase()) {
      setUsernameStatus({ kind: 'idle' });
      return;
    }
    let cancelled = false;
    setUsernameStatus({ kind: 'checking' });
    const timer = window.setTimeout(async () => {
      const check = await checkUsernameAvailability(raw, user.uid);
      if (cancelled) return;
      if (check.available) {
        setUsernameStatus({ kind: 'available' });
      } else {
        setUsernameStatus({
          kind: 'invalid',
          text: check.error || 'That username is already taken.',
        });
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isEditingProfile, usernameInput, originalValues.username, user]);

  // Auto-calculated age — strictly derived from DOB, never editable
  const displayAge = useMemo(() => {
    const sourceDob = isEditingProfile ? dobInput : originalValues.dateOfBirth;
    return calculateAgeFromDob(sourceDob);
  }, [isEditingProfile, dobInput, originalValues.dateOfBirth]);

  const nameValid = nameInput.trim().length > 0;
  const dobValid = !dobInput.trim() || calculateAgeFromDob(dobInput.trim()) !== null;
  const usernameChanged = usernameInput.trim() !== originalValues.username;
  const usernameValid = useMemo(() => {
    const raw = usernameInput.trim();
    if (!raw) return true;
    const fmt = validateUsernameFormat(raw);
    if (!fmt.valid) return false;
    if (usernameChanged && fmt.usernameLower !== originalValues.username.toLowerCase()) {
      return usernameStatus.kind === 'available';
    }
    return true;
  }, [usernameInput, usernameChanged, originalValues.username, usernameStatus.kind]);

  const canSaveProfile =
    isEditingProfile &&
    hasAnyChanges &&
    nameValid &&
    dobValid &&
    usernameValid &&
    !savingProfile;

  const refreshCloud = useCallback(async () => {
    if (!user || !isEmailVerified) {
      setCloudCreations([]);
      return;
    }
    setLoadingCloud(true);
    setCloudError(null);
    try {
      const list = await listUserCreations();
      if (user.uid === activeUid) {
        setCloudCreations(list);
      }
    } catch (err) {
      console.error('Could not load cloud creations:', err);
      setCloudError('Could not load your creations right now.');
    } finally {
      setLoadingCloud(false);
    }
  }, [user, isEmailVerified, activeUid]);

  useEffect(() => {
    refreshCloud();
  }, [refreshCloud]);

  const handleHeaderBack = (): boolean => {
    if (showLogoutConfirm) {
      if (!loggingOut) setShowLogoutConfirm(false);
      return true;
    }
    if (showRemovePhotoConfirm) {
      setShowRemovePhotoConfirm(false);
      return true;
    }
    if (renameTarget) {
      if (!renamingTarget) {
        setRenameTarget(null);
        setRenameTargetError(null);
      }
      return true;
    }
    if (deleteTarget) {
      if (!deletingTarget) {
        setDeleteTarget(null);
        setDeleteTargetError(null);
      }
      return true;
    }
    if (showDeleteAccountDialog) {
      if (!deletingAccount) {
        setShowDeleteAccountDialog(false);
        setDeleteAccountError(null);
      }
      return true;
    }
    if (tab === 'account' && accountSubView === 'privacy') {
      setAccountSubView('main');
      return true;
    }
    if (tab === 'account' && isEditingProfile) {
      resetProfileDraft();
      setProfileStatus(null);
      setIsEditingProfile(false);
      return true;
    }
    if (!user && tab === 'account' && guestAuthMode !== null) {
      setGuestAuthMode(null);
      return true;
    }
    onBack();
    return true;
  };

  useBackHandler(handleHeaderBack, true);

  const handleStartEditProfile = () => {
    resetProfileDraft();
    setProfileStatus(null);
    setIsEditingProfile(true);
  };

  const handleCancelEditProfile = () => {
    resetProfileDraft();
    setProfileStatus(null);
    setIsEditingProfile(false);
  };

  const handlePhotoFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoStatus(null);
    setProfileStatus(null);

    const validationError = validateProfilePhotoFile(file);
    if (validationError) {
      setPhotoStatus({ kind: 'err', text: validationError });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPendingPhotoPreviewUrl((prev) => {
      revokePreviewUrl(prev);
      return previewUrl;
    });
    setPendingPhotoFile(file);
    setPendingRemovePhoto(false);
  };

  const handleConfirmStageRemovePhoto = () => {
    setShowRemovePhotoConfirm(false);
    setPhotoStatus(null);
    setPendingPhotoPreviewUrl((prev) => {
      revokePreviewUrl(prev);
      return null;
    });
    setPendingPhotoFile(null);
    if (originalValues.photoURL) {
      setPendingRemovePhoto(true);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSaveProfile) return;
    setProfileStatus(null);
    setPhotoStatus(null);

    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setProfileStatus({ kind: 'err', text: 'Name cannot be empty.' });
      return;
    }
    const trimmedUsername = usernameInput.trim();
    if (trimmedUsername) {
      const fmt = validateUsernameFormat(trimmedUsername);
      if (!fmt.valid) {
        setProfileStatus({ kind: 'err', text: fmt.error || 'Invalid username.' });
        return;
      }
    }
    if (dobInput && calculateAgeFromDob(dobInput) === null) {
      setProfileStatus({ kind: 'err', text: 'Date of birth cannot be in the future.' });
      return;
    }

    setSavingProfile(true);
    try {
      // Upload or remove photo FIRST so a Storage failure never half-saves or overwrites the previous working photo
      if (pendingPhotoFile) {
        await uploadAvatar(pendingPhotoFile);
      } else if (pendingRemovePhoto && originalValues.photoURL) {
        await removeAvatar();
      }
      if (hasFieldChanges) {
        await updateProfileDetails({
          displayName: trimmedName,
          username: trimmedUsername,
          dateOfBirth: dobInput,
          gender: genderInput,
        });
      }
      clearPendingPhoto();
      setIsEditingProfile(false);
      setProfileStatus({ kind: 'ok', text: 'Profile saved.' });
    } catch (err) {
      setProfileStatus({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDuplicateCloud = async (creation: CloudCreationRecord) => {
    try {
      await duplicateCreation(creation);
      await refreshCloud();
    } catch (err) {
      console.error('Duplicate creation error:', err);
      setCloudError('Could not duplicate this creation right now.');
    }
  };

  const handleConfirmDeleteTarget = async () => {
    if (!deleteTarget) return;
    setDeletingTarget(true);
    setDeleteTargetError(null);
    try {
      if (deleteTarget.kind === 'cloud') {
        await deleteCreation(deleteTarget.item);
        await refreshCloud();
      } else {
        removeLocalCreation(deleteTarget.item);
        setGuestCreations(loadLocalCreations());
      }
      setDeleteTarget(null);
    } catch (err) {
      console.error('Delete creation error:', err);
      setDeleteTargetError('Could not delete this creation right now.');
    } finally {
      setDeletingTarget(false);
    }
  };

  const handleConfirmRenameTarget = async (nextTitle: string) => {
    if (!renameTarget) return;
    setRenamingTarget(true);
    setRenameTargetError(null);
    try {
      if (renameTarget.kind === 'cloud') {
        const updated = await renameCreation(renameTarget.item, nextTitle);
        setCloudCreations((prev) =>
          prev.map((c) => (c.id === updated.id ? { ...c, title: updated.title } : c))
        );
      } else {
        const savedTitle = renameLocalCreation(renameTarget.item.id, nextTitle);
        setGuestCreations((prev) =>
          prev.map((item) =>
            item.id === renameTarget.item.id ? { ...item, title: savedTitle } : item
          )
        );
      }
      setRenameTarget(null);
    } catch (err) {
      console.error('Rename creation error:', err);
      setRenameTargetError('Could not rename this creation right now.');
    } finally {
      setRenamingTarget(false);
    }
  };

  const handleMigrateGuest = async () => {
    if (!user || !isEmailVerified || pendingMigration.length === 0) return;
    setMigrating(true);
    setCloudError(null);
    setMigrationResult(null);
    try {
      const result = await migrateLocalCreationsToCloud(user.uid, pendingMigration);
      setMigrationResult(result);
      const remaining = getPendingLocalCreations(user.uid);
      setPendingMigration(remaining);
      if (remaining.length === 0) {
        markGuestMigrationHandled(user.uid);
        setShowMigrationPrompt(false);
      }
      await refreshCloud();
    } catch (err) {
      console.error('Migration error:', err);
      setCloudError('Could not transfer guest creations right now.');
    } finally {
      setMigrating(false);
    }
  };

  const handleDismissMigration = () => {
    if (user) {
      markGuestMigrationHandled(user.uid);
    }
    setShowMigrationPrompt(false);
  };

  const handleEmailChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingEmail(true);
    setEmailStatus(null);
    try {
      await changeEmail(nextEmailInput, providerInfo.hasPassword ? emailPasswordInput : undefined);
      setEmailStatus({
        kind: 'ok',
        text: 'Verification link sent to your new email. Your address updates once verified.',
      });
      setNextEmailInput('');
      setEmailPasswordInput('');
    } catch (err) {
      setEmailStatus({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setChangingEmail(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdStatus(null);
    if (newPwd !== confirmPwd) {
      setPwdStatus({ kind: 'err', text: 'New passwords do not match.' });
      return;
    }
    if (newPwd.length < 6) {
      setPwdStatus({ kind: 'err', text: 'Password must be at least 6 characters.' });
      return;
    }
    setChangingPwd(true);
    try {
      await changePassword(currentPwd, newPwd);
      setPwdStatus({ kind: 'ok', text: 'Password updated.' });
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
    } catch (err) {
      setPwdStatus({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setChangingPwd(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      setCloudCreations([]);
      setGuestCreations(loadLocalCreations());
      setShowLogoutConfirm(false);
      setAccountSubView('main');
      setGuestAuthMode(null);
      selectTab('creations');
      onAfterSignOut?.();
    } catch (err) {
      console.error('Sign out error:', err);
      setShowLogoutConfirm(false);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteAccountError(null);
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setDeleteAccountError('Please type DELETE to confirm.');
      return;
    }
    if (providerInfo.hasPassword && !deletePwd) {
      setDeleteAccountError('Please enter your current password.');
      return;
    }
    setDeletingAccount(true);
    try {
      await deleteAccount(providerInfo.hasPassword ? deletePwd : undefined);
      setCloudCreations([]);
      setGuestCreations(loadLocalCreations());
      setShowDeleteAccountDialog(false);
      setDeleteConfirmText('');
      setDeletePwd('');
      setAccountSubView('main');
      selectTab('creations');
      onAfterSignOut?.();
    } catch (err) {
      setDeleteAccountError(mapAuthError(err));
    } finally {
      setDeletingAccount(false);
    }
  };

  const filteredCloud = useMemo(() => {
    if (filterType === 'all') return cloudCreations;
    return cloudCreations.filter((c) => c.experienceType === filterType);
  }, [cloudCreations, filterType]);

  const filteredGuest = useMemo(() => {
    if (filterType === 'all') return guestCreations;
    return guestCreations.filter((item) => item.template.runtimeTarget?.kind === filterType);
  }, [guestCreations, filterType]);

  const savedAvatarUrl = originalValues.photoURL;
  const displayedAvatarUrl = isEditingProfile
    ? pendingPhotoPreviewUrl || (pendingRemovePhoto ? '' : savedAvatarUrl)
    : savedAvatarUrl;
  const displayNameText = originalValues.displayName || 'Creator';
  const genderLabel =
    GENDER_OPTIONS.find((opt) => opt.value === originalValues.gender)?.label || 'Prefer not to say';
  const deleteAccountReady =
    deleteConfirmText.trim().toUpperCase() === 'DELETE' &&
    (!providerInfo.hasPassword || deletePwd.length > 0);

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
      <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

      {/* Simple Whisker Header with Back Navigation */}
      <header className="sticky top-0 z-30 bg-[#FBF8F1]/92 backdrop-blur-sm border-b border-[#2E2925]/8 pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleHeaderBack}
            aria-label="Back"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 rounded-full text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F2ECE1] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="Whisker"
            className="text-xl font-semibold tracking-[-0.025em] text-[#2E2925] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-brand)' }}
          >
            whisker.
          </button>

          <div className="w-11 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 py-6 sm:py-8 space-y-6">
        {/* Two-Tab Switcher: My Creations (default) | My Account */}
        <nav
          aria-label="Personal space"
          className="grid grid-cols-2 gap-1.5 max-w-xs mx-auto p-1 rounded-full bg-[#EFE9DD]/75 border border-[#2E2925]/8"
        >
          <button
            type="button"
            onClick={() => selectTab('creations')}
            aria-current={tab === 'creations' ? 'page' : undefined}
            className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'creations'
                ? 'bg-[#2E2925] text-[#FFFDF8] shadow-xs'
                : 'text-[#5C534B] hover:text-[#2E2925]'
            }`}
          >
            My Creations
          </button>
          <button
            type="button"
            onClick={() => selectTab('account')}
            aria-current={tab === 'account' ? 'page' : undefined}
            className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'account'
                ? 'bg-[#2E2925] text-[#FFFDF8] shadow-xs'
                : 'text-[#5C534B] hover:text-[#2E2925]'
            }`}
          >
            My Account
          </button>
        </nav>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#7B7167]">Loading…</div>
        ) : (
          <>
            {user && <EmailVerificationBanner />}

            {/* === MY CREATIONS (DEFAULT / PRIMARY SCREEN) === */}
            {tab === 'creations' && (
              <section aria-label="My Creations" className="space-y-5 w-full">
                {/* Safe Guest-to-Account Transfer Offer */}
                {user && showMigrationPrompt && pendingMigration.length > 0 && (
                  <section className="rounded-2xl border border-[#2E2925]/12 bg-[#FFFDF8] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <UploadCloud
                        className="w-5 h-5 text-[#7C8E7A] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-medium text-[#2E2925]">
                          Transfer {pendingMigration.length} guest{' '}
                          {pendingMigration.length === 1 ? 'creation' : 'creations'}?
                        </p>
                        <p className="text-xs text-[#645B53] mt-0.5">
                          Copies stay safely preserved on this device.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleDismissMigration}
                        className="min-h-[40px] px-4 rounded-full border border-[#2E2925]/15 text-xs font-medium text-[#5C534B] hover:bg-[#F4EFE4]"
                      >
                        Keep separate
                      </button>
                      <button
                        type="button"
                        disabled={migrating || !isEmailVerified}
                        onClick={handleMigrateGuest}
                        className="min-h-[40px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34] disabled:opacity-50"
                      >
                        {migrating ? 'Transferring…' : 'Transfer'}
                      </button>
                    </div>
                  </section>
                )}

                {migrationResult && (
                  <div
                    role="status"
                    className="rounded-xl bg-[#F3F8F2] border border-[#6C8E68]/30 px-4 py-3 text-xs text-[#3C563B]"
                  >
                    Transferred {migrationResult.migratedCount}{' '}
                    {migrationResult.migratedCount === 1 ? 'creation' : 'creations'}.
                    {migrationResult.failedCount > 0
                      ? ` ${migrationResult.failedCount} could not be transferred.`
                      : ''}
                  </div>
                )}

                {cloudError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#FDF2F0] border border-[#C97B72]/35 px-4 py-3 text-xs text-[#8C3F37]"
                  >
                    {cloudError}
                  </div>
                )}

                {((user && cloudCreations.length > 0) || (!user && guestCreations.length > 0)) && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <WhiskerSelect
                      id="creations-filter-select"
                      variant="pill"
                      ariaLabel="Filter creations"
                      value={filterType}
                      onChange={setFilterType}
                      options={FILTER_OPTIONS}
                      className="min-w-[152px]"
                    />
                    <button
                      type="button"
                      onClick={onExploreCatalogue}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Explore experiences</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {user ? (
                  loadingCloud ? (
                    <div className="py-16 text-center text-sm text-[#7B7167]">Loading…</div>
                  ) : filteredCloud.length === 0 ? (
                    <div className="paper-card rounded-2xl px-6 py-12 text-center max-w-md mx-auto">
                      <div className="flex justify-center mb-3">
                        <MochiCharacter mood="reading" size={88} />
                      </div>
                      <h3
                        className="text-xl font-medium text-[#2E2925]"
                        style={{ fontFamily: 'var(--font-serif-story)' }}
                      >
                        No creations yet
                      </h3>
                      <button
                        type="button"
                        onClick={onExploreCatalogue}
                        className="mt-5 inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34]"
                      >
                        <span>Explore experiences</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredCloud.map((item) => {
                        const tpl =
                          EXPERIENCE_TEMPLATES.find((t) => t.id === item.templateId) ??
                          EXPERIENCE_TEMPLATES[0];

                        return (
                          <article
                            key={item.id}
                            className="paper-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
                          >
                            <div>
                              <button
                                type="button"
                                onClick={() => onOpenCloudCreation?.(item)}
                                className="block w-full text-left rounded-xl"
                              >
                                <TemplatePreview template={tpl} compact />
                              </button>
                              <div className="mt-4 flex items-center justify-between gap-2 text-[11px] text-[#8C8278]">
                                <span className="truncate">{tpl.name}</span>
                                <span>{item.published ? 'Shared' : 'Private'}</span>
                              </div>
                              <h3
                                className="mt-1 text-xl font-medium text-[#2E2925] truncate"
                                style={{ fontFamily: 'var(--font-serif-story)' }}
                              >
                                {item.title}
                              </h3>
                            </div>

                            <div className="mt-5 pt-4 border-t border-[#2E2925]/8 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenCloudCreation?.(item)}
                                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34]"
                              >
                                <span>Open</span>
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenameTargetError(null);
                                    setRenameTarget({ kind: 'cloud', item });
                                  }}
                                  aria-label={`Rename ${item.title}`}
                                  title="Rename"
                                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#645B53] hover:text-[#2E2925] hover:bg-[#EFE9DD]"
                                >
                                  <Pencil className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onShareCloudCreation?.(item)}
                                  aria-label={`Share ${item.title}`}
                                  title="Share"
                                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#645B53] hover:text-[#2E2925] hover:bg-[#EFE9DD]"
                                >
                                  <Link2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateCloud(item)}
                                  aria-label={`Duplicate ${item.title}`}
                                  title="Duplicate"
                                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#645B53] hover:text-[#2E2925] hover:bg-[#EFE9DD]"
                                >
                                  <Copy className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteTargetError(null);
                                    setDeleteTarget({ kind: 'cloud', item });
                                  }}
                                  aria-label={`Delete ${item.title}`}
                                  title="Delete"
                                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#7B7167] hover:text-[#9E4B4B] hover:bg-[#F7EAE8]"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )
                ) : filteredGuest.length === 0 ? (
                  <div className="paper-card rounded-2xl px-6 py-12 text-center max-w-md mx-auto">
                    <div className="flex justify-center mb-3">
                      <MochiCharacter mood="reading" size={88} />
                    </div>
                    <h3
                      className="text-xl font-medium text-[#2E2925]"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      No creations yet
                    </h3>
                    <button
                      type="button"
                      onClick={onExploreCatalogue}
                      className="mt-5 inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34]"
                    >
                      <span>Explore experiences</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredGuest.map((item) => (
                      <article
                        key={item.id}
                        className="paper-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
                      >
                        <div>
                          <button
                            type="button"
                            onClick={() => onOpenTemplate(item.template, item.deckStorageId)}
                            className="block w-full text-left rounded-xl"
                          >
                            <TemplatePreview template={item.template} compact />
                          </button>
                          <p className="mt-4 text-[11px] text-[#8C8278] truncate">
                            {item.template.name}
                          </p>
                          <h3
                            className="mt-1 text-xl font-medium text-[#2E2925] truncate"
                            style={{ fontFamily: 'var(--font-serif-story)' }}
                          >
                            {item.title}
                          </h3>
                        </div>

                        <div className="mt-5 pt-4 border-t border-[#2E2925]/8 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenTemplate(item.template, item.deckStorageId)}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34]"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setRenameTargetError(null);
                                setRenameTarget({ kind: 'guest', item });
                              }}
                              aria-label={`Rename ${item.title}`}
                              title="Rename"
                              className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#645B53] hover:text-[#2E2925] hover:bg-[#EFE9DD]"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTargetError(null);
                                setDeleteTarget({ kind: 'guest', item });
                              }}
                              aria-label={`Delete ${item.title}`}
                              title="Delete"
                              className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#7B7167] hover:text-[#9E4B4B] hover:bg-[#F7EAE8]"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* === MY ACCOUNT === */}
            {tab === 'account' &&
              (!user ? (
                guestAuthMode ? (
                  <AuthCard
                    initialMode={guestAuthMode}
                    onSuccess={refreshCloud}
                  />
                ) : (
                  <section className="max-w-md mx-auto paper-card rounded-2xl p-7 text-center space-y-5">
                    <div className="w-16 h-16 mx-auto rounded-full bg-[#F4EFE4] border border-[#2E2925]/10 flex items-center justify-center text-[#7B7167]">
                      <UserRound className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <h2
                      className="text-3xl font-medium text-[#2E2925]"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      Guest
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setGuestAuthMode('signin')}
                        className="w-full min-h-[46px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                      >
                        Sign in
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuestAuthMode('register')}
                        className="w-full min-h-[46px] px-5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-[#2E2925] text-sm font-medium hover:bg-[#F4EFE4] transition-colors"
                      >
                        Create account
                      </button>
                    </div>
                  </section>
                )
              ) : accountSubView === 'privacy' ? (
                /* PRIVACY SETTINGS SUB-VIEW: Email management + Password/Google security */
                <section className="max-w-lg mx-auto space-y-5">
                  <div className="paper-card rounded-2xl p-6 sm:p-8 space-y-5">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#7B7167]" aria-hidden="true" />
                      <h2
                        className="text-2xl font-medium text-[#2E2925]"
                        style={{ fontFamily: 'var(--font-serif-story)' }}
                      >
                        Privacy Settings
                      </h2>
                    </div>

                    {/* Email Address & Change Email inside Privacy Settings */}
                    <div className="pt-2 pb-5 border-b border-[#2E2925]/10 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C534B]">
                            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Email address</span>
                          </div>
                          <p className="text-sm text-[#2E2925] truncate mt-1">{user.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowEmailChange((v) => !v);
                            setEmailStatus(null);
                          }}
                          className="min-h-[34px] px-3.5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-xs font-medium text-[#2E2925] hover:bg-[#F4EFE4] transition-colors shrink-0"
                        >
                          {showEmailChange ? 'Cancel' : 'Change email'}
                        </button>
                      </div>

                      {showEmailChange && (
                        <form onSubmit={handleEmailChangeSubmit} className="space-y-2.5 pt-1">
                          <input
                            type="email"
                            value={nextEmailInput}
                            onChange={(e) => setNextEmailInput(e.target.value)}
                            placeholder="New email address"
                            required
                            className="w-full min-h-[42px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm focus:outline-none focus:border-[#2E2925]/45"
                          />
                          {providerInfo.hasPassword && (
                            <input
                              type="password"
                              value={emailPasswordInput}
                              onChange={(e) => setEmailPasswordInput(e.target.value)}
                              placeholder="Current password to confirm"
                              required
                              className="w-full min-h-[42px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm focus:outline-none focus:border-[#2E2925]/45"
                            />
                          )}
                          {emailStatus && (
                            <p
                              role={emailStatus.kind === 'err' ? 'alert' : 'status'}
                              className={`text-xs font-medium ${
                                emailStatus.kind === 'err' ? 'text-[#8C3F37]' : 'text-[#4A6B4A]'
                              }`}
                            >
                              {emailStatus.text}
                            </p>
                          )}
                          <button
                            type="submit"
                            disabled={changingEmail}
                            className="min-h-[40px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34] disabled:opacity-60"
                          >
                            {changingEmail ? 'Sending link…' : 'Verify new email'}
                          </button>
                        </form>
                      )}
                    </div>

                    {/* Password / Google Sign-in Security */}
                    {providerInfo.hasPassword ? (
                      <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                        <h3 className="text-sm font-medium text-[#2E2925]">Change password</h3>
                        <div>
                          <label
                            htmlFor="privacy-current-pwd"
                            className="block text-xs font-medium text-[#5C534B] mb-1"
                          >
                            Current password
                          </label>
                          <input
                            id="privacy-current-pwd"
                            type="password"
                            value={currentPwd}
                            onChange={(e) => setCurrentPwd(e.target.value)}
                            autoComplete="current-password"
                            required
                            className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm focus:outline-none focus:border-[#2E2925]/45"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="privacy-new-pwd"
                            className="block text-xs font-medium text-[#5C534B] mb-1"
                          >
                            New password
                          </label>
                          <input
                            id="privacy-new-pwd"
                            type="password"
                            value={newPwd}
                            onChange={(e) => setNewPwd(e.target.value)}
                            autoComplete="new-password"
                            minLength={6}
                            required
                            className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm focus:outline-none focus:border-[#2E2925]/45"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="privacy-confirm-pwd"
                            className="block text-xs font-medium text-[#5C534B] mb-1"
                          >
                            Confirm new password
                          </label>
                          <input
                            id="privacy-confirm-pwd"
                            type="password"
                            value={confirmPwd}
                            onChange={(e) => setConfirmPwd(e.target.value)}
                            autoComplete="new-password"
                            minLength={6}
                            required
                            className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm focus:outline-none focus:border-[#2E2925]/45"
                          />
                        </div>

                        {pwdStatus && (
                          <p
                            role={pwdStatus.kind === 'err' ? 'alert' : 'status'}
                            className={`text-xs font-medium ${
                              pwdStatus.kind === 'err' ? 'text-[#8C3F37]' : 'text-[#4A6B4A]'
                            }`}
                          >
                            {pwdStatus.text}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={changingPwd}
                          className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] disabled:opacity-60"
                        >
                          {changingPwd ? 'Updating…' : 'Change password'}
                        </button>
                      </form>
                    ) : (
                      <div className="rounded-xl bg-[#F4EFE4] p-4 text-sm text-[#5C534B] space-y-1">
                        <p>Your account is secured through Google.</p>
                        <p>Manage your password and sign-in security through your Google Account.</p>
                      </div>
                    )}
                  </div>
                </section>
              ) : (
                /* SIGNED-IN PROFILE (NO EMAIL HERE — EMAIL IS IN PRIVACY SETTINGS) */
                <div className="max-w-lg mx-auto space-y-5">
                  <section className="paper-card rounded-2xl p-6 sm:p-8 space-y-6">
                    {/* Profile Header: Avatar + Name + Username */}
                    <div className="flex items-center gap-4 pb-5 border-b border-[#2E2925]/8">
                      <div className="relative shrink-0">
                        {displayedAvatarUrl ? (
                          <img
                            src={displayedAvatarUrl}
                            alt={displayNameText}
                            className="w-20 h-20 rounded-full object-cover border border-[#2E2925]/12 bg-[#F4EFE4]"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-full bg-[#F4EFE4] border border-[#2E2925]/10 flex items-center justify-center text-[#7B7167]">
                            <UserRound className="w-9 h-9" aria-hidden="true" />
                          </div>
                        )}
                        {isEditingProfile && (
                          <>
                            <button
                              type="button"
                              disabled={savingProfile}
                              onClick={() => fileInputRef.current?.click()}
                              aria-label="Upload or change profile picture"
                              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#2E2925] text-[#FFFDF8] border-2 border-[#FFFDF8] flex items-center justify-center shadow-sm hover:bg-[#413A34] disabled:opacity-50 transition-colors"
                            >
                              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              onChange={handlePhotoFileSelected}
                              className="hidden"
                            />
                          </>
                        )}
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        <h2
                          className="text-2xl font-medium text-[#2E2925] truncate"
                          style={{ fontFamily: 'var(--font-serif-story)' }}
                        >
                          {displayNameText}
                        </h2>
                        {originalValues.username && (
                          <p className="text-sm text-[#6B6158] truncate">
                            @{originalValues.username}
                          </p>
                        )}
                        {isEditingProfile && (
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            <button
                              type="button"
                              disabled={savingProfile}
                              onClick={() => fileInputRef.current?.click()}
                              className="text-xs font-medium text-[#5C534B] hover:text-[#2E2925] underline underline-offset-2 disabled:opacity-50"
                            >
                              {displayedAvatarUrl ? 'Change photo' : 'Upload photo'}
                            </button>
                            {displayedAvatarUrl && (
                              <button
                                type="button"
                                disabled={savingProfile}
                                onClick={() => setShowRemovePhotoConfirm(true)}
                                className="text-xs font-medium text-[#8C3F37] hover:text-[#6E342D] underline underline-offset-2 disabled:opacity-50"
                              >
                                Remove photo
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {photoStatus && (
                      <p
                        role={photoStatus.kind === 'err' ? 'alert' : 'status'}
                        className={`text-xs font-medium ${
                          photoStatus.kind === 'err' ? 'text-[#8C3F37]' : 'text-[#4A6B4A]'
                        }`}
                      >
                        {photoStatus.text}
                      </p>
                    )}

                    {/* Profile Fields: View State by Default, Editable After Tapping Edit */}
                    <form onSubmit={handleSaveProfile} className="space-y-4">
                      <div>
                        <label
                          htmlFor="profile-name-input"
                          className="block text-xs font-medium text-[#5C534B] mb-1"
                        >
                          Name
                        </label>
                        {isEditingProfile ? (
                          <input
                            id="profile-name-input"
                            type="text"
                            value={nameInput}
                            onChange={(e) => setNameInput(e.target.value)}
                            required
                            className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#2E2925]/45"
                          />
                        ) : (
                          <p className="min-h-[44px] px-3.5 flex items-center rounded-xl bg-[#F7F2E8]/75 text-sm text-[#2E2925]">
                            {originalValues.displayName || 'Not set'}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor="profile-username-input"
                            className="block text-xs font-medium text-[#5C534B]"
                          >
                            Username
                          </label>
                          {isEditingProfile && usernameStatus.kind === 'checking' && (
                            <span className="text-[11px] text-[#8C8278]">Checking…</span>
                          )}
                          {isEditingProfile && usernameStatus.kind === 'available' && (
                            <span className="text-[11px] font-medium text-[#4A6B4A]">
                              Available
                            </span>
                          )}
                        </div>
                        {isEditingProfile ? (
                          <>
                            <input
                              id="profile-username-input"
                              type="text"
                              maxLength={USERNAME_MAX_LENGTH}
                              value={usernameInput}
                              onChange={(e) => {
                                const { value: cleaned, stripped } = sanitizeUsernameInput(
                                  e.target.value
                                );
                                setUsernameInput(cleaned);
                                setUsernameCharNotice(
                                  stripped
                                    ? 'Use only English letters, numbers, _ and . (no spaces).'
                                    : null
                                );
                              }}
                              autoComplete="username"
                              autoCapitalize="none"
                              spellCheck={false}
                              placeholder="Choose a unique username"
                              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#2E2925]/45"
                            />
                            {usernameCharNotice ? (
                              <p role="alert" className="mt-1 text-[11px] text-[#8C3F37]">
                                {usernameCharNotice}
                              </p>
                            ) : usernameStatus.kind === 'invalid' ? (
                              <p role="alert" className="mt-1 text-[11px] text-[#8C3F37]">
                                {usernameStatus.text}
                              </p>
                            ) : (
                              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#8C8278]">
                                <span>3–15 characters: letters, numbers, _ and . only.</span>
                                <span className="tabular-nums shrink-0">
                                  {usernameInput.length}/{USERNAME_MAX_LENGTH}
                                </span>
                              </div>
                            )}
                          </>
                        ) : (
                          <p className="min-h-[44px] px-3.5 flex items-center rounded-xl bg-[#F7F2E8]/75 text-sm text-[#2E2925]">
                            {originalValues.username ? `@${originalValues.username}` : 'Not set'}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="profile-dob-picker"
                            className="block text-xs font-medium text-[#5C534B] mb-1"
                          >
                            Date of birth
                          </label>
                          {isEditingProfile ? (
                            <WhiskerDatePicker
                              id="profile-dob-picker"
                              value={dobInput}
                              onChange={setDobInput}
                              placeholder="Select date"
                            />
                          ) : (
                            <p className="min-h-[44px] px-3.5 flex items-center rounded-xl bg-[#F7F2E8]/75 text-sm text-[#2E2925]">
                              {originalValues.dateOfBirth
                                ? formatReadableDate(originalValues.dateOfBirth)
                                : 'Not set'}
                            </p>
                          )}
                        </div>

                        <div>
                          <p className="block text-xs font-medium text-[#5C534B] mb-1">Age</p>
                          <p
                            aria-live="polite"
                            className="min-h-[44px] px-3.5 flex items-center rounded-xl bg-[#F4EFE4]/60 text-sm text-[#5C534B] tabular-nums"
                          >
                            {displayAge !== null ? `${displayAge} years` : '—'}
                          </p>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="profile-gender-select"
                          className="block text-xs font-medium text-[#5C534B] mb-1"
                        >
                          Gender
                        </label>
                        {isEditingProfile ? (
                          <WhiskerSelect
                            id="profile-gender-select"
                            ariaLabel="Gender"
                            value={genderInput}
                            onChange={setGenderInput}
                            options={GENDER_OPTIONS}
                            placeholder="Prefer not to say"
                          />
                        ) : (
                          <p className="min-h-[44px] px-3.5 flex items-center rounded-xl bg-[#F7F2E8]/75 text-sm text-[#2E2925]">
                            {genderLabel}
                          </p>
                        )}
                      </div>

                      {profileStatus && (
                        <p
                          role={profileStatus.kind === 'err' ? 'alert' : 'status'}
                          className={`text-xs font-medium ${
                            profileStatus.kind === 'err' ? 'text-[#8C3F37]' : 'text-[#4A6B4A]'
                          }`}
                        >
                          {profileStatus.text}
                        </p>
                      )}

                      {/* Bottom Action Row: Edit (default) OR Cancel + Save / Save changes (edit mode) */}
                      <div className="pt-2 flex items-center justify-end gap-2.5">
                        {!isEditingProfile ? (
                          <button
                            type="button"
                            onClick={handleStartEditProfile}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={savingProfile}
                              onClick={handleCancelEditProfile}
                              className="inline-flex items-center justify-center min-h-[42px] px-5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-50 transition-colors"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={!canSaveProfile}
                              className={`inline-flex items-center justify-center min-h-[42px] px-6 rounded-full text-sm font-medium transition-colors ${
                                canSaveProfile
                                  ? 'bg-[#2E2925] text-[#FFFDF8] hover:bg-[#413A34]'
                                  : 'bg-[#E6E2DC] text-[#9A938A] cursor-not-allowed'
                              }`}
                            >
                              {savingProfile
                                ? 'Saving…'
                                : hasAnyChanges && canSaveProfile
                                  ? 'Save changes'
                                  : 'Save'}
                            </button>
                          </>
                        )}
                      </div>
                    </form>
                  </section>

                  {/* Privacy Settings Navigation Row */}
                  <button
                    type="button"
                    onClick={() => setAccountSubView('privacy')}
                    className="w-full paper-card rounded-2xl px-6 py-4 flex items-center justify-between text-left hover:bg-[#FFFDF8] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Lock className="w-4 h-4 text-[#7B7167]" aria-hidden="true" />
                      <span className="text-sm font-medium text-[#2E2925]">Privacy Settings</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8C8278]" aria-hidden="true" />
                  </button>

                  {/* Log Out (single confirmation dialog) */}
                  <button
                    type="button"
                    onClick={() => setShowLogoutConfirm(true)}
                    className="w-full min-h-[48px] px-6 rounded-2xl border border-[#2E2925]/12 bg-[#FFFDF8] text-[#2E2925] text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#F4EFE4] transition-colors"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Log Out</span>
                  </button>

                  {/* Danger Zone: Delete Account on same horizontal line when width allows */}
                  <section className="rounded-2xl border border-[#C97B72]/35 bg-[#FDF5F4] px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[#8C3F37] min-w-0">
                      <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <h3 className="text-sm font-semibold truncate">Danger Zone</h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteAccountError(null);
                        setDeleteConfirmText('');
                        setDeletePwd('');
                        setShowDeleteAccountDialog(true);
                      }}
                      className="min-h-[40px] px-4 rounded-full border border-[#C97B72]/50 bg-[#FFFDF8] text-[#8C3F37] text-xs font-medium hover:bg-[#F9E3E0] transition-colors whitespace-nowrap shrink-0"
                    >
                      Delete Account
                    </button>
                  </section>
                </div>
              ))}
          </>
        )}
      </main>

      <WhiskerPageEnding className="max-w-5xl mx-auto px-5 sm:px-8 mt-4 sm:mt-6" />

      {/* Single-step confirmation: Remove profile photo */}
      <ConfirmDialog
        open={showRemovePhotoConfirm}
        steps={[
          {
            title: 'Remove profile picture?',
            description: 'Your profile picture will be removed when you save changes.',
            confirmLabel: 'Remove',
            cancelLabel: 'Cancel',
          },
        ]}
        onCancel={() => setShowRemovePhotoConfirm(false)}
        onConfirm={handleConfirmStageRemovePhoto}
      />

      {/* Single-step confirmation: Log Out */}
      <ConfirmDialog
        open={showLogoutConfirm}
        destructive={false}
        busy={loggingOut}
        steps={[
          {
            title: 'Log out of Whisker?',
            description: 'You can sign back in anytime to access your saved creations.',
            confirmLabel: 'Log Out',
            cancelLabel: 'Cancel',
          },
        ]}
        onCancel={() => {
          if (!loggingOut) setShowLogoutConfirm(false);
        }}
        onConfirm={handleConfirmLogout}
      />

      {/* Single-step confirmation: Delete creation (Cloud or Guest) */}
      <ConfirmDialog
        open={deleteTarget !== null}
        busy={deletingTarget}
        error={deleteTargetError}
        steps={[
          {
            title: 'Delete this creation?',
            description: deleteTarget
              ? deleteTarget.kind === 'cloud'
                ? `"${deleteTarget.item.title}" and any linked share access will be permanently deleted.`
                : `"${deleteTarget.item.title}" will be permanently deleted from this device.`
              : '',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
          },
        ]}
        onCancel={() => {
          if (!deletingTarget) {
            setDeleteTarget(null);
            setDeleteTargetError(null);
          }
        }}
        onConfirm={handleConfirmDeleteTarget}
      />

      {/* Single-step confirmation: Delete Account */}
      <ConfirmDialog
        open={showDeleteAccountDialog}
        busy={deletingAccount}
        error={deleteAccountError}
        finalConfirmDisabled={!deleteAccountReady}
        steps={[
          {
            title: 'Delete your account?',
            description: providerInfo.hasPassword
              ? 'This permanently deletes your account, username, synced creations, share links, and photos. Guest creations on this device stay untouched. Enter your password and type DELETE to confirm.'
              : 'This permanently deletes your account, username, synced creations, share links, and photos. Guest creations on this device stay untouched. Type DELETE to confirm.',
            confirmLabel: 'Delete Account',
            cancelLabel: 'Cancel',
          },
        ]}
        finalStepContent={
          <div className="space-y-2.5">
            {providerInfo.hasPassword && (
              <input
                type="password"
                value={deletePwd}
                onChange={(e) => setDeletePwd(e.target.value)}
                placeholder="Current password"
                autoComplete="current-password"
                className="w-full min-h-[42px] rounded-xl bg-[#FFFDF8] border border-[#C97B72]/40 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#9E4B4B]"
              />
            )}
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
              autoCapitalize="characters"
              spellCheck={false}
              className="w-full min-h-[42px] rounded-xl bg-[#FFFDF8] border border-[#C97B72]/40 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#9E4B4B]"
            />
          </div>
        }
        onCancel={() => {
          if (!deletingAccount) {
            setShowDeleteAccountDialog(false);
            setDeleteAccountError(null);
            setDeleteConfirmText('');
            setDeletePwd('');
          }
        }}
        onConfirm={handleConfirmDeleteAccount}
      />
      {/* Rename creation dialog (Cloud or Guest) */}
      <RenameDialog
        open={renameTarget !== null}
        initialTitle={renameTarget?.item.title ?? ''}
        busy={renamingTarget}
        error={renameTargetError}
        onCancel={() => {
          if (!renamingTarget) {
            setRenameTarget(null);
            setRenameTargetError(null);
          }
        }}
        onSave={handleConfirmRenameTarget}
      />
    </div>
  );
};
