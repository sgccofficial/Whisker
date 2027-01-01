import React from 'react';
import { ArrowLeft, Eye, Pencil } from 'lucide-react';
import { EditorMode } from './InlineEditorContext';
import { UndoRedoControls } from './UndoRedoControls';

interface ExperienceChromeProps {
  mode: EditorMode;
  onModeChange: (mode: EditorMode) => void;
  onBack: () => void;
  backLabel?: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  readOnly?: boolean;
  showWatermarkInPreview?: boolean;
  editSubBar?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

/**
 * Shared sticky header and understated preview watermark matching Whisker's
 * design system. Shows Undo/Redo with Share centered directly underneath in
 * both Edit and Preview modes for creators, and hides all creator controls for
 * read-only shared link recipients.
 */
export const ExperienceChrome: React.FC<ExperienceChromeProps> = ({
  mode,
  onModeChange,
  onBack,
  backLabel = 'Back',
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  readOnly = false,
  showWatermarkInPreview = true,
  editSubBar,
  rightSlot,
}) => {
  return (
    <>
      <header
        data-editor-top-bar="true"
        className="sticky top-0 z-40 w-full bg-[#FBF8F1]/92 backdrop-blur-sm border-b border-[#2E2925]/8 px-3 sm:px-5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 flex flex-col items-center gap-2"
      >
        <div className="w-full max-w-5xl grid grid-cols-[1fr_auto_1fr] items-start gap-2">
          <div className="justify-self-start pt-0.5">
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-[#FFFDF8] border border-[#2E2925]/10 text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors shadow-2xs shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="justify-self-center pt-0.5">
            {!readOnly && (
              <div
                role="group"
                aria-label="Editor mode"
                className="inline-flex items-center p-1 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 shadow-2xs"
              >
                <button
                  type="button"
                  aria-pressed={mode === 'edit'}
                  onClick={() => onModeChange('edit')}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 min-h-[32px] sm:min-h-[34px] px-2.5 sm:px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'edit'
                      ? 'bg-[#2E2925] text-[#FFFDF8]'
                      : 'text-[#5C534B] hover:text-[#2E2925]'
                  }`}
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'preview'}
                  onClick={() => onModeChange('preview')}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 min-h-[32px] sm:min-h-[34px] px-2.5 sm:px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'preview'
                      ? 'bg-[#2E2925] text-[#FFFDF8]'
                      : 'text-[#5C534B] hover:text-[#2E2925]'
                  }`}
                >
                  <Eye className="w-3 h-3" aria-hidden="true" />
                  <span>Preview</span>
                </button>
              </div>
            )}
          </div>

          <div className="justify-self-end flex flex-col items-center gap-1.5 w-[82px] sm:w-[88px] shrink-0">
            {!readOnly && (
              <>
                <UndoRedoControls
                  canUndo={canUndo}
                  canRedo={canRedo}
                  onUndo={onUndo}
                  onRedo={onRedo}
                />
                {rightSlot && (
                  <div className="w-full flex items-center justify-center">
                    {rightSlot}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {!readOnly && mode === 'edit' && editSubBar && (
          <div className="w-full max-w-5xl flex items-center justify-center pt-0.5">
            {editSubBar}
          </div>
        )}
      </header>

      {showWatermarkInPreview && (mode === 'preview' || readOnly) && (
        <div
          aria-label="whisker."
          className="relative z-10 w-full flex justify-center pointer-events-none select-none pt-3.5 pb-0.5"
        >
          <span
            className="text-lg sm:text-xl font-semibold tracking-[-0.025em] text-[#7D7267]/50"
            style={{ fontFamily: 'var(--font-brand)' }}
          >
            whisker.
          </span>
        </div>
      )}
    </>
  );
};

interface PalettePopoverButtonProps {
  toneLabel: string;
  swatchColor: string;
  borderColor?: string;
  onClick: () => void;
  ariaLabel?: string;
  className?: string;
}

export const PaletteDotButton: React.FC<PalettePopoverButtonProps> = ({
  toneLabel,
  swatchColor,
  borderColor = 'rgba(46,41,37,0.18)',
  onClick,
  ariaLabel = 'Customize colour palette',
  className = '',
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={ariaLabel}
    title={`Palette: ${toneLabel}`}
    className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-[11px] font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F5F0E6] transition-colors shadow-2xs shrink-0 ${className}`}
  >
    <span
      className="w-3.5 h-3.5 rounded-full shrink-0"
      style={{ backgroundColor: swatchColor, border: `1px solid ${borderColor}` }}
      aria-hidden="true"
    />
    <span className="max-w-[84px] truncate">{toneLabel}</span>
  </button>
);

export const PRIVACY_MESSAGE = 'Your data stays private.';

export const SimplePopover: React.FC<{
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
}> = ({ onClose, className = '', children }) => {
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="dialog"
      className={`absolute z-50 rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-lg p-3 ${className}`}
    >
      {children}
    </div>
  );
};

interface EditableTextFieldProps {
  isEditMode: boolean;
  value: string;
  onChange: (next: string) => void;
  as?: 'p' | 'h1' | 'h2' | 'h3' | 'span';
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Reusable inline text field that renders identically to Preview typography
 * and switches cleanly to a dashed-underline input/textarea in Edit mode.
 */
export const EditableTextField: React.FC<EditableTextFieldProps> = ({
  isEditMode,
  value,
  onChange,
  as = 'p',
  multiline = false,
  rows = 2,
  maxLength = 600,
  placeholder,
  ariaLabel,
  className = '',
  style,
}) => {
  if (!isEditMode) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {value}
      </Tag>
    );
  }

  const editClasses = `${className} w-full bg-transparent border-b border-dashed border-[#2E2925]/22 focus:outline-none focus:border-[#2E2925]/55 transition-colors`;

  if (multiline) {
    return (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`${editClasses} resize-y`}
        style={style}
      />
    );
  }

  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
      maxLength={maxLength}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={editClasses}
      style={style}
    />
  );
};
