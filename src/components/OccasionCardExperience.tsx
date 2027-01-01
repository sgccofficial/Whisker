import React, { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { CardItem, OccasionCardData, OccasionCardId } from '../data/occasionCards';
import {
  OccasionCardProgress,
  createFreshOccasionCardInstance,
  loadOccasionCardConfig,
  loadOccasionCardProgress,
  saveOccasionCardConfig,
  saveOccasionCardProgress,
} from '../data/occasionCardStorage';
import { getWhiskerPalette, TapeTone } from '../data/palettes';
import { EditorMode, InlineEditorProvider } from './InlineEditorContext';
import { EditableText, TapeTonePicker } from './InlineEditable';
import { useBackHandler } from '../utils/backNavigation';
import { WhiskerDatePicker } from './WhiskerDatePicker';
import { useExperienceHistory } from '../hooks/useExperienceHistory';
import { ExperienceChrome, PRIVACY_MESSAGE, SimplePopover } from './ExperienceChrome';
import { MochiCharacter } from './Characters';
import { WhiskerPageEnding } from './WhiskerPageEnding';

interface OccasionCardExperienceProps {
  cardId: OccasionCardId;
  storageId: string;
  isFreshCopy?: boolean;
  readOnlyRecipient?: boolean;
  initialConfigOverride?: OccasionCardData;
  onPersistConfig?: (next: OccasionCardData) => void;
  shareButton?: React.ReactNode;
  onCreateOwnCopy: (newInstanceId: string, cardId: OccasionCardId) => void;
  onBackToCatalogue: () => void;
}

function daysSince(isoDate: string): number | null {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  const diff = Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export const OccasionCardExperience: React.FC<OccasionCardExperienceProps> = ({
  cardId,
  storageId,
  isFreshCopy = false,
  readOnlyRecipient = false,
  initialConfigOverride,
  onPersistConfig,
  shareButton,
  onCreateOwnCopy,
  onBackToCatalogue,
}) => {
  const [mode, setMode] = useState<EditorMode>(
    readOnlyRecipient ? 'preview' : isFreshCopy ? 'edit' : 'preview'
  );
  const [initialConfig] = useState<OccasionCardData>(
    () => initialConfigOverride ?? loadOccasionCardConfig(cardId, storageId)
  );
  const [progress, setProgress] = useState<OccasionCardProgress>(() =>
    readOnlyRecipient
      ? { candleBlown: false, revealedIds: [], checkedIds: [], pocketOpened: false }
      : loadOccasionCardProgress(storageId)
  );
  const [paletteOpen, setPaletteOpen] = useState(false);

  const persistConfig = useCallback(
    (next: OccasionCardData) => {
      if (readOnlyRecipient) return;
      saveOccasionCardConfig(storageId, next);
      onPersistConfig?.(next);
    },
    [readOnlyRecipient, storageId, onPersistConfig]
  );

  const {
    state: config,
    canUndo,
    canRedo,
    updateState: updateConfig,
    undo,
    redo,
    commitGroup,
  } = useExperienceHistory<OccasionCardData>(`ocard:${storageId}`, initialConfig, {
    enabled: !readOnlyRecipient,
    onPersist: persistConfig,
  });

  const palette = getWhiskerPalette(config.tone);

  const updateProg = (patch: Partial<OccasionCardProgress>) => {
    setProgress((prev) => {
      const next = { ...prev, ...patch };
      saveOccasionCardProgress(storageId, next);
      return next;
    });
  };

  const toggleInList = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const patchItem = (id: string, patch: Partial<CardItem>, groupKey?: string) => {
    updateConfig(
      (prev) => ({
        ...prev,
        items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      }),
      { groupKey }
    );
  };

  const handleAddItem = () => {
    const newItem: CardItem = {
      id: `ci-${Date.now().toString(36)}`,
      label: cardId === 'long-distance-friendship-card' ? 'New reunion plan' : 'New note',
      detail:
        cardId === 'long-distance-friendship-card'
          ? ''
          : 'Write a short line to reveal.',
    };
    updateConfig((prev) => ({ ...prev, items: [...prev.items, newItem] }));
  };

  const handleRemoveItem = (id: string) => {
    if (config.items.length <= 1) return;
    updateConfig((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  const handleMakeCopy = () => {
    const newId = createFreshOccasionCardInstance(cardId);
    onCreateOwnCopy(newId, cardId);
  };

  const dayCount = cardId === 'anniversary-card' ? daysSince(config.highlightValue) : null;

  useBackHandler(() => {
    onBackToCatalogue();
    return true;
  }, true);

  return (
    <InlineEditorProvider mode={mode} onSelectionChange={commitGroup}>
      <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
        <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

        <ExperienceChrome
          mode={mode}
          onModeChange={(next) => {
            commitGroup();
            setPaletteOpen(false);
            setMode(next);
          }}
          onBack={onBackToCatalogue}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          readOnly={readOnlyRecipient}
          rightSlot={shareButton}
        />

        <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
          {/* Edit Mode Palette Bar */}
          {mode === 'edit' && (
            <div className="mb-5 flex justify-end relative">
              <button
                type="button"
                onClick={() => setPaletteOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-xs font-medium text-[#5C534B]"
              >
                <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Palette: {palette.label}</span>
              </button>
              {paletteOpen && (
                <SimplePopover
                  onClose={() => setPaletteOpen(false)}
                  className="right-0 top-11 w-[280px] max-w-[calc(100vw-32px)]"
                >
                  <TapeTonePicker
                    value={config.tone}
                    onChange={(tone: TapeTone) =>
                      updateConfig((prev) => ({ ...prev, tone }))
                    }
                  />
                </SimplePopover>
              )}
            </div>
          )}

          {/* MAIN CARD SURFACE */}
          <article
            className="relative rounded-2xl border polaroid-shadow p-6 sm:p-10"
            style={{
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            }}
          >
            <span
              aria-hidden="true"
              className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-20 h-4 rounded-[2px] -rotate-1"
              style={{ backgroundColor: palette.tapeRgba }}
            />

            {/* Header — directly editable via EditableText in Edit mode */}
            <header className="text-center space-y-1">
              <EditableText
                id="oc-eyebrow"
                as="p"
                label="Label"
                placeholder="Add a short label"
                maxLength={60}
                value={config.eyebrow}
                onChange={(next) =>
                  updateConfig((p) => ({ ...p, eyebrow: next }), {
                    groupKey: 'oc-eyebrow',
                  })
                }
                className="text-2xl text-center"
                style={{
                  fontFamily: 'var(--font-handwritten)',
                  color: palette.accent,
                }}
              />
              <EditableText
                id="oc-headline"
                as="h1"
                label="Card heading"
                maxLength={120}
                value={config.headline}
                onChange={(next) =>
                  updateConfig((p) => ({ ...p, headline: next }), {
                    groupKey: 'oc-head',
                  })
                }
                className="text-3xl sm:text-4xl font-medium tracking-tight leading-tight text-center"
                style={{ fontFamily: 'var(--font-serif-story)', color: palette.text }}
              />
              <div className="max-w-md mx-auto pt-1">
                <EditableText
                  id="oc-subline"
                  as="p"
                  multiline
                  label="Introduction"
                  placeholder="Add a short note"
                  maxLength={220}
                  value={config.subline}
                  onChange={(next) =>
                    updateConfig((p) => ({ ...p, subline: next }), {
                      groupKey: 'oc-sub',
                    })
                  }
                  className="text-sm sm:text-base text-[#645B53] leading-relaxed text-center"
                />
              </div>
            </header>

            {/* === DISTINCT INTERACTIVE RITUAL PER CARD TYPE === */}
            <section className="mt-8">
              {/* 1. BIRTHDAY: Tap-to-blow-out candle */}
              {cardId === 'birthday-card' && (
                <div className="flex flex-col items-center text-center">
                  <button
                    type="button"
                    onClick={() => updateProg({ candleBlown: !progress.candleBlown })}
                    aria-label={
                      progress.candleBlown
                        ? 'Relight birthday candle'
                        : 'Blow out the birthday candle'
                    }
                    className="group cursor-pointer focus-visible:outline-2 rounded-2xl p-2"
                  >
                    <svg viewBox="0 0 120 120" fill="none" className="w-28 h-28" aria-hidden="true">
                      <rect
                        x="22"
                        y="70"
                        width="76"
                        height="36"
                        rx="8"
                        fill="#FFFDF8"
                        stroke="#3A322C"
                        strokeWidth="2"
                      />
                      <path
                        d="M22 86 C36 93, 46 80, 60 86 C74 93, 84 80, 98 86"
                        stroke={palette.accent}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <rect
                        x="54"
                        y="42"
                        width="12"
                        height="28"
                        rx="3"
                        fill={palette.insetBg}
                        stroke="#3A322C"
                        strokeWidth="1.8"
                      />
                      {!progress.candleBlown ? (
                        <motion.path
                          d="M60 18 C69 29, 68 38, 60 41 C52 38, 51 29, 60 18 Z"
                          fill="#F3C16E"
                          stroke="#3A322C"
                          strokeWidth="1.4"
                          animate={{ scale: [1, 1.08, 0.96, 1], rotate: [-2, 2, -1, 0] }}
                          transition={{ repeat: Infinity, duration: 1.8 }}
                          style={{ originX: '60px', originY: '40px' }}
                        />
                      ) : (
                        <motion.path
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 0.7, y: -6 }}
                          d="M60 36 C56 28, 64 24, 59 16"
                          stroke="#8C8278"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      )}
                    </svg>
                  </button>
                  <p className="text-xs font-medium text-[#7B7167]">
                    {progress.candleBlown
                      ? 'Wish made! Tap again to relight.'
                      : 'Tap the candle to blow it out'}
                  </p>
                  <AnimatePresence>
                    {(progress.candleBlown || mode === 'edit') && (
                      <motion.p
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="mt-4 text-xl sm:text-2xl max-w-md"
                        style={{
                          fontFamily: 'var(--font-handwritten)',
                          color: palette.accent,
                        }}
                      >
                        {mode === 'edit' ? (
                          <input
                            type="text"
                            value={config.extraLine}
                            onChange={(e) =>
                              updateConfig((p) => ({ ...p, extraLine: e.target.value }), {
                                groupKey: 'oc-extra',
                              })
                            }
                            aria-label="Birthday wish reveal"
                            className="w-full text-center bg-transparent border-b border-dashed border-[#2E2925]/20 focus:outline-none"
                          />
                        ) : (
                          `“${config.extraLine}”`
                        )}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* 3. ANNIVERSARY: Live "days since" counter */}
              {cardId === 'anniversary-card' && (
                <div
                  className="rounded-2xl border p-5 text-center"
                  style={{ backgroundColor: '#FFFDF8', borderColor: palette.border }}
                >
                  {mode === 'edit' ? (
                    <div className="flex flex-col items-center gap-2">
                      <label className="text-[11px] uppercase tracking-[0.12em] text-[#7B7167]">
                        Start date
                      </label>
                      <div className="w-full max-w-[240px]">
                        <WhiskerDatePicker
                          value={config.highlightValue}
                          onChange={(next) =>
                            updateConfig((p) => ({ ...p, highlightValue: next }))
                          }
                          ariaLabel="Start date"
                          placeholder="Select start date"
                          allowClear={false}
                        />
                      </div>
                      <input
                        type="text"
                        value={config.highlightLabel}
                        onChange={(e) =>
                          updateConfig((p) => ({ ...p, highlightLabel: e.target.value }), {
                            groupKey: 'oc-hlbl',
                          })
                        }
                        className="bg-transparent text-center text-xs text-[#645B53] border-b border-dashed border-[#2E2925]/15 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <>
                      <p
                        className="text-4xl sm:text-5xl font-medium tabular-nums"
                        style={{
                          fontFamily: 'var(--font-serif-story)',
                          color: palette.accent,
                        }}
                      >
                        {dayCount !== null ? dayCount.toLocaleString() : config.highlightValue}
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[#7B7167]">
                        {dayCount !== null ? `days · ${config.highlightLabel}` : config.highlightLabel}
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* 5. LONG DISTANCE: Two-city postcard header */}
              {cardId === 'long-distance-friendship-card' && (
                <div
                  className="rounded-2xl border p-5 flex items-center justify-between gap-3"
                  style={{ backgroundColor: '#FFFDF8', borderColor: palette.border }}
                >
                  {mode === 'edit' ? (
                    <>
                      <input
                        type="text"
                        value={config.highlightValue}
                        onChange={(e) =>
                          updateConfig((p) => ({ ...p, highlightValue: e.target.value }), {
                            groupKey: 'oc-city-a',
                          })
                        }
                        aria-label="First city"
                        className="w-1/3 bg-transparent text-center text-sm font-medium border-b border-dashed border-[#2E2925]/20 focus:outline-none"
                      />
                      <span className="text-xs text-[#8C8278] tracking-widest">· · · ✈ · · ·</span>
                      <input
                        type="text"
                        value={config.highlightLabel}
                        onChange={(e) =>
                          updateConfig((p) => ({ ...p, highlightLabel: e.target.value }), {
                            groupKey: 'oc-city-b',
                          })
                        }
                        aria-label="Second city"
                        className="w-1/3 bg-transparent text-center text-sm font-medium border-b border-dashed border-[#2E2925]/20 focus:outline-none"
                      />
                    </>
                  ) : (
                    <>
                      <span className="text-sm sm:text-base font-medium text-[#2E2925]">
                        {config.highlightValue}
                      </span>
                      <span
                        className="flex-1 text-center text-xs tracking-widest"
                        style={{ color: palette.accent }}
                      >
                        - - - - ✈ - - - -
                      </span>
                      <span className="text-sm sm:text-base font-medium text-[#2E2925]">
                        {config.highlightLabel}
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* 6. PERSONALISED: Custom nickname dedication badge */}
              {cardId === 'personalised-friendship-card' && (
                <div className="text-center rounded-2xl border p-5" style={{ backgroundColor: '#FFFDF8', borderColor: palette.border }}>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#8C8278]">
                    Dedicated to
                  </p>
                  {mode === 'edit' ? (
                    <input
                      type="text"
                      value={config.highlightValue}
                      onChange={(e) =>
                        updateConfig((p) => ({ ...p, highlightValue: e.target.value }), {
                          groupKey: 'oc-nick',
                        })
                      }
                      aria-label="Nickname"
                      className="mt-1 w-full text-center bg-transparent text-3xl border-b border-dashed border-[#2E2925]/20 focus:outline-none"
                      style={{ fontFamily: 'var(--font-handwritten)', color: palette.accent }}
                    />
                  ) : (
                    <p
                      className="mt-1 text-3xl sm:text-4xl"
                      style={{ fontFamily: 'var(--font-handwritten)', color: palette.accent }}
                    >
                      {config.highlightValue}
                    </p>
                  )}
                  {mode === 'edit' ? (
                    <input
                      type="text"
                      value={config.highlightLabel}
                      onChange={(e) =>
                        updateConfig((p) => ({ ...p, highlightLabel: e.target.value }), {
                          groupKey: 'oc-nick-lbl',
                        })
                      }
                      aria-label="Dedication subtitle"
                      className="mt-1 w-full text-center bg-transparent text-xs text-[#7B7167] border-b border-dashed border-[#2E2925]/15 focus:outline-none"
                    />
                  ) : (
                    <p className="mt-1 text-xs text-[#7B7167]">{config.highlightLabel}</p>
                  )}
                </div>
              )}

              {/* Interactive Items List (adapted per card type) */}
              <div className="mt-6 space-y-2.5">
                {config.items.map((item) => {
                  const isRevealed = progress.revealedIds.includes(item.id) || mode === 'edit';
                  const isChecked = progress.checkedIds.includes(item.id);
                  const isSelectedMood = progress.selectedMoodId === item.id;

                  if (cardId === 'long-distance-friendship-card' && mode === 'preview') {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          updateProg({
                            checkedIds: toggleInList(progress.checkedIds, item.id),
                          })
                        }
                        className="w-full text-left rounded-xl border px-4 py-3 flex items-center gap-3 transition-colors"
                        style={{
                          backgroundColor: isChecked ? palette.insetBg : '#FFFDF8',
                          borderColor: palette.border,
                        }}
                      >
                        <span
                          className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: isChecked ? palette.accent : 'transparent',
                            borderColor: isChecked ? palette.accent : 'rgba(46,41,37,0.25)',
                            color: '#FFFDF8',
                          }}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        <span
                          className={`text-sm font-medium ${isChecked ? 'line-through opacity-65' : ''}`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  }

                  if (cardId === 'just-because-card' && mode === 'preview') {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => updateProg({ selectedMoodId: item.id })}
                        className="w-full text-left rounded-xl border px-4 py-3.5 transition-colors"
                        style={{
                          backgroundColor: isSelectedMood ? palette.insetBg : '#FFFDF8',
                          borderColor: isSelectedMood ? palette.accent : palette.border,
                        }}
                      >
                        <p className="text-sm font-medium text-[#2E2925]">{item.label}</p>
                        {isSelectedMood && item.detail && (
                          <p className="mt-1 text-sm text-[#5C534B]">{item.detail}</p>
                        )}
                      </button>
                    );
                  }

                  if (mode === 'edit') {
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border p-3.5 bg-[#FFFDF8] space-y-1.5"
                        style={{ borderColor: palette.border }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) =>
                              patchItem(item.id, { label: e.target.value }, `oi-l-${item.id}`)
                            }
                            aria-label="Item heading"
                            className="flex-1 bg-transparent text-sm font-semibold focus:outline-none"
                            style={{ color: palette.accent }}
                          />
                          {config.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              aria-label="Remove item"
                              className="p-1 text-[#8C8278] hover:text-[#9E4B4B]"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        {cardId !== 'long-distance-friendship-card' && (
                          <input
                            type="text"
                            value={item.detail}
                            onChange={(e) =>
                              patchItem(item.id, { detail: e.target.value }, `oi-d-${item.id}`)
                            }
                            aria-label="Item detail"
                            className="w-full bg-transparent text-sm text-[#5C534B] focus:outline-none"
                          />
                        )}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        updateProg({
                          revealedIds: toggleInList(progress.revealedIds, item.id),
                        })
                      }
                      className="w-full text-left rounded-xl border px-4 py-3.5 transition-colors"
                      style={{
                        backgroundColor: isRevealed ? palette.insetBg : '#FFFDF8',
                        borderColor: palette.border,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-xs uppercase tracking-[0.12em] font-semibold"
                          style={{ color: palette.accent }}
                        >
                          {item.label}
                        </span>
                        <span className="text-[11px] text-[#8C8278]">
                          {isRevealed ? 'Tuck away' : 'Tap to unfold'}
                        </span>
                      </div>
                      {isRevealed && item.detail && (
                        <p className="mt-1.5 text-sm text-[#2E2925] leading-relaxed">
                          {item.detail}
                        </p>
                      )}
                    </button>
                  );
                })}

                {mode === 'edit' && (
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#645B53] hover:text-[#2E2925] pt-1"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add item</span>
                  </button>
                )}
              </div>

              {/* Pocket Note reveal for Just Because */}
              {cardId === 'just-because-card' && (
                <div className="mt-6 text-center">
                  {mode === 'edit' ? (
                    <EditableText
                      id="oc-pocket-note"
                      as="p"
                      label="Pocket note message"
                      placeholder="Add tucked reminder"
                      maxLength={140}
                      value={config.extraLine}
                      onChange={(next) =>
                        updateConfig((p) => ({ ...p, extraLine: next }), {
                          groupKey: 'oc-pocket',
                        })
                      }
                      className="text-lg text-center"
                      style={{ fontFamily: 'var(--font-handwritten)', color: palette.accent }}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => updateProg({ pocketOpened: !progress.pocketOpened })}
                      className="inline-flex flex-col items-center rounded-xl border border-dashed px-5 py-3.5 text-sm transition-colors"
                      style={{ borderColor: palette.accent, backgroundColor: '#FFFDF8' }}
                    >
                      <span className="text-[11px] uppercase tracking-[0.12em] font-semibold" style={{ color: palette.accent }}>
                        {progress.pocketOpened ? 'Tucked reminder' : 'Open little pocket note'}
                      </span>
                      {progress.pocketOpened && (
                        <span
                          className="mt-1.5 text-xl"
                          style={{ fontFamily: 'var(--font-handwritten)', color: palette.text }}
                        >
                          {config.extraLine}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Letter Body */}
            <div className="my-7 h-px w-full" style={{ backgroundColor: palette.border }} />

            {mode === 'edit' ? (
              <textarea
                value={config.noteBody}
                onChange={(e) =>
                  updateConfig((p) => ({ ...p, noteBody: e.target.value }), {
                    groupKey: 'oc-body',
                  })
                }
                rows={4}
                aria-label="Card message"
                className="w-full bg-transparent text-base leading-relaxed focus:outline-none resize-y"
                style={{ fontFamily: 'var(--font-serif-story)', color: palette.text }}
              />
            ) : (
              <p
                className="text-base sm:text-[17px] leading-[1.8] text-center max-w-lg mx-auto"
                style={{ fontFamily: 'var(--font-serif-story)', color: palette.text }}
              >
                {config.noteBody}
              </p>
            )}

            {/* Sign-off */}
            <div className="mt-8 flex flex-col items-end gap-1">
              <div className="w-full max-w-[220px]">
                <EditableText
                  id="oc-signoff"
                  as="p"
                  label="Closing line"
                  maxLength={80}
                  value={config.signOff}
                  onChange={(next) =>
                    updateConfig((p) => ({ ...p, signOff: next }), {
                      groupKey: 'oc-sign',
                    })
                  }
                  className="text-right text-sm text-[#645B53]"
                />
              </div>
              <div className="w-full max-w-[220px]">
                <EditableText
                  id="oc-sender"
                  as="p"
                  label="Your name"
                  maxLength={80}
                  value={config.senderName}
                  onChange={(next) =>
                    updateConfig((p) => ({ ...p, senderName: next }), {
                      groupKey: 'oc-sender',
                    })
                  }
                  className="text-right text-3xl sm:text-4xl"
                  style={{ fontFamily: 'var(--font-handwritten)', color: palette.accent }}
                />
              </div>
            </div>
          </article>

          {/* Closing Actions in Preview */}
          {mode === 'preview' && (
            <div className="mt-10 flex flex-col items-center text-center">
              <MochiCharacter mood="holding-heart" size={88} className="mb-2" />
              <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
                <button
                  type="button"
                  onClick={handleMakeCopy}
                  className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34]"
                >
                  Make One for Yourself
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateProg({
                      candleBlown: false,
                      revealedIds: [],
                      checkedIds: [],
                      selectedMoodId: undefined,
                      pocketOpened: false,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium text-[#7B7167] hover:text-[#2E2925]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset interactions</span>
                </button>
              </div>
              <p className="mt-3 text-[11px] text-[#8C8278]">
                {PRIVACY_MESSAGE}
              </p>
            </div>
          )}
        </main>

        <WhiskerPageEnding className="max-w-3xl mx-auto px-5 sm:px-8 mt-4" />
      </div>
    </InlineEditorProvider>
  );
};
