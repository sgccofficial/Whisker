import React, { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ReasonSlip } from '../data/surprises';
import {
  ReasonsProgress,
  SavedReasonsConfig,
  createFreshReasonsInstance,
  loadReasonsConfig,
  loadReasonsProgress,
  saveReasonsConfig,
  saveReasonsProgress,
} from '../data/surpriseStorage';
import { getWhiskerPalette, TapeTone } from '../data/palettes';
import { moveItem } from '../data/instanceStorage';
import { EditorMode, InlineEditorProvider } from './InlineEditorContext';
import { EditableText, TapeTonePicker } from './InlineEditable';
import { useBackHandler } from '../utils/backNavigation';
import { useExperienceHistory } from '../hooks/useExperienceHistory';
import { ExperienceChrome, PRIVACY_MESSAGE, SimplePopover } from './ExperienceChrome';
import { MochiCharacter } from './Characters';
import { WhiskerPageEnding } from './WhiskerPageEnding';
import { WalletReorderSheet } from './WalletReorderSheet';

interface ReasonsExperienceProps {
  storageId: string;
  isFreshCopy?: boolean;
  readOnlyRecipient?: boolean;
  initialConfigOverride?: SavedReasonsConfig;
  onPersistConfig?: (next: SavedReasonsConfig) => void;
  shareButton?: React.ReactNode;
  onCreateOwnCopy: (newInstanceId: string) => void;
  onBackToCatalogue: () => void;
}

