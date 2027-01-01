import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

export interface ConfirmDialogStep {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
}

interface ConfirmDialogProps {
  open: boolean;
  steps: [ConfirmDialogStep] | [ConfirmDialogStep, ConfirmDialogStep];
  destructive?: boolean;
  busy?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  /** Optional extra content rendered on the final step (e.g., DELETE input / password field). */
  finalStepContent?: React.ReactNode;
  finalConfirmDisabled?: boolean;
}

/**
 * Reusable Whisker-styled confirmation dialog supporting single-step and
 * explicit two-step confirmations for destructive actions. Cancelling either
 * step cleanly aborts without modifying data.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  steps,
  destructive = true,
  busy = false,
  error = null,
  onCancel,
  onConfirm,
  finalStepContent,
  finalConfirmDisabled = false,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
    }
  }, [open]);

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

  const isFinalStep = stepIndex >= steps.length - 1;
  const activeStep = steps[Math.min(stepIndex, steps.length - 1)];

  const handlePrimary = () => {
    if (!isFinalStep) {
      setStepIndex((i) => i + 1);
      return;
    }
    onConfirm();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="whisker-confirm-title"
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
          <motion.div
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
              aria-label="Close confirmation dialog"
              className="absolute top-3.5 right-3.5 min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-[#5C534B] hover:bg-[#EFE9DD] disabled:opacity-40 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="pr-8 space-y-1.5">
              {steps.length > 1 && (
                <p className="text-[11px] font-medium text-[#8C8278] tabular-nums">
                  Step {stepIndex + 1} of {steps.length}
                </p>
              )}
              <h2
                id="whisker-confirm-title"
                className="text-xl font-medium text-[#2E2925] leading-snug"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                {activeStep.title}
              </h2>
              <p className="text-sm text-[#645B53] leading-relaxed">
                {activeStep.description}
              </p>
            </div>

            {isFinalStep && finalStepContent}

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#FDF2F0] border border-[#C97B72]/35 px-3 py-2 text-xs text-[#8C3F37]"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="min-h-[40px] px-4 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-xs font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-50 transition-colors"
              >
                {activeStep.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                disabled={busy || (isFinalStep && finalConfirmDisabled)}
                onClick={handlePrimary}
                className={`min-h-[40px] px-5 rounded-full text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  destructive
                    ? 'bg-[#9E4B4B] text-[#FFFDF8] hover:bg-[#823B3B]'
                    : 'bg-[#2E2925] text-[#FFFDF8] hover:bg-[#413A34]'
                }`}
              >
                {busy ? 'Please wait…' : activeStep.confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
