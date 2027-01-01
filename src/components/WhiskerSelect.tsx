import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';

export interface WhiskerSelectOption {
  value: string;
  label: string;
}

interface WhiskerSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: WhiskerSelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  variant?: 'field' | 'pill';
  className?: string;
  id?: string;
  disabled?: boolean;
}

/**
 * Custom accessible dropdown matching Whisker's warm ivory paper aesthetic.
 * Renders its menu in a viewport-clamped portal so it never clips on mobile
 * or inside overflow containers, and avoids native device select popups.
 */
export const WhiskerSelect: React.FC<WhiskerSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  ariaLabel,
  variant = 'field',
  className = '',
  id,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value)
    )
  );
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);
  const listboxId = id ? `${id}-listbox` : undefined;

  const selectedOption = options.find((o) => o.value === value);

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open]);

  useEffect(() => {
    if (!open) return;
    const idx = options.findIndex((o) => o.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);
  }, [open, options, value]);

  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const vv = window.visualViewport;
      const vpW = vv ? vv.width : window.innerWidth;
      const vpH = vv ? vv.height : window.innerHeight;
      const vpLeft = vv ? vv.offsetLeft : 0;
      const vpTop = vv ? vv.offsetTop : 0;
      const pad = 12;
      const gap = 6;
      const estMenuHeight = Math.min(options.length * 42 + 12, 260);
      const minWidth = variant === 'pill' ? Math.max(rect.width, 196) : rect.width;
      const width = Math.min(minWidth, vpW - pad * 2);

      let left = rect.left;
      if (left + width > vpLeft + vpW - pad) {
        left = vpLeft + vpW - pad - width;
      }
      if (left < vpLeft + pad) {
        left = vpLeft + pad;
      }

      const spaceBelow = vpTop + vpH - rect.bottom - pad;
      const spaceAbove = rect.top - vpTop - pad;
      const openAbove = spaceBelow < estMenuHeight && spaceAbove > spaceBelow;
      const maxHeight = Math.max(120, Math.min(260, openAbove ? spaceAbove - gap : spaceBelow - gap));

      const nextStyle: React.CSSProperties = {
        position: 'fixed',
        left,
        width,
        maxHeight,
        overflowY: 'auto',
      };
      if (openAbove) {
        nextStyle.bottom = vpTop + vpH - rect.top + gap;
      } else {
        nextStyle.top = rect.bottom + gap;
      }
      setMenuStyle(nextStyle);
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.visualViewport?.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      window.visualViewport?.removeEventListener('resize', updatePosition);
    };
  }, [open, options.length, variant]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActiveIndex((prev) =>
        e.key === 'ArrowDown'
          ? (prev + 1) % options.length
          : (prev - 1 + options.length) % options.length
      );
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      setActiveIndex(options.length - 1);
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault();
      const opt = options[activeIndex];
      if (opt) handleSelect(opt.value);
    }
  };

  const triggerClasses =
    variant === 'pill'
      ? 'inline-flex items-center justify-between gap-2 min-h-[40px] px-4 rounded-full bg-[#FFFDF8] border border-[#2E2925]/15 text-xs font-medium text-[#5C534B] hover:border-[#2E2925]/30 hover:text-[#2E2925] focus:outline-none focus:ring-2 focus:ring-[#B56E6E]/35 transition-colors'
      : 'w-full inline-flex items-center justify-between gap-2 min-h-[44px] px-3.5 rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 text-sm text-[#2E2925] hover:border-[#2E2925]/30 focus:outline-none focus:border-[#2E2925]/45 focus:ring-2 focus:ring-[#B56E6E]/25 transition-colors';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`${triggerClasses} ${open ? 'border-[#2E2925]/40' : ''} ${
          disabled ? 'opacity-75 cursor-default hover:border-[#2E2925]/15' : ''
        } ${className}`.trim()}
      >
        <span className={`truncate ${selectedOption ? '' : 'text-[#8C8278]'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#7B7167] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.ul
                ref={menuRef}
                id={listboxId}
                role="listbox"
                aria-label={ariaLabel}
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                style={menuStyle}
                className="z-[90] rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/14 shadow-xl py-1.5 px-1.5 focus:outline-none"
              >
                {options.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={opt.value || '__empty__'}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(opt.value)}
                      className={`flex items-center justify-between gap-2 min-h-[40px] px-3 rounded-xl cursor-pointer transition-colors ${
                        variant === 'pill' ? 'text-xs' : 'text-sm'
                      } ${
                        isSelected
                          ? 'bg-[#F3EAE5] text-[#2E2925] font-medium'
                          : isActive
                            ? 'bg-[#F4EFE4] text-[#2E2925]'
                            : 'text-[#5C534B] hover:bg-[#F4EFE4]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check
                          className="w-3.5 h-3.5 text-[#B56E6E] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
