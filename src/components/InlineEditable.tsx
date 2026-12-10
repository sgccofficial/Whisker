import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlignLeft, AlignCenter, AlignRight, Check, Play } from 'lucide-react';
import { TapeTone, TextAlignment } from '../data/experienceContent';
import { useInlineEditor } from './InlineEditorContext';

export const TONE_SWATCHES: Array<{
  tone: TapeTone;
  label: string;
  swatch: string;
  tapeRgba: string;
  sealHex: string;
  sealBorder: string;
}> = [
  {
    tone: 'rose',
    label: 'Dusty Rose',
    swatch: '#D99B9B',
    tapeRgba: 'rgba(217, 155, 155, 0.5)',
    sealHex: '#D18B8B',
    sealBorder: '#B56E6E',
  },
  {
    tone: 'sage',
    label: 'Warm Sage',
    swatch: '#A8BCA5',
    tapeRgba: 'rgba(168, 188, 165, 0.52)',
    sealHex: '#8FA98B',
    sealBorder: '#6F8B6B',
  },
  {
    tone: 'lavender',
    label: 'Soft Lavender',
    swatch: '#C9BFDC',
    tapeRgba: 'rgba(201, 191, 220, 0.54)',
    sealHex: '#A698C2',
    sealBorder: '#8475A5',
  },
  {
    tone: 'peach',
    label: 'Soft Peach',
    swatch: '#EAC5AF',
    tapeRgba: 'rgba(234, 197, 175, 0.56)',
    sealHex: '#D59D7D',
    sealBorder: '#B47C5D',
  },
  {
    tone: 'blue',
    label: 'Pale Blue',
    swatch: '#B8CCE0',
    tapeRgba: 'rgba(184, 204, 224, 0.54)',
    sealHex: '#8AA7C4',
    sealBorder: '#6988A8',
  },
];

export function getToneMeta(tone: TapeTone = 'rose') {
  return TONE_SWATCHES.find((t) => t.tone === tone) ?? TONE_SWATCHES[0];
}

interface EditableTextProps {
  id: string;
  value: string;
  onChange: (next: string) => void;
  as?: 'h1' | 'h2' | 'p' | 'span' | 'div';
  multiline?: boolean;
  placeholder?: string;
  maxLength?: number;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
  alignment?: TextAlignment;
  onAlignmentChange?: (align: TextAlignment) => void;
  /** Optional custom render for Preview/unselected mode (e.g. multi-paragraph formatting) */
  renderDisplay?: (value: string) => React.ReactNode;
}

/**
 * Direct in-place text editor.
 * - In Preview mode: renders the exact element with zero extra editor affordances.
 * - In Edit mode: hover shows a subtle dashed outline; tapping selects and edits directly inline
 *   with a minimal contextual floating bar right above the text.
 */