export const ReasonsExperience: React.FC<ReasonsExperienceProps> = ({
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
  const [initialConfig] = useState<SavedReasonsConfig>(
    () => initialConfigOverride ?? loadReasonsConfig(storageId)
  );
  const [progress, setProgress] = useState<ReasonsProgress>(() =>
    readOnlyRecipient ? { revealedCount: 0 } : loadReasonsProgress(storageId)
  );
  const [openPaletteId, setOpenPaletteId] = useState<string | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  const persistConfig = useCallback(
    (next: SavedReasonsConfig) => {
      if (readOnlyRecipient) return;
      saveReasonsConfig(storageId, next);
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
  } = useExperienceHistory<SavedReasonsConfig>(`reasons:${storageId}`, initialConfig, {
    enabled: !readOnlyRecipient,
    onPersist: persistConfig,
  });

  const revealedCount = Math.min(progress.revealedCount, config.slips.length);
  const latestSlip = revealedCount > 0 ? config.slips[revealedCount - 1] : null;
  const remainingCount = Math.max(0, config.slips.length - revealedCount);
  const allRevealed = config.slips.length > 0 && remainingCount === 0;

  const updateProg = (next: ReasonsProgress) => {
    setProgress(next);
    saveReasonsProgress(storageId, next);
  };

  const handlePullNext = () => {
    if (revealedCount < config.slips.length) {
      updateProg({ revealedCount: revealedCount + 1 });
    }
  };

  const patchSlip = (id: string, patch: Partial<ReasonSlip>, groupKey?: string) => {
    updateConfig(
      (prev) => ({
        ...prev,
        slips: prev.slips.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }),
      { groupKey }
    );
  };

  const handleAddSlip = () => {
    const num = String(config.slips.length + 1).padStart(2, '0');
    const newSlip: ReasonSlip = {
      id: `rs-${Date.now().toString(36)}`,
      label: `Reason ${num}`,
      text: 'One more reason you mean so much to me.',
      tone: 'peach',
    };
    updateConfig((prev) => ({ ...prev, slips: [...prev.slips, newSlip] }));
  };

  const handleRemoveSlip = (id: string) => {
    if (config.slips.length <= 1) return;
    updateConfig((prev) => ({
      ...prev,
      slips: prev.slips.filter((s) => s.id !== id),
    }));
  };

  const handleMoveSlip = (idx: number, delta: -1 | 1) => {
    const to = idx + delta;
    if (to < 0 || to >= config.slips.length) return;
    updateConfig((prev) => ({
      ...prev,
      slips: moveItem(prev.slips, idx, to),
    }));
  };

  const handleMakeCopy = () => {
    const newId = createFreshReasonsInstance();
    onCreateOwnCopy(newId);
  };

  const handleTopBack = (): boolean => {
    if (reorderOpen) {
      setReorderOpen(false);
      return true;
    }
    if (mode === 'preview' && progress.revealedCount > 0) {
      updateProg({ revealedCount: Math.max(0, progress.revealedCount - 1) });
      return true;
    }
    onBackToCatalogue();
    return true;
  };

  useBackHandler(handleTopBack, true);

  return (
    <InlineEditorProvider mode={mode} onSelectionChange={commitGroup}>
      <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
        <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

        <ExperienceChrome
          mode={mode}
          onModeChange={(next) => {
            commitGroup();
            setOpenPaletteId(null);
            setMode(next);
          }}
          onBack={handleTopBack}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          readOnly={readOnlyRecipient}
          rightSlot={shareButton}
        />

        <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-5 sm:px-8 py-8 sm:py-12 flex flex-col items-center">
          <div className="text-center max-w-lg w-full mb-8 space-y-1">
            <EditableText
              id="rs-eyebrow"
              as="p"
              label="Label"
              placeholder="Add a short label"
              maxLength={60}
              value={config.eyebrow}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, eyebrow: next }), {
                  groupKey: 'rs-eyebrow',
                })
              }
              className="text-xl text-[#8C8278] text-center"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            />
            <EditableText
              id="rs-title"
              as="h1"
              label="Experience title"
              maxLength={120}
              value={config.title}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, title: next }), {
                  groupKey: 'rs-title',
                })
              }
              className="text-3xl sm:text-4xl font-medium tracking-tight text-center"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            />
            <EditableText
              id="rs-subtitle"
              as="p"
              multiline
              label="Introduction"
              placeholder="Add a short introduction"
              maxLength={220}
              value={config.subtitle}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, subtitle: next }), {
                  groupKey: 'rs-sub',
                })
              }
              className="mt-1.5 text-sm sm:text-base text-[#645B53] leading-relaxed text-center"
            />
          </div>

          {mode === 'edit' ? (
            /* EDIT MODE: tactile list of editable paper slips */
            <section className="w-full space-y-4">
              {config.slips.map((slip, idx) => {
                const pal = getWhiskerPalette(slip.tone);
                return (
                  <article
                    key={slip.id}
                    className="relative rounded-2xl border p-5 polaroid-shadow"
                    style={{ backgroundColor: pal.cardBg, borderColor: pal.border }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <input
                        type="text"
                        value={slip.label}
                        onChange={(e) =>
                          patchSlip(slip.id, { label: e.target.value }, `rs-lbl-${slip.id}`)
                        }
                        aria-label={`Label for slip ${idx + 1}`}
                        className="bg-transparent text-[11px] uppercase tracking-[0.12em] font-semibold focus:outline-none w-36"
                        style={{ color: pal.accent }}
                      />
                      <div className="flex items-center gap-2 relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPaletteId((cur) => (cur === slip.id ? null : slip.id))
                          }
                          aria-label={`Choose palette for ${slip.label}`}
                          className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-[11px] text-[#5C534B]"
                        >
                          <Palette className="w-3 h-3" aria-hidden="true" />
                          <span>{pal.label}</span>
                        </button>
                        {openPaletteId === slip.id && (
                          <SimplePopover
                            onClose={() => setOpenPaletteId(null)}
                            className="right-0 top-9 w-[280px] max-w-[calc(100vw-32px)]"
                          >
                            <TapeTonePicker
                              value={slip.tone}
                              onChange={(tone: TapeTone) => patchSlip(slip.id, { tone })}
                            />
                          </SimplePopover>
                        )}
                      </div>
                    </div>

                    <textarea
                      value={slip.text}
                      onChange={(e) =>
                        patchSlip(slip.id, { text: e.target.value }, `rs-txt-${slip.id}`)
                      }
                      rows={2}
                      aria-label={`Text for slip ${idx + 1}`}
                      className="w-full bg-transparent text-base leading-relaxed focus:outline-none resize-y"
                      style={{ fontFamily: 'var(--font-serif-story)', color: pal.text }}
                    />

                    <div className="mt-3 pt-2.5 border-t flex items-center justify-end text-xs text-[#645B53]" style={{ borderColor: pal.border }}>
                      {config.slips.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSlip(slip.id)}
                          className="inline-flex items-center gap-1 text-[#9E5B5B] hover:text-[#7D3E3E]"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}

              <div className="pt-2 flex flex-col items-center gap-5">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleAddSlip}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34]"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add paper slip</span>
                  </button>
                  {config.slips.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setReorderOpen(true)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] hover:bg-[#F4EFE4]"
                    >
                      <ArrowUpDown className="w-4 h-4" aria-hidden="true" />
                      <span>Reorder</span>
                    </button>
                  )}
                </div>

                <div className="w-full max-w-md pt-4 text-center space-y-1.5">
                  <EditableText
                    id="rs-completion-heading"
                    as="h2"
                    label="Closing heading"
                    maxLength={120}
                    value={config.completionHeading}
                    onChange={(next) =>
                      updateConfig(
                        (prev) => ({ ...prev, completionHeading: next }),
                        { groupKey: 'rs-comp-head' }
                      )
                    }
                    className="text-2xl font-medium text-center"
                    style={{ fontFamily: 'var(--font-serif-story)' }}
                  />
                  <EditableText
                    id="rs-completion-message"
                    as="p"
                    multiline
                    label="Closing message"
                    maxLength={280}
                    value={config.completionMessage}
                    onChange={(next) =>
                      updateConfig(
                        (prev) => ({ ...prev, completionMessage: next }),
                        { groupKey: 'rs-comp-msg' }
                      )
                    }
                    className="text-sm text-[#645B53] text-center leading-relaxed"
                  />
                </div>
              </div>
              <WalletReorderSheet
                open={reorderOpen}
                title="Reorder"
                items={config.slips.map((s) => ({
                  id: s.id,
                  kicker: s.label,
                  title: s.text,
                  tone: s.tone,
                }))}
                onCancel={() => setReorderOpen(false)}
                onDone={(orderedIds) => {
                  updateConfig((prev) => {
                    const map = new Map(prev.slips.map((s) => [s.id, s]));
                    const next = orderedIds
                      .map((id) => map.get(id))
                      .filter((s): s is ReasonSlip => Boolean(s));
                    return next.length === prev.slips.length ? { ...prev, slips: next } : prev;
                  });
                  setReorderOpen(false);
                }}
              />
            </section>
          ) : (
            /* PREVIEW MODE: interactive jar + one unfolded slip at a time */
            <section className="w-full flex flex-col items-center">
              {/* Jar button */}
              {!allRevealed && (
                <button
                  type="button"
                  onClick={handlePullNext}
                  aria-label="Draw the next paper slip"
                  className="group flex flex-col items-center cursor-pointer transition-transform active:scale-95"
                >
                  <svg
                    viewBox="0 0 140 124"
                    fill="none"
                    className="w-36 h-32 transition-transform duration-200 group-hover:-translate-y-1"
                    aria-hidden="true"
                  >
                    <rect
                      x="30"
                      y="32"
                      width="80"
                      height="78"
                      rx="18"
                      fill="#FFFDF8"
                      fillOpacity="0.95"
                      stroke="#3A322C"
                      strokeWidth="2"
                    />
                    <rect
                      x="40"
                      y="14"
                      width="60"
                      height="18"
                      rx="6"
                      fill="#EED6D2"
                      stroke="#3A322C"
                      strokeWidth="2"
                    />
                    <rect
                      x="46"
                      y="68"
                      width="32"
                      height="15"
                      rx="3"
                      transform="rotate(-11 46 68)"
                      fill="#F3D6D6"
                      stroke="#3A322C"
                      strokeWidth="1.2"
                    />
                    <rect
                      x="64"
                      y="54"
                      width="30"
                      height="15"
                      rx="3"
                      transform="rotate(14 64 54)"
                      fill="#E4DCF2"
                      stroke="#3A322C"
                      strokeWidth="1.2"
                    />
                    <rect
                      x="54"
                      y="82"
                      width="34"
                      height="15"
                      rx="3"
                      transform="rotate(4 54 82)"
                      fill="#F5E5CC"
                      stroke="#3A322C"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <span className="mt-2 inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium group-hover:bg-[#413A34] transition-colors">
                    {revealedCount === 0 ? 'Unfold first reason' : 'Unfold another slip'}
                  </span>
                  <span className="mt-2 text-xs text-[#8C8278] tabular-nums">
                    {remainingCount} {remainingCount === 1 ? 'slip' : 'slips'} left inside
                  </span>
                </button>
              )}

              {/* Latest unfolded slip */}
              <AnimatePresence mode="wait">
                {latestSlip && (
                  <motion.article
                    key={latestSlip.id}
                    initial={{ opacity: 0, y: 18, rotate: -2 }}
                    animate={{ opacity: 1, y: 0, rotate: -0.6 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="relative mt-8 w-full max-w-md rounded-2xl border polaroid-shadow p-7 sm:p-8 text-center"
                    style={{
                      backgroundColor: getWhiskerPalette(latestSlip.tone).cardBg,
                      borderColor: getWhiskerPalette(latestSlip.tone).border,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-[2px] rotate-1"
                      style={{ backgroundColor: getWhiskerPalette(latestSlip.tone).tapeRgba }}
                    />
                    <p
                      className="text-[11px] uppercase tracking-[0.14em] font-semibold"
                      style={{ color: getWhiskerPalette(latestSlip.tone).accent }}
                    >
                      {latestSlip.label}
                    </p>
                    <p
                      className="mt-3 text-xl sm:text-2xl leading-relaxed"
                      style={{
                        fontFamily: 'var(--font-serif-story)',
                        color: getWhiskerPalette(latestSlip.tone).text,
                      }}
                    >
                      {latestSlip.text}
                    </p>
                  </motion.article>
                )}
              </AnimatePresence>

              {/* Previously unfolded slips stack */}
              {revealedCount > 1 && (
                <div className="mt-9 w-full max-w-md space-y-2.5">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#8C8278] text-center mb-3">
                    Unfolded so far ({revealedCount} / {config.slips.length})
                  </p>
                  {config.slips
                    .slice(0, revealedCount - 1)
                    .reverse()
                    .map((s) => {
                      const p = getWhiskerPalette(s.tone);
                      return (
                        <div
                          key={s.id}
                          className="rounded-xl border px-4 py-3 text-sm"
                          style={{ backgroundColor: p.cardBg, borderColor: p.border }}
                        >
                          <span
                            className="text-[10px] uppercase tracking-[0.12em] font-semibold"
                            style={{ color: p.accent }}
                          >
                            {s.label}
                          </span>
                          <p className="mt-0.5 text-[#2E2925]">{s.text}</p>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Completion */}
              {allRevealed && (
                <div className="mt-10 text-center flex flex-col items-center max-w-md">
                  <MochiCharacter mood="celebrating" size={104} className="mb-2" />
                  <h2
                    className="text-2xl sm:text-3xl font-medium text-[#2E2925]"
                    style={{ fontFamily: 'var(--font-serif-story)' }}
                  >
                    {config.completionHeading}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[#645B53] leading-relaxed">
                    {config.completionMessage}
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5 w-full max-w-xs">
                    <button
                      type="button"
                      onClick={handleMakeCopy}
                      className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34]"
                    >
                      Make One for Yourself
                    </button>
                    <button
                      type="button"
                      onClick={() => updateProg({ revealedCount: 0 })}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] text-xs font-medium text-[#7B7167] hover:text-[#2E2925]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Refill the jar</span>
                    </button>
                  </div>
                  <p className="mt-4 text-[11px] text-[#8C8278]">{PRIVACY_MESSAGE}</p>
                </div>
              )}
            </section>
          )}
        </main>

        <WhiskerPageEnding className="max-w-3xl mx-auto px-5 sm:px-8 mt-4" />
      </div>
    </InlineEditorProvider>
  );
};
