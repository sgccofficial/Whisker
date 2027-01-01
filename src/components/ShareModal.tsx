import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Lock, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  CloudCreationRecord,
  buildShareUrl,
  publishCreationShare,
  revokeCreationShare,
} from '../services/creationService';
import { AuthCard } from './AuthViews';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  creation: CloudCreationRecord | null;
  onUpdatedCreation: (updated: CloudCreationRecord) => void;
  onEnsureSaved?: () => Promise<CloudCreationRecord | null>;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const ShareModal: React.FC<ShareModalProps> = ({
  open,
  onClose,
  creation,
  onUpdatedCreation,
  onEnsureSaved,
}) => {
  const { user, isEmailVerified } = useAuth();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showManualUrl, setShowManualUrl] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string>('');
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setCopied(false);
    setShowManualUrl(false);
    setConfirmingRevoke(false);
    setShareUrl(
      creation && creation.published && creation.shareId
        ? buildShareUrl(creation.shareId)
        : ''
    );
  }, [open, creation]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault();
        if (confirmingRevoke) {
          setConfirmingRevoke(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, confirmingRevoke, onClose]);

  const handleCopyLink = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      let activeUrl = shareUrl;
      if (!activeUrl) {
        const target = (onEnsureSaved ? await onEnsureSaved() : creation) ?? creation;
        if (!target) {
          setError('Could not prepare this experience for sharing right now.');
          return;
        }
        const published = await publishCreationShare(target);
        activeUrl = published.url;
        setShareUrl(activeUrl);
        onUpdatedCreation({ ...target, published: true, shareId: published.shareId });
      }

      const ok = await copyTextWithFallback(activeUrl);
      if (ok) {
        setCopied(true);
        setShowManualUrl(false);
        window.setTimeout(() => setCopied(false), 2400);
      } else {
        setShowManualUrl(true);
        setError('Could not copy automatically. Select the link below to copy it.');
        window.setTimeout(() => {
          urlInputRef.current?.focus();
          urlInputRef.current?.select();
        }, 30);
      }
    } catch (err) {
      console.error('Share link error:', err);
      setError('Could not create a share link right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }, [busy, shareUrl, onEnsureSaved, creation, onUpdatedCreation]);

  const handleRevokeConfirmed = async () => {
    if (!creation) return;
    setBusy(true);
    setError(null);
    try {
      await revokeCreationShare(creation);
      setShareUrl('');
      setCopied(false);
      setShowManualUrl(false);
      setConfirmingRevoke(false);
      onUpdatedCreation({ ...creation, published: false });
    } catch (err) {
      console.error('Revoke share link error:', err);
      setError('Could not revoke this link right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Share this experience"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) {
              onClose();
            }
          }}
          className="fixed inset-0 z-50 bg-[#2E2925]/30 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-sm bg-[#FBF8F1] rounded-3xl border border-[#2E2925]/12 shadow-xl p-5 sm:p-6"
          >
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              aria-label="Close share dialog"
              className="absolute top-3.5 right-3.5 min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-[#5C534B] hover:bg-[#EFE9DD] disabled:opacity-40 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            {!user ? (
              <div className="pt-2">
                <AuthCard
                  title="Sign in to share"
                  subtitle="Sign in to copy a shareable link for this experience."
                />
              </div>
            ) : confirmingRevoke ? (
              <div className="space-y-4">
                <div className="pr-8 space-y-1.5">
                  <h2
                    className="text-xl font-medium text-[#2E2925]"
                    style={{ fontFamily: 'var(--font-serif-story)' }}
                  >
                    Revoke share link?
                  </h2>
                  <p className="text-sm text-[#645B53] leading-relaxed">
                    People with this link will no longer be able to open the experience.
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#FDF2F0] border border-[#C97B72]/35 px-3 py-2 text-xs text-[#8C3F37]"
                  >
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setConfirmingRevoke(false);
                      setError(null);
                    }}
                    className="min-h-[40px] px-4 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-xs font-medium text-[#5C534B] hover:bg-[#F4EFE4] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRevokeConfirmed}
                    className="min-h-[40px] px-5 rounded-full bg-[#9E4B4B] text-[#FFFDF8] text-xs font-medium hover:bg-[#823B3B] disabled:opacity-50"
                  >
                    {busy ? 'Revoking…' : 'Revoke'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="pr-8 space-y-1">
                  <h2
                    className="text-xl font-medium text-[#2E2925]"
                    style={{ fontFamily: 'var(--font-serif-story)' }}
                  >
                    Share this experience
                  </h2>
                  <p className="text-sm text-[#645B53] leading-relaxed">
                    Anyone with the link can open this experience.
                  </p>
                </div>

                {!isEmailVerified && (
                  <div className="rounded-xl border border-[#C69C6D]/40 bg-[#FDF7EC] p-3 text-xs text-[#5C4C38] flex items-start gap-2">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#A47743]" aria-hidden="true" />
                    <span>Verify your email in My Account before sharing.</span>
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#FDF2F0] border border-[#C97B72]/35 px-3 py-2 text-xs text-[#8C3F37]"
                  >
                    {error}
                  </p>
                )}

                {showManualUrl && shareUrl && (
                  <div className="rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3 py-2">
                    <input
                      ref={urlInputRef}
                      type="text"
                      readOnly
                      value={shareUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      aria-label="Share link"
                      className="w-full bg-transparent text-xs text-[#2E2925] focus:outline-none select-all"
                    />
                  </div>
                )}

                <button
                  type="button"
                  disabled={busy || !isEmailVerified}
                  onClick={handleCopyLink}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] disabled:opacity-50 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Link copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>{busy ? 'Copying…' : 'Copy link'}</span>
                    </>
                  )}
                </button>

                {shareUrl && (
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowManualUrl((prev) => !prev);
                        window.setTimeout(() => {
                          urlInputRef.current?.select();
                        }, 30);
                      }}
                      className="text-xs text-[#645B53] hover:text-[#2E2925] underline underline-offset-2"
                    >
                      {showManualUrl ? 'Hide link' : 'View link'}
                    </button>
                    <button
                      type="button"
                      disabled={busy || !isEmailVerified}
                      onClick={() => {
                        setError(null);
                        setConfirmingRevoke(true);
                      }}
                      className="text-xs font-medium text-[#8C3F37] hover:text-[#6E342D] underline underline-offset-2 disabled:opacity-50"
                    >
                      Revoke link
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