export const EditableText: React.FC<EditableTextProps> = ({
  id,
  value,
  onChange,
  as = 'p',
  multiline = false,
  placeholder = 'Tap to write...',
  maxLength,
  label = 'Text',
  className = '',
  style,
  alignment,
  onAlignmentChange,
  renderDisplay,
}) => {
  const { isEditMode, selectedId, selectElement, clearSelection } = useInlineEditor();
  const isSelected = isEditMode && selectedId === id;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const alignClass =
    alignment === 'left'
      ? 'text-left'
      : alignment === 'right'
        ? 'text-right'
        : alignment === 'center'
          ? 'text-center'
          : '';

  // Auto-size textarea to match exact rendered height with zero layout jump
  useEffect(() => {
    if (!isSelected) return;
    if (multiline && textareaRef.current) {
      const el = textareaRef.current;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [isSelected, value, multiline]);

  useEffect(() => {
    if (!isSelected) return;
    const focusTimer = window.setTimeout(() => {
      if (multiline && textareaRef.current) {
        textareaRef.current.focus();
      } else if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 10);
    return () => window.clearTimeout(focusTimer);
  }, [isSelected, multiline]);

  const Tag = as;

  // Preview Mode: pure recipient rendering
  if (!isEditMode) {
    if (renderDisplay) {
      return (
        <div className={alignClass} style={style}>
          {renderDisplay(value)}
        </div>
      );
    }
    return (
      <Tag className={`${className} ${alignClass}`.trim()} style={style}>
        {value}
      </Tag>
    );
  }

  // Edit Mode — Selected: direct in-place input/textarea + minimal contextual floating bar
  if (isSelected) {
    return (
      <div
        data-inline-editable="true"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full"
      >
        {/* Minimal contextual floating toolbar positioned right above the selected text */}
        <motion.div
          data-inline-toolbar="true"
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="absolute -top-12 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-full bg-[#2E2925] text-[#FFFDF8] px-2.5 py-1 shadow-lg whitespace-nowrap"
        >
          <span className="text-[11px] text-[#E6DDD1] px-1.5">{label}</span>

          {onAlignmentChange && (
            <>
              <span className="w-px h-3.5 bg-white/15 mx-0.5" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onAlignmentChange('left')}
                aria-label="Align left"
                aria-pressed={alignment === 'left'}
                className={`min-w-[30px] min-h-[30px] rounded-full flex items-center justify-center transition-colors ${
                  alignment === 'left' ? 'bg-white/20 text-white' : 'text-[#D6CCC0] hover:text-white'
                }`}
              >
                <AlignLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onAlignmentChange('center')}
                aria-label="Align center"
                aria-pressed={alignment === 'center'}
                className={`min-w-[30px] min-h-[30px] rounded-full flex items-center justify-center transition-colors ${
                  alignment === 'center' ? 'bg-white/20 text-white' : 'text-[#D6CCC0] hover:text-white'
                }`}
              >
                <AlignCenter className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onAlignmentChange('right')}
                aria-label="Align right"
                aria-pressed={alignment === 'right'}
                className={`min-w-[30px] min-h-[30px] rounded-full flex items-center justify-center transition-colors ${
                  alignment === 'right' ? 'bg-white/20 text-white' : 'text-[#D6CCC0] hover:text-white'
                }`}
              >
                <AlignRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          )}

          <span className="w-px h-3.5 bg-white/15 mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={clearSelection}
            className="inline-flex items-center gap-1 min-h-[30px] px-2 rounded-full bg-[#FFFDF8] text-[#2E2925] text-[11px] font-medium hover:bg-[#F4EFE4] transition-colors"
          >
            <Check className="w-3 h-3" aria-hidden="true" />
            <span>Done</span>
          </button>
        </motion.div>

        {multiline ? (
          <textarea
            ref={textareaRef}
            value={value}
            maxLength={maxLength}
            placeholder={placeholder}
            rows={2}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`Edit ${label}`}
            className={`w-full bg-transparent resize-none outline-none ring-2 ring-[#B56E6E]/75 ring-offset-4 ring-offset-[#FBF8F1]/90 rounded-md overflow-hidden ${className} ${alignClass}`.trim()}
            style={style}
          />
        ) : (
          <input
            ref={inputRef}
            type="text"
            value={value}
            maxLength={maxLength}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                clearSelection();
              }
            }}
            aria-label={`Edit ${label}`}
            className={`w-full bg-transparent outline-none ring-2 ring-[#B56E6E]/75 ring-offset-4 ring-offset-[#FBF8F1]/90 rounded-md ${className} ${alignClass}`.trim()}
            style={style}
          />
        )}
      </div>
    );
  }

  // Edit Mode — Unselected: renders identical design with subtle dashed hover affordance
  const handleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    selectElement(id);
  };

  if (renderDisplay) {
    return (
      <div
        data-inline-editable="true"
        role="button"
        tabIndex={0}
        onClick={handleSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectElement(id);
          }
        }}
        aria-label={`Edit ${label}`}
        className={`cursor-text rounded-md outline-1 outline-dashed outline-[#B56E6E]/25 hover:outline-[#B56E6E]/75 outline-offset-4 transition-[outline-color] ${alignClass}`}
        style={style}
      >
        {value.trim() ? (
          renderDisplay(value)
        ) : (
          <span className="text-sm italic text-[#8C8278]">{placeholder}</span>
        )}
      </div>
    );
  }

  return (
    <Tag
      data-inline-editable="true"
      role="button"
      tabIndex={0}
      onClick={handleSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectElement(id);
        }
      }}
      aria-label={`Edit ${label}`}
      className={`cursor-text rounded-md outline-1 outline-dashed outline-[#B56E6E]/25 hover:outline-[#B56E6E]/75 outline-offset-4 transition-[outline-color] ${className} ${alignClass}`.trim()}
      style={style}
    >
      {value.trim() ? value : <span className="opacity-45 italic">{placeholder}</span>}
    </Tag>
  );
};

