import React, { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Palette, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  LetterProgress,
  SavedLetterConfig,
  createFreshLetterInstance,
  loadLetterConfig,
  loadLetterProgress,
  saveLetterConfig,
  saveLetterProgress,
} from '../data/letterStorage';
import { getWhiskerPalette, TapeTone } from '../data/palettes';
import { EditorMode, InlineEditorProvider } from './InlineEditorContext';
import { TapeTonePicker } from './InlineEditable';
import { useExperienceHistory } from '../hooks/useExperienceHistory';
import { ExperienceChrome, SimplePopover } from './ExperienceChrome';
import { MochiCharacter } from './Characters';
import { WhiskerPageEnding } from './WhiskerPageEnding';

interface LetterForYouExperienceProps {
  storageId: string;
  isFreshCopy?: boolean;
  onCreateOwnCopy: (newInstanceId: string) => void;
  onBackToCatalogue: () => void;
}

export const LetterForYouExperience: React.FC<LetterForYouExperienceProps> = ({
  storageId,
  isFreshCopy = false,
  onCreateOwnCopy,
  onBackToCatalogue,
}) => {
  const [mode, setMode] = useState<EditorMode>(isFreshCopy ? 'edit' : 'preview');
  const [initialConfig] = useState<SavedLetterConfig>(() => loadLetterConfig(storageId));
  const [progress, setProgress] = useState<LetterProgress>(() => loadLetterProgress(storageId));
  const [paletteOpen, setPaletteOpen] = useState(false);

  const persistConfig = useCallback(
    (next: SavedLetterConfig) => saveLetterConfig(storageId, next),
    [storageId]
  );

  const {
    state: config,
    canUndo,
    canRedo,
    updateState: updateConfig,
    undo,
    redo,
    commitGroup,
  } = useExperienceHistory<SavedLetterConfig>(`letter:${storageId}`, initialConfig, {
    enabled: true,
    onPersist: persistConfig,
  });

  const palette = getWhiskerPalette(config.tone);
  const showLetter = mode === 'edit' || progress.opened;

  const updateProg = (next: LetterProgress) => {
    setProgress(next);
    saveLetterProgress(storageId, next);
  };

  const handleParagraphChange = (idx: number, val: string) => {
    updateConfig(
      (prev) => ({
        ...prev,
        paragraphs: prev.paragraphs.map((p, i) => (i === idx ? val : p)),
      }),
      { groupKey: `letter-p-${idx}` }
    );
  };

  const handleAddParagraph = () => {
    updateConfig((prev) => ({
      ...prev,
      paragraphs: [...prev.paragraphs, 'Write another thought here...'],
    }));
  };

  const handleRemoveParagraph = (idx: number) => {
    if (config.paragraphs.length <= 1) return;
    updateConfig((prev) => ({
      ...prev,
      paragraphs: prev.paragraphs.filter((_, i) => i !== idx),
    }));
  };

  const handleMakeCopy = () => {
    const newId = createFreshLetterInstance();
    onCreateOwnCopy(newId);
  };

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
        />

        <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-5 sm:px-8 py-10 sm:py-14 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {!showLetter ? (
              /* SEALED ENVELOPE REVEAL */
              <motion.section
                key="sealed-letter"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16, scale: 0.96 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-md flex flex-col items-center text-center"
              >
                <p className="text-xs uppercase tracking-[0.14em] text-[#8C8278] mb-5">
                  {config.toLabel || 'A quiet note'}
                </p>

                <button
                  type="button"
                  onClick={() => updateProg({ ...progress, opened: true })}
                  aria-label="Open your letter"
                  className="group relative w-full aspect-[16/10] rounded-2xl border polaroid-shadow flex flex-col items-center justify-center overflow-hidden transition-transform duration-300 hover:-translate-y-1 cursor-pointer"
                  style={{
                    backgroundColor: palette.cardBg,
                    borderColor: palette.border,
                  }}
                >
                  <svg
                    viewBox="0 0 400 250"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <path
                      d="M0 0 L200 135 L400 0"
                      fill={palette.cardBackBg}
                      fillOpacity="0.6"
                      stroke={palette.border}
                      strokeWidth="1.5"
                    />
                    <path
                      d="M0 250 L150 135 M400 250 L250 135"
                      stroke={palette.border}
                      strokeWidth="1.2"
                      strokeOpacity="0.6"
                    />
                  </svg>

                  <span
                    className="relative z-10 w-14 h-14 rounded-full flex items-center justify-center text-xl text-[#FFFDF8] shadow-sm transition-transform duration-200 group-hover:scale-105"
                    style={{
                      backgroundColor: palette.sealHex,
                      border: `2px solid ${palette.sealBorder}`,
                    }}
                  >
                    ♡
                  </span>

                  <p
                    className="relative z-10 mt-5 text-2xl sm:text-3xl"
                    style={{
                      fontFamily: 'var(--font-handwritten)',
                      color: palette.text,
                    }}
                  >
                    {config.envelopeLabel}
                  </p>
                </button>

                <p className="mt-5 text-sm text-[#7B7167]">
                  Tap the wax seal to unfold your letter.
                </p>
                <p className="mt-2 text-[11px] text-[#8C8278]">
                  Saved locally in this browser.
                </p>
              </motion.section>
            ) : (
              /* UNFOLDED STATIONERY LETTER */
              <motion.section
                key="unfolded-letter"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                {mode === 'edit' && (
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 flex-1 min-w-0">
                      <input
                        type="text"
                        value={config.envelopeLabel}
                        onChange={(e) =>
                          updateConfig((prev) => ({ ...prev, envelopeLabel: e.target.value }), {
                            groupKey: 'letter-env-label',
                          })
                        }
                        placeholder="Envelope title"
                        aria-label="Envelope title"
                        className="bg-transparent text-xs text-[#645B53] border-b border-dashed border-[#2E2925]/20 pb-0.5 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={config.toLabel}
                        onChange={(e) =>
                          updateConfig((prev) => ({ ...prev, toLabel: e.target.value }), {
                            groupKey: 'letter-to-label',
                          })
                        }
                        placeholder="Addressed to"
                        aria-label="Addressed to"
                        className="bg-transparent text-xs text-[#645B53] border-b border-dashed border-[#2E2925]/20 pb-0.5 focus:outline-none"
                      />
                    </div>
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setPaletteOpen((v) => !v)}
                        aria-label="Customize paper palette"
                        className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-[11px] font-medium text-[#5C534B]"
                      >
                        <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{palette.label}</span>
                      </button>
                      {paletteOpen && (
                        <SimplePopover
                          onClose={() => setPaletteOpen(false)}
                          className="right-0 top-10 w-[280px] max-w-[calc(100vw-32px)]"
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
                  </div>
                )}

                <article
                  className="relative rounded-2xl border polaroid-shadow p-7 sm:p-12"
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

                  <div className="flex items-start justify-between gap-4">
                    {mode === 'edit' ? (
                      <input
                        type="text"
                        value={config.salutation}
                        onChange={(e) =>
                          updateConfig((prev) => ({ ...prev, salutation: e.target.value }), {
                            groupKey: 'letter-sal',
                          })
                        }
                        aria-label="Salutation"
                        className="bg-transparent text-3xl sm:text-4xl border-b border-dashed border-[#2E2925]/20 focus:outline-none w-full"
                        style={{
                          fontFamily: 'var(--font-handwritten)',
                          color: palette.accent,
                        }}
                      />
                    ) : (
                      <h1
                        className="text-3xl sm:text-4xl"
                        style={{
                          fontFamily: 'var(--font-handwritten)',
                          color: palette.accent,
                        }}
                      >
                        {config.salutation}
                      </h1>
                    )}
                  </div>

                  {mode === 'edit' ? (
                    <input
                      type="text"
                      value={config.dateLabel}
                      onChange={(e) =>
                        updateConfig((prev) => ({ ...prev, dateLabel: e.target.value }), {
                          groupKey: 'letter-date',
                        })
                      }
                      aria-label="Date line"
                      placeholder="Date or season"
                      className="mt-2 w-full bg-transparent text-xs text-[#8C8278] border-b border-dashed border-[#2E2925]/15 pb-1 focus:outline-none"
                    />
                  ) : (
                    config.dateLabel && (
                      <p className="mt-1.5 text-xs text-[#8C8278]">{config.dateLabel}</p>
                    )
                  )}

                  <div
                    className="my-6 h-px w-full"
                    style={{ backgroundColor: palette.border }}
                  />

                  <div className="space-y-5">
                    {config.paragraphs.map((para, idx) =>
                      mode === 'edit' ? (
                        <div key={idx} className="group relative">
                          <textarea
                            value={para}
                            onChange={(e) => handleParagraphChange(idx, e.target.value)}
                            rows={4}
                            aria-label={`Paragraph ${idx + 1}`}
                            className="w-full bg-transparent text-base sm:text-[17px] leading-[1.8] border-b border-dashed border-[#2E2925]/15 pb-2 focus:outline-none resize-y"
                            style={{
                              fontFamily: 'var(--font-serif-story)',
                              color: palette.text,
                            }}
                          />
                          {config.paragraphs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveParagraph(idx)}
                              aria-label={`Remove paragraph ${idx + 1}`}
                              className="inline-flex items-center gap-1 mt-1 text-[11px] text-[#9E5B5B] hover:text-[#7D3E3E]"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>Remove paragraph</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <p
                          key={idx}
                          className="text-base sm:text-[17px] leading-[1.85]"
                          style={{
                            fontFamily: 'var(--font-serif-story)',
                            color: palette.text,
                          }}
                        >
                          {para}
                        </p>
                      )
                    )}
                  </div>

                  {mode === 'edit' && (
                    <button
                      type="button"
                      onClick={handleAddParagraph}
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#645B53] hover:text-[#2E2925]"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add paragraph</span>
                    </button>
                  )}

                  {/* Sign-off */}
                  <div className="mt-10 pt-6 border-t" style={{ borderColor: palette.border }}>
                    {mode === 'edit' ? (
                      <div className="flex flex-col items-end gap-2">
                        <input
                          type="text"
                          value={config.signOff}
                          onChange={(e) =>
                            updateConfig((prev) => ({ ...prev, signOff: e.target.value }), {
                              groupKey: 'letter-signoff',
                            })
                          }
                          aria-label="Closing line"
                          className="bg-transparent text-right text-sm text-[#645B53] border-b border-dashed border-[#2E2925]/20 focus:outline-none w-56"
                        />
                        <input
                          type="text"
                          value={config.senderName}
                          onChange={(e) =>
                            updateConfig((prev) => ({ ...prev, senderName: e.target.value }), {
                              groupKey: 'letter-sender',
                            })
                          }
                          aria-label="Your name"
                          className="bg-transparent text-right text-3xl border-b border-dashed border-[#2E2925]/20 focus:outline-none w-56"
                          style={{
                            fontFamily: 'var(--font-handwritten)',
                            color: palette.accent,
                          }}
                        />
                        <input
                          type="text"
                          value={config.postscript}
                          onChange={(e) =>
                            updateConfig((prev) => ({ ...prev, postscript: e.target.value }), {
                              groupKey: 'letter-ps',
                            })
                          }
                          aria-label="Postscript"
                          placeholder="Optional P.S. note..."
                          className="mt-3 bg-transparent text-sm italic text-[#7B7167] border-b border-dashed border-[#2E2925]/15 focus:outline-none w-full"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="text-right">
                          <p className="text-sm text-[#645B53]">{config.signOff}</p>
                          <p
                            className="mt-1 text-3xl sm:text-4xl"
                            style={{
                              fontFamily: 'var(--font-handwritten)',
                              color: palette.accent,
                            }}
                          >
                            {config.senderName}
                          </p>
                        </div>
                        {config.postscript.trim() && (
                          <p
                            className="mt-6 text-sm italic text-[#6B6158]"
                            style={{ fontFamily: 'var(--font-serif-story)' }}
                          >
                            {config.postscript}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </article>

                {/* Preview closing actions */}
                {mode === 'preview' && (
                  <div className="mt-10 flex flex-col items-center text-center">
                    <MochiCharacter mood="holding-heart" size={86} className="mb-2" />
                    <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
                      <button
                        type="button"
                        onClick={handleMakeCopy}
                        className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                      >
                        Make One for Yourself
                      </button>
                      <button
                        type="button"
                        onClick={() => updateProg({ opened: false, finished: false })}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-full text-xs font-medium text-[#7B7167] hover:text-[#2E2925]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Fold back into envelope</span>
                      </button>
                    </div>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </main>

        <WhiskerPageEnding className="max-w-3xl mx-auto px-5 sm:px-8 mt-4" />
      </div>
    </InlineEditorProvider>
  );
};
