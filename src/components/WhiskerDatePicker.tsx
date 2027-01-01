import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const MIN_YEAR = 1900;

interface WhiskerDatePickerProps {
  id?: string;
  value: string; // YYYY-MM-DD or ''
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  allowClear?: boolean;
  className?: string;
}

function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return { year: y, month: m - 1, day: d };
}

function toIsoDate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function formatReadableDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return `${parsed.day} ${MONTHS[parsed.month]} ${parsed.year}`;
}

/**
 * Custom Whisker-themed calendar date picker for Date of Birth.
 * Replaces native <input type="date"> with a warm cream popover, rounded
 * surfaces, pastel accents, compact month/year grid selectors, and strict
 * future-date blocking.
 */
export const WhiskerDatePicker: React.FC<WhiskerDatePickerProps> = ({
  id,
  value,
  onChange,
  placeholder = 'Select date',
  ariaLabel = 'Date of birth',
  disabled = false,
  allowClear = true,
  className = '',
}) => {
  const today = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }, []);
  const maxYear = today.getFullYear();

  const parsedValue = useMemo(() => parseIsoDate(value), [value]);

  const [open, setOpen] = useState(false);
  const [pickerView, setPickerView] = useState<'days' | 'months' | 'years'>('days');
  const [viewYear, setViewYear] = useState<number>(() => parsedValue?.year ?? maxYear - 20);
  const [viewMonth, setViewMonth] = useState<number>(() => parsedValue?.month ?? 0);
  const [decadeStart, setDecadeStart] = useState<number>(
    () => Math.floor((parsedValue?.year ?? maxYear - 20) / 12) * 12
  );
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open]);

  useEffect(() => {
    if (!open) return;
    const baseYear = parsedValue?.year ?? maxYear - 20;
    const baseMonth = parsedValue?.month ?? today.getMonth();
    setViewYear(baseYear);
    setViewMonth(baseMonth);
    setDecadeStart(Math.floor(baseYear / 12) * 12);
    setPickerView('days');
  }, [open, parsedValue, maxYear, today]);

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
      const gap = 8;
      const popWidth = Math.min(312, vpW - pad * 2);
      const estHeight = 360;

      let left = rect.left;
      if (left + popWidth > vpLeft + vpW - pad) {
        left = vpLeft + vpW - pad - popWidth;
      }
      if (left < vpLeft + pad) {
        left = vpLeft + pad;
      }

      const spaceBelow = vpTop + vpH - rect.bottom - pad;
      const spaceAbove = rect.top - vpTop - pad;
      const openAbove = spaceBelow < estHeight && spaceAbove > spaceBelow;

      const style: React.CSSProperties = {
        position: 'fixed',
        left,
        width: popWidth,
      };
      if (openAbove) {
        style.bottom = Math.max(pad, vpTop + vpH - rect.top + gap);
      } else {
        style.top = Math.max(pad, rect.bottom + gap);
      }
      setPopoverStyle(style);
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
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const isFutureDate = (y: number, m: number, d: number) => {
    const candidate = new Date(y, m, d);
    candidate.setHours(0, 0, 0, 0);
    return candidate > today;
  };

  const canGoNextMonth =
    viewYear < maxYear || (viewYear === maxYear && viewMonth < today.getMonth());
  const canGoPrevMonth = viewYear > MIN_YEAR || (viewYear === MIN_YEAR && viewMonth > 0);

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handlePickDay = (day: number) => {
    if (isFutureDate(viewYear, viewMonth, day)) return;
    onChange(toIsoDate(viewYear, viewMonth, day));
    setOpen(false);
    triggerRef.current?.focus();
  };

  const displayLabel = parsedValue ? formatReadableDate(value) : '';

  const yearsPage = useMemo(() => {
    const list: number[] = [];
    for (let y = decadeStart; y < decadeStart + 12; y += 1) {
      if (y >= MIN_YEAR && y <= maxYear) list.push(y);
    }
    return list;
  }, [decadeStart, maxYear]);

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        className={`w-full inline-flex items-center justify-between gap-2 min-h-[44px] px-3.5 rounded-xl bg-[#FFFDF8] border border-[#2E2925]/15 text-sm text-[#2E2925] transition-colors focus:outline-none focus:border-[#2E2925]/45 focus:ring-2 focus:ring-[#B56E6E]/25 ${
          disabled
            ? 'opacity-75 cursor-default'
            : 'hover:border-[#2E2925]/30'
        } ${open ? 'border-[#2E2925]/40' : ''} ${className}`.trim()}
      >
        <span className={`truncate ${displayLabel ? 'text-[#2E2925]' : 'text-[#8C8278]'}`}>
          {displayLabel || placeholder}
        </span>
        <Calendar className="w-4 h-4 text-[#7B7167] shrink-0" aria-hidden="true" />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={popoverRef}
                role="dialog"
                aria-modal="false"
                aria-label="Choose date of birth"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={popoverStyle}
                className="z-[95] rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/14 shadow-xl p-4 text-[#2E2925]"
              >
                {/* Header navigation */}
                <div className="flex items-center justify-between gap-1 mb-3">
                  <button
                    type="button"
                    aria-label={pickerView === 'years' ? 'Previous years' : 'Previous month'}
                    disabled={
                      pickerView === 'years'
                        ? decadeStart <= MIN_YEAR
                        : pickerView === 'months'
                          ? viewYear <= MIN_YEAR
                          : !canGoPrevMonth
                    }
                    onClick={() => {
                      if (pickerView === 'years') {
                        setDecadeStart((s) => Math.max(MIN_YEAR, s - 12));
                      } else if (pickerView === 'months') {
                        setViewYear((y) => Math.max(MIN_YEAR, y - 1));
                      } else {
                        handlePrevMonth();
                      }
                    }}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#5C534B] hover:bg-[#F3ECE0] hover:text-[#2E2925] disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPickerView((v) => (v === 'months' ? 'days' : 'months'))
                      }
                      className={`px-2.5 py-1 rounded-full text-sm font-medium transition-colors ${
                        pickerView === 'months'
                          ? 'bg-[#F3EAE5] text-[#2E2925]'
                          : 'hover:bg-[#F4EFE4] text-[#2E2925]'
                      }`}
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      {MONTHS[viewMonth]}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDecadeStart(Math.floor(viewYear / 12) * 12);
                        setPickerView((v) => (v === 'years' ? 'days' : 'years'));
                      }}
                      className={`px-2.5 py-1 rounded-full text-sm font-medium tabular-nums transition-colors ${
                        pickerView === 'years'
                          ? 'bg-[#F3EAE5] text-[#2E2925]'
                          : 'hover:bg-[#F4EFE4] text-[#2E2925]'
                      }`}
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      {viewYear}
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={pickerView === 'years' ? 'Next years' : 'Next month'}
                    disabled={
                      pickerView === 'years'
                        ? decadeStart + 12 > maxYear
                        : pickerView === 'months'
                          ? viewYear >= maxYear
                          : !canGoNextMonth
                    }
                    onClick={() => {
                      if (pickerView === 'years') {
                        setDecadeStart((s) => s + 12);
                      } else if (pickerView === 'months') {
                        setViewYear((y) => Math.min(maxYear, y + 1));
                        if (viewYear + 1 === maxYear && viewMonth > today.getMonth()) {
                          setViewMonth(today.getMonth());
                        }
                      } else {
                        handleNextMonth();
                      }
                    }}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#5C534B] hover:bg-[#F3ECE0] hover:text-[#2E2925] disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Days Grid */}
                {pickerView === 'days' && (
                  <>
                    <div className="grid grid-cols-7 gap-1 mb-1">
                      {WEEKDAYS.map((wd) => (
                        <div
                          key={wd}
                          className="h-7 flex items-center justify-center text-[11px] font-medium text-[#8C8278]"
                        >
                          {wd}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {calendarCells.map((day, idx) => {
                        if (day === null) {
                          return <div key={`empty-${idx}`} className="h-9" />;
                        }
                        const future = isFutureDate(viewYear, viewMonth, day);
                        const isSelected =
                          parsedValue?.year === viewYear &&
                          parsedValue?.month === viewMonth &&
                          parsedValue?.day === day;
                        const isToday =
                          today.getFullYear() === viewYear &&
                          today.getMonth() === viewMonth &&
                          today.getDate() === day;

                        return (
                          <button
                            key={day}
                            type="button"
                            disabled={future}
                            onClick={() => handlePickDay(day)}
                            aria-label={`${day} ${MONTHS[viewMonth]} ${viewYear}`}
                            aria-pressed={isSelected}
                            className={`h-9 w-full rounded-xl text-xs font-medium tabular-nums transition-colors ${
                              isSelected
                                ? 'bg-[#2E2925] text-[#FFFDF8] shadow-xs'
                                : future
                                  ? 'text-[#C8BFB5] cursor-not-allowed'
                                  : isToday
                                    ? 'bg-[#F3EAE5] text-[#2E2925] ring-1 ring-[#B56E6E]/35 hover:bg-[#EBDDD5]'
                                    : 'text-[#3F3832] hover:bg-[#F3ECE0]'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Months Grid */}
                {pickerView === 'months' && (
                  <div className="grid grid-cols-3 gap-2 py-1">
                    {SHORT_MONTHS.map((label, mIdx) => {
                      const futureMonth = viewYear === maxYear && mIdx > today.getMonth();
                      const active = mIdx === viewMonth;
                      return (
                        <button
                          key={label}
                          type="button"
                          disabled={futureMonth}
                          onClick={() => {
                            setViewMonth(mIdx);
                            setPickerView('days');
                          }}
                          className={`min-h-[42px] rounded-xl text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#2E2925] text-[#FFFDF8]'
                              : futureMonth
                                ? 'text-[#C8BFB5] cursor-not-allowed'
                                : 'bg-[#F7F2E8] text-[#3F3832] hover:bg-[#EFE6D8]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Years Grid */}
                {pickerView === 'years' && (
                  <div className="grid grid-cols-3 gap-2 py-1">
                    {yearsPage.map((yr) => {
                      const active = yr === viewYear;
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => {
                            setViewYear(yr);
                            if (yr === maxYear && viewMonth > today.getMonth()) {
                              setViewMonth(today.getMonth());
                            }
                            setPickerView('months');
                          }}
                          className={`min-h-[42px] rounded-xl text-xs font-medium tabular-nums transition-colors ${
                            active
                              ? 'bg-[#2E2925] text-[#FFFDF8]'
                              : 'bg-[#F7F2E8] text-[#3F3832] hover:bg-[#EFE6D8]'
                          }`}
                        >
                          {yr}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Footer actions */}
                <div className="mt-3 pt-2.5 border-t border-[#2E2925]/8 flex items-center justify-between gap-2">
                  {allowClear && value ? (
                    <button
                      type="button"
                      onClick={() => {
                        onChange('');
                        setOpen(false);
                        triggerRef.current?.focus();
                      }}
                      className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-full text-xs text-[#7B7167] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#8C8278]">No future dates</span>
                  )}

                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="min-h-[32px] px-3 rounded-full text-xs font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
