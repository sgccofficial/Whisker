import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { AlignLeft, AlignCenter, AlignRight, Check, Play } from 'lucide-react';
import { TapeTone, TextAlignment } from '../data/experienceContent';
import { WHISKER_PALETTES, getWhiskerPalette } from '../data/palettes';
import { useInlineEditor } from './InlineEditorContext';

export const TONE_SWATCHES = WHISKER_PALETTES.map((palette) => ({
  tone: palette.tone,
  label: palette.label,
  depth: palette.depth,
  swatch: palette.swatch,
  cardBg: palette.cardBg,
  tapeRgba: palette.tapeRgba,
  accent: palette.accent,
  sealHex: palette.sealHex,
  sealBorder: palette.sealBorder,
}));

export function getToneMeta(tone: TapeTone = 'rose') {
  return getWhiskerPalette(tone);
}

/**
 * Computes the vertical offset occupied by any visible sticky/fixed top navigation bar
 * or floating editor mode bar so floating editor controls are never clipped behind it.
 */
function measureTopSafeInset(): number {
  let maxBottom = 12;
  const candidates = document.querySelectorAll<HTMLElement>(
    'header, [data-editor-top-bar="true"]'
  );
  candidates.forEach((el) => {
    const style = window.getComputedStyle(el);
    if (style.position === 'sticky' || style.position === 'fixed') {
      const rect = el.getBoundingClientRect();
      if (rect.height > 0 && rect.bottom > 0 && rect.top < 160) {
        maxBottom = Math.max(maxBottom, rect.bottom + 8);
      }
    }
  });
  return maxBottom;
}