interface EditableButtonProps {
  id: string;
  label: string;
  onLabelChange: (next: string) => void;
  onAction: () => void;
  fieldLabel?: string;
  maxLength?: number;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Direct in-place editable interactive button.
 * - Preview mode: normal button executing `onAction`.
 * - Edit mode: clicking selects the button and reveals a lightweight contextual popover
 *   to rename its label directly or test the button action.
 */
export const EditableButton: React.FC<EditableButtonProps> = ({
  id,
  label,
  onLabelChange,
  onAction,
  fieldLabel = 'Button label',
  maxLength = 40,
  className = '',
  children,
}) => {
  const { isEditMode, selectedId, selectElement, clearSelection } = useInlineEditor();
  const isSelected = isEditMode && selectedId === id;
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isSelected) {
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isSelected]);

  if (!isEditMode) {
    return (
      <motion.button
        type="button"
        onClick={onAction}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        className={className}
      >
        <span>{label}</span>
        {children}
      </motion.button>
    );
  }

  return (
    <div data-inline-editable="true" className="relative inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          selectElement(isSelected ? null : id);
        }}
        className={`${className} ${
          isSelected
            ? 'ring-2 ring-[#B56E6E] ring-offset-2 ring-offset-[#FBF8F1]'
            : 'outline-1 outline-dashed outline-[#B56E6E]/45 outline-offset-3 hover:outline-[#B56E6E]'
        }`}
      >
        <span>{label || 'Button'}</span>
        {children}
      </button>

      <AnimatePresence>
        {isSelected && (
          <motion.div
            data-inline-toolbar="true"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-50 w-64 rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-xl p-3 space-y-2.5 text-left"
          >
            <label className="block">
              <span className="text-[11px] font-medium text-[#7B7167]">{fieldLabel}</span>
              <input
                ref={inputRef}
                type="text"
                maxLength={maxLength}
                value={label}
                onChange={(e) => onLabelChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    clearSelection();
                  }
                }}
                className="mt-1 w-full rounded-lg bg-[#FBF8F1] border border-[#2E2925]/15 px-2.5 py-1.5 text-sm text-[#2E2925]"
              />
            </label>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  clearSelection();
                  onAction();
                }}
                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-full text-xs font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#EFE9DD] transition-colors whitespace-nowrap"
              >
                <Play className="w-3 h-3" aria-hidden="true" />
                <span>Test click</span>
              </button>

              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap"
              >
                <Check className="w-3 h-3" aria-hidden="true" />
                <span>Done</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface TapeTonePickerProps {
  value: TapeTone;
  onChange: (tone: TapeTone) => void;
  label?: string;
}

export const TapeTonePicker: React.FC<TapeTonePickerProps> = ({
  value,
  onChange,
  label = 'Color',
}) => {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-medium text-[#7B7167]">{label}</span>
      <div className="flex items-center gap-1.5">
        {TONE_SWATCHES.map((item) => {
          const active = value === item.tone;
          return (
            <button
              key={item.tone}
              type="button"
              onClick={() => onChange(item.tone)}
              aria-label={item.label}
              aria-pressed={active}
              title={item.label}
              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-transform hover:scale-110 ${
                active ? 'border-[#2E2925] ring-1 ring-[#2E2925]/30 scale-105' : 'border-[#2E2925]/15'
              }`}
              style={{ backgroundColor: item.swatch }}
            >
              {active && <Check className="w-3 h-3 text-[#2E2925]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
