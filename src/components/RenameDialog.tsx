import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

interface RenameDialogProps {
  open: boolean;
  initialTitle: string;
  busy?: boolean;
  error?: string | null;
  onCancel: () => void;
  onSave: (nextTitle: string) => void | Promise<void>;
}

const MAX_TITLE_LENGTH = 160;

/**
 * Compact modal matching Whisker's visual design for renaming a saved creation
 * without altering the underlying template or experience content.
 */
export const RenameDialog: React.FC<RenameDialogProps> = ({
  open,
  initialTitle,
  busy = false,
  error = null,
  onCancel,
  onSave,
}) => {
  const [value, setValue] = useState(initialTitle);
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setValue(initialTitle);
    setValidationError(null);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, initialTitle]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  const trimmed = value.trim();
  const isUnchanged = trimmed === initialTitle.trim();
  const canSave = !busy && trimmed.length > 0 && !isUnchanged;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!trimmed) {
      setValidationError('Please enter a title.');
      return;
    }
    if (isUnchanged) return;
    setValidationError(null);
    onSave(trimmed);
  };

  const displayError = validationError || error;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="whisker-rename-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) {
              onCancel();
            }
          }}
          className="fixed inset-0 z-[100] bg-[#2E2925]/30 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-sm rounded-3xl bg-[#FBF8F1] border border-[#2E2925]/12 shadow-xl p-6 space-y-4"
          >
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              aria-label="Close rename dialog"
              className="absolute top-3.5 right-3.5 min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-[#5C534B] hover:bg-[#EFE9DD] disabled:opacity-40 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="pr-8 space-y-1">
              <h2
                id="whisker-rename-title"
                className="text-xl font-medium text-[#2E2925] leading-snug"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                Rename creation
              </h2>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="whisker-rename-input"
                className="block text-xs font-medium text-[#5C534B]"
              >
                Title
              </label>
              <input
                ref={inputRef}
                id="whisker-rename-input"
                type="text"
                maxLength={MAX_TITLE_LENGTH}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (validationError && e.target.value.trim()) {
                    setValidationError(null);
                  }
                }}
                placeholder="Enter a title"
                disabled={busy}
                className="w-full min-h-[44px] rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 px-3.5 text-sm text-[#2E2925] focus:outline-none focus:border-[#2E2925]/45 disabled:opacity-60"
              />
            </div>

            {displayError && (
              <p
                role="alert"
                className="rounded-xl bg-[#FDF2F0] border border-[#C97B72]/35 px-3 py-2 text-xs text-[#8C3F37]"
              >
                {displayError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="min-h-[40px] px-4 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-xs font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canSave}
                className={`min-h-[40px] px-5 rounded-full text-xs font-medium transition-colors ${
                  canSave
                    ? 'bg-[#2E2925] text-[#FFFDF8] hover:bg-[#413A34]'
                    : 'bg-[#E6E2DC] text-[#9A938A] cursor-not-allowed'
                }`}
              >
                {busy ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