interface FloatingEditorPopoverProps {
  anchorRef: React.RefObject<HTMLElement | null>;
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Viewport-aware, portal-rendered floating layer for inline editor toolbars & popovers.
 * - Renders into document.body at z-[70] so it escapes overflow:hidden, overflow-y:auto,
 *   3D transform stacking contexts, and sticky headers.
 * - Adapts dynamically to mobile virtual keyboards via window.visualViewport.
 * - Automatically flips above/below the anchor and clamps within visible viewport bounds.
 */
export const FloatingEditorPopover: React.FC<FloatingEditorPopoverProps> = ({
  anchorRef,
  open,
  children,
  className = '',
}) => {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: 0,
    left: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    if (!open) {
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    const updatePosition = () => {
      const anchor = anchorRef.current;
      const pop = popoverRef.current;
      if (!anchor || !pop) return;

      const anchorRect = anchor.getBoundingClientRect();
      const popRect = pop.getBoundingClientRect();

      const vv = window.visualViewport;
      const vpWidth = vv ? vv.width : window.innerWidth;
      const vpHeight = vv ? vv.height : window.innerHeight;
      const vpOffsetLeft = vv ? vv.offsetLeft : 0;
      const vpOffsetTop = vv ? vv.offsetTop : 0;

      const edgePad = 12;
      const gap = 10;
      const topSafe = Math.max(measureTopSafeInset(), vpOffsetTop + edgePad);
      const bottomSafe = vpOffsetTop + vpHeight - edgePad;

      // Center horizontally over anchor, clamped strictly inside the visible viewport width
      const desiredLeft = anchorRect.left + anchorRect.width / 2 - popRect.width / 2;
      const minLeft = vpOffsetLeft + edgePad;
      const maxLeft = Math.max(minLeft, vpOffsetLeft + vpWidth - popRect.width - edgePad);
      const left = Math.min(Math.max(desiredLeft, minLeft), maxLeft);

      // Prefer above anchor if it clears sticky header; otherwise flip below; otherwise clamp inside viewport
      const aboveTop = anchorRect.top - popRect.height - gap;
      const belowTop = anchorRect.bottom + gap;

      let top: number;
      if (aboveTop >= topSafe && aboveTop + popRect.height <= bottomSafe) {
        top = aboveTop;
      } else if (belowTop + popRect.height <= bottomSafe && belowTop >= topSafe) {
        top = belowTop;
      } else {
        // Clamp cleanly inside the remaining visible area (e.g. when mobile keyboard is open)
        const maxTop = Math.max(topSafe, bottomSafe - popRect.height);
        top = Math.min(Math.max(aboveTop, topSafe), maxTop);
      }

      setCoords({ top, left, ready: true });
    };

    updatePosition();
    const rafId = window.requestAnimationFrame(updatePosition);
    const settleTimer = window.setTimeout(updatePosition, 160);

    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('scroll', updatePosition);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updatePosition) : null;
    if (resizeObserver && popoverRef.current) {
      resizeObserver.observe(popoverRef.current);
    }
    if (resizeObserver && anchorRef.current) {
      resizeObserver.observe(anchorRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      window.visualViewport?.removeEventListener('resize', updatePosition);
      window.visualViewport?.removeEventListener('scroll', updatePosition);
      resizeObserver?.disconnect();
    };
  }, [open, anchorRef]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={popoverRef}
          data-inline-toolbar="true"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: coords.ready ? 1 : 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: coords.top,
            left: coords.left,
            maxWidth: 'calc(100vw - 24px)',
          }}
          className={`z-[70] ${className}`.trim()}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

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
 *   with a viewport-safe floating contextual bar that never clips behind sticky headers.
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
  const wrapperRef = useRef<HTMLDivElement | null>(null);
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

  // Edit Mode — Selected: direct in-place input/textarea + viewport-safe portal toolbar
  if (isSelected) {
    return (
      <div
        ref={wrapperRef}
        data-inline-editable="true"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full"
      >
        <FloatingEditorPopover anchorRef={wrapperRef} open={isSelected}>
          <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl sm:rounded-full bg-[#2E2925] text-[#FFFDF8] px-2.5 py-1.5 shadow-xl border border-white/10">
            <span className="text-[11px] text-[#E6DDD1] px-1.5 whitespace-nowrap">
              {label}
            </span>

            {onAlignmentChange && (
              <>
                <span className="w-px h-3.5 bg-white/15 mx-0.5" aria-hidden="true" />
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onAlignmentChange('left')}
                    aria-label="Align left"
                    aria-pressed={alignment === 'left'}
                    className={`min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center transition-colors ${
                      alignment === 'left'
                        ? 'bg-white/20 text-white'
                        : 'text-[#D6CCC0] hover:text-white'
                    }`}
                  >
                    <AlignLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAlignmentChange('center')}
                    aria-label="Align center"
                    aria-pressed={alignment === 'center'}
                    className={`min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center transition-colors ${
                      alignment === 'center'
                        ? 'bg-white/20 text-white'
                        : 'text-[#D6CCC0] hover:text-white'
                    }`}
                  >
                    <AlignCenter className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAlignmentChange('right')}
                    aria-label="Align right"
                    aria-pressed={alignment === 'right'}
                    className={`min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center transition-colors ${
                      alignment === 'right'
                        ? 'bg-white/20 text-white'
                        : 'text-[#D6CCC0] hover:text-white'
                    }`}
                  >
                    <AlignRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </>
            )}

            <span className="w-px h-3.5 bg-white/15 mx-0.5" aria-hidden="true" />
            <button
              type="button"
              onClick={clearSelection}
              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-full bg-[#FFFDF8] text-[#2E2925] text-xs font-medium hover:bg-[#F4EFE4] transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>Done</span>
            </button>
          </div>
        </FloatingEditorPopover>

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
 * - Edit mode: clicking selects the button and reveals a viewport-safe popover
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
  const anchorRef = useRef<HTMLDivElement | null>(null);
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
    <div ref={anchorRef} data-inline-editable="true" className="relative inline-flex">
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

      <FloatingEditorPopover anchorRef={anchorRef} open={isSelected}>
        <div className="w-64 max-w-[calc(100vw-24px)] rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-xl p-3 space-y-2.5 text-left">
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
        </div>
      </FloatingEditorPopover>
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
  label = 'Palette',
}) => {
  const activePalette = getWhiskerPalette(value);
  const lightPalettes = WHISKER_PALETTES.filter((p) => p.depth === 'light');
  const deepPalettes = WHISKER_PALETTES.filter((p) => p.depth === 'deep');

  const renderPaletteChip = (palette: (typeof WHISKER_PALETTES)[number]) => {
    const active = value === palette.tone;
    return (
      <button
        key={palette.tone}
        type="button"
        onClick={() => onChange(palette.tone)}
        aria-label={palette.label}
        aria-pressed={active}
        title={palette.label}
        className={`relative w-9 h-7 rounded-lg flex items-center justify-center border transition-all hover:scale-105 active:scale-95 overflow-hidden ${
          active ? 'ring-2 ring-[#2E2925] ring-offset-1 scale-[1.04]' : 'hover:border-[#2E2925]/35'
        }`}
        style={{
          backgroundColor: palette.cardBg,
          borderColor: active ? palette.accent : palette.border,
        }}
      >
        {/* Top miniature tape strip */}
        <span
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-1.5 rounded-b-[1px]"
          style={{ backgroundColor: palette.tapeRgba }}
        />
        {/* Coordinated accent indicator */}
        {active ? (
          <Check
            className="w-3 h-3 mt-1"
            style={{ color: palette.accent }}
            aria-hidden="true"
          />
        ) : (
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 mt-1 rounded-full"
            style={{ backgroundColor: palette.swatch }}
          />
        )}
      </button>
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#7B7167]">{label}</span>
        <span
          className="text-[11px] font-medium truncate"
          style={{ color: activePalette.accent }}
        >
          {activePalette.label}
        </span>
      </div>

      <div className="space-y-2">
        <div>
          <span className="block text-[10px] text-[#8C8278] mb-1">Light &amp; airy</span>
          <div className="flex flex-wrap gap-1.5">{lightPalettes.map(renderPaletteChip)}</div>
        </div>
        <div>
          <span className="block text-[10px] text-[#8C8278] mb-1">Deeper tones</span>
          <div className="flex flex-wrap gap-1.5">{deepPalettes.map(renderPaletteChip)}</div>
        </div>
      </div>
    </div>
  );
};
