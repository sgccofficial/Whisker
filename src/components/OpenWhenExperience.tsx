import React, { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Check,
  Mail,
  MailOpen,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { OpenWhenEnvelope } from '../data/letters';
import {
  OpenWhenProgress,
  SavedOpenWhenConfig,
  createFreshOpenWhenInstance,
  loadOpenWhenConfig,
  loadOpenWhenProgress,
  saveOpenWhenConfig,
  saveOpenWhenProgress,
} from '../data/letterStorage';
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

interface OpenWhenExperienceProps {
  storageId: string;
  isFreshCopy?: boolean;
  readOnlyRecipient?: boolean;
  initialConfigOverride?: SavedOpenWhenConfig;
  onPersistConfig?: (next: SavedOpenWhenConfig) => void;
  shareButton?: React.ReactNode;
  onCreateOwnCopy: (newInstanceId: string) => void;
  onBackToCatalogue: () => void;
}

export const OpenWhenExperience: React.FC<OpenWhenExperienceProps> = ({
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
  const [initialConfig] = useState<SavedOpenWhenConfig>(
    () => initialConfigOverride ?? loadOpenWhenConfig(storageId)
  );
  const [progress, setProgress] = useState<OpenWhenProgress>(() =>
    readOnlyRecipient ? { openedIds: [] } : loadOpenWhenProgress(storageId)
  );
  const [activeEnvelopeId, setActiveEnvelopeId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);

  const persistConfig = useCallback(
    (next: SavedOpenWhenConfig) => {
      if (readOnlyRecipient) return;
      saveOpenWhenConfig(storageId, next);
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
  } = useExperienceHistory<SavedOpenWhenConfig>(`open-when:${storageId}`, initialConfig, {
    enabled: !readOnlyRecipient,
    onPersist: persistConfig,
  });

  const activeIndex = config.envelopes.findIndex((e) => e.id === activeEnvelopeId);
  const activeEnvelope = activeIndex >= 0 ? config.envelopes[activeIndex] : null;
  const openedSet = new Set(progress.openedIds);
  const openedCount = config.envelopes.filter((e) => openedSet.has(e.id)).length;
  const allOpened = config.envelopes.length > 0 && openedCount === config.envelopes.length;

  const handleOpenEnvelope = (env: OpenWhenEnvelope) => {
    setActiveEnvelopeId(env.id);
    if (mode === 'preview' && !openedSet.has(env.id)) {
      const next: OpenWhenProgress = { openedIds: [...progress.openedIds, env.id] };
      setProgress(next);
      saveOpenWhenProgress(storageId, next);
    }
  };

  const patchEnvelope = (
    envId: string,
    patch: Partial<OpenWhenEnvelope>,
    groupKey?: string
  ) => {
    updateConfig(
      (prev) => ({
        ...prev,
        envelopes: prev.envelopes.map((e) => (e.id === envId ? { ...e, ...patch } : e)),
      }),
      { groupKey }
    );
  };

  const handleAddEnvelope = () => {
    const newEnv: OpenWhenEnvelope = {
      id: `ow-${Date.now().toString(36)}`,
      title: 'Open when you...',
      subtitle: 'a quiet reminder',
      body: 'Write the words they will need most on that day.',
      signOff: 'Always here for you',
      tone: 'rose',
    };
    updateConfig((prev) => ({ ...prev, envelopes: [...prev.envelopes, newEnv] }));
    setActiveEnvelopeId(newEnv.id);
  };

  const handleRemoveEnvelope = (envId: string) => {
    if (config.envelopes.length <= 1) return;
    updateConfig((prev) => ({
      ...prev,
      envelopes: prev.envelopes.filter((e) => e.id !== envId),
    }));
    setActiveEnvelopeId(null);
  };

  const handleMoveEnvelope = (fromIdx: number, delta: -1 | 1) => {
    const toIdx = fromIdx + delta;
    if (toIdx < 0 || toIdx >= config.envelopes.length) return;
    updateConfig((prev) => ({
      ...prev,
      envelopes: moveItem(prev.envelopes, fromIdx, toIdx),
    }));
  };

  const handleResetOpened = () => {
    const next = { openedIds: [] };
    setProgress(next);
    saveOpenWhenProgress(storageId, next);
    setActiveEnvelopeId(null);
  };

  const handleMakeCopy = () => {
    const newId = createFreshOpenWhenInstance();
    onCreateOwnCopy(newId);
  };

  const handleTopBack = (): boolean => {
    if (activeEnvelope) {
      setPaletteOpen(false);
      setActiveEnvelopeId(null);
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
            setPaletteOpen(false);
            setMode(next);
          }}
          onBack={handleTopBack}
          backLabel={activeEnvelope ? 'Back to envelopes' : 'Back to catalogue'}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          readOnly={readOnlyRecipient}
          rightSlot={shareButton}
        />

        <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
          <AnimatePresence mode="wait">
            {activeEnvelope ? (
              /* OPENED LETTER VIEW */
              <motion.section
                key={activeEnvelope.id}
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-xl mx-auto"
              >
                {(() => {
                  const palette = getWhiskerPalette(activeEnvelope.tone);
                  return (
                    <>
                      <article
                        className="relative rounded-2xl border polaroid-shadow p-6 sm:p-10"
                        style={{
                          backgroundColor: palette.cardBg,
                          borderColor: palette.border,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-[2px] -rotate-1"
                          style={{ backgroundColor: palette.tapeRgba }}
                        />

                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            {mode === 'edit' ? (
                              <>
                                <input
                                  type="text"
                                  value={activeEnvelope.subtitle}
                                  onChange={(e) =>
                                    patchEnvelope(
                                      activeEnvelope.id,
                                      { subtitle: e.target.value },
                                      `ow-sub-${activeEnvelope.id}`
                                    )
                                  }
                                  placeholder="Small label"
                                  className="w-full bg-transparent text-[11px] uppercase tracking-[0.12em] border-b border-dashed border-[#2E2925]/20 pb-0.5 focus:outline-none"
                                  style={{ color: palette.accent }}
                                />
                                <input
                                  type="text"
                                  value={activeEnvelope.title}
                                  onChange={(e) =>
                                    patchEnvelope(
                                      activeEnvelope.id,
                                      { title: e.target.value },
                                      `ow-title-${activeEnvelope.id}`
                                    )
                                  }
                                  aria-label="Envelope title"
                                  className="mt-2 w-full bg-transparent text-2xl sm:text-3xl border-b border-dashed border-[#2E2925]/20 pb-1 focus:outline-none"
                                  style={{
                                    fontFamily: 'var(--font-handwritten)',
                                    color: palette.text,
                                  }}
                                />
                              </>
                            ) : (
                              <>
                                {activeEnvelope.subtitle && (
                                  <p
                                    className="text-[11px] uppercase tracking-[0.14em] font-medium"
                                    style={{ color: palette.accent }}
                                  >
                                    {activeEnvelope.subtitle}
                                  </p>
                                )}
                                <h1
                                  className="mt-1.5 text-3xl sm:text-4xl leading-tight"
                                  style={{
                                    fontFamily: 'var(--font-handwritten)',
                                    color: palette.text,
                                  }}
                                >
                                  {activeEnvelope.title}
                                </h1>
                              </>
                            )}
                          </div>

                          {mode === 'edit' ? (
                            <div className="relative shrink-0">
                              <button
                                type="button"
                                onClick={() => setPaletteOpen((v) => !v)}
                                aria-label="Customize envelope palette"
                                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-[11px] text-[#5C534B]"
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
                                    value={activeEnvelope.tone}
                                    onChange={(tone: TapeTone) =>
                                      patchEnvelope(activeEnvelope.id, { tone })
                                    }
                                  />
                                </SimplePopover>
                              )}
                            </div>
                          ) : (
                            <span
                              className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-sm text-[#FFFDF8] shadow-xs"
                              style={{ backgroundColor: palette.sealHex }}
                              aria-hidden="true"
                            >
                              ♡
                            </span>
                          )}
                        </div>

                        <div
                          className="my-5 h-px w-full"
                          style={{ backgroundColor: palette.border }}
                        />

                        {mode === 'edit' ? (
                          <textarea
                            value={activeEnvelope.body}
                            onChange={(e) =>
                              patchEnvelope(
                                activeEnvelope.id,
                                { body: e.target.value },
                                `ow-body-${activeEnvelope.id}`
                              )
                            }
                            rows={7}
                            aria-label="Letter message"
                            placeholder="Write your note inside this envelope..."
                            className="w-full bg-transparent text-base sm:text-lg leading-relaxed focus:outline-none resize-y"
                            style={{
                              fontFamily: 'var(--font-serif-story)',
                              color: palette.text,
                            }}
                          />
                        ) : (
                          <p
                            className="text-base sm:text-lg leading-relaxed whitespace-pre-line"
                            style={{
                              fontFamily: 'var(--font-serif-story)',
                              color: palette.text,
                            }}
                          >
                            {activeEnvelope.body}
                          </p>
                        )}

                        <div className="mt-8 text-right">
                          {mode === 'edit' ? (
                            <input
                              type="text"
                              value={activeEnvelope.signOff}
                              onChange={(e) =>
                                patchEnvelope(
                                  activeEnvelope.id,
                                  { signOff: e.target.value },
                                  `ow-sign-${activeEnvelope.id}`
                                )
                              }
                              aria-label="Letter sign-off"
                              placeholder="Sign-off"
                              className="bg-transparent text-right text-2xl border-b border-dashed border-[#2E2925]/20 focus:outline-none w-full max-w-xs ml-auto"
                              style={{
                                fontFamily: 'var(--font-handwritten)',
                                color: palette.accent,
                              }}
                            />
                          ) : (
                            activeEnvelope.signOff && (
                              <p
                                className="text-2xl sm:text-3xl"
                                style={{
                                  fontFamily: 'var(--font-handwritten)',
                                  color: palette.accent,
                                }}
                              >
                                {activeEnvelope.signOff}
                              </p>
                            )
                          )}
                        </div>
                      </article>

                      {mode === 'edit' && (
                        <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-[#5C534B]">
                          {config.envelopes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setReorderOpen(true)}
                              className="inline-flex items-center gap-1.5 py-1.5 hover:text-[#2E2925]"
                            >
                              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Reorder</span>
                            </button>
                          )}
                          {config.envelopes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveEnvelope(activeEnvelope.id)}
                              className="inline-flex items-center gap-1.5 py-1.5 text-[#9E5B5B] hover:text-[#7D3E3E]"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Remove envelope</span>
                            </button>
                          )}
                        </div>
                      )}
                      <WalletReorderSheet
                        open={reorderOpen}
                        title="Reorder"
                        items={config.envelopes.map((env) => ({
                          id: env.id,
                          kicker: env.subtitle,
                          title: env.title,
                          secondary: env.body,
                          tone: env.tone,
                        }))}
                        activeItemId={activeEnvelope.id}
                        onCancel={() => setReorderOpen(false)}
                        onDone={(orderedIds) => {
                          updateConfig((prev) => {
                            const map = new Map(prev.envelopes.map((e) => [e.id, e]));
                            const next = orderedIds
                              .map((id) => map.get(id))
                              .filter((e): e is OpenWhenEnvelope => Boolean(e));
                            return next.length === prev.envelopes.length
                              ? { ...prev, envelopes: next }
                              : prev;
                          });
                          setReorderOpen(false);
                        }}
                      />

                      <div className="mt-7 flex justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            setPaletteOpen(false);
                            setActiveEnvelopeId(null);
                          }}
                          className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] hover:bg-[#F4EFE4] transition-colors"
                        >
                          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                          <span>Fold back into bundle</span>
                        </button>
                      </div>
                    </>
                  );
                })()}
              </motion.section>
            ) : (
              /* BUNDLE OF SEALED ENVELOPES */
              <motion.section
                key="envelope-bundle"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24 }}
              >
                <div className="text-center max-w-xl w-full mx-auto space-y-1">
                  <EditableText
                    id="ow-main-eyebrow"
                    as="p"
                    label="Label"
                    placeholder="Add a short label"
                    maxLength={60}
                    value={config.eyebrow}
                    onChange={(next) =>
                      updateConfig((prev) => ({ ...prev, eyebrow: next }), {
                        groupKey: 'ow-main-eyebrow',
                      })
                    }
                    className="text-xl text-[#8C8278] text-center"
                    style={{ fontFamily: 'var(--font-handwritten)' }}
                  />
                  <EditableText
                    id="ow-main-title"
                    as="h1"
                    label="Bundle title"
                    maxLength={120}
                    value={config.title}
                    onChange={(next) =>
                      updateConfig((prev) => ({ ...prev, title: next }), {
                        groupKey: 'ow-main-title',
                      })
                    }
                    className="text-3xl sm:text-4xl font-medium tracking-tight text-center"
                    style={{ fontFamily: 'var(--font-serif-story)' }}
                  />
                  <EditableText
                    id="ow-main-subtitle"
                    as="p"
                    multiline
                    label="Instructions"
                    placeholder="Add instructions"
                    maxLength={240}
                    value={config.subtitle}
                    onChange={(next) =>
                      updateConfig((prev) => ({ ...prev, subtitle: next }), {
                        groupKey: 'ow-main-sub',
                      })
                    }
                    className="mt-1.5 text-sm sm:text-base text-[#645B53] leading-relaxed text-center"
                  />
                  <p className="mt-3 text-xs text-[#8C8278] tabular-nums">
                    {mode === 'edit'
                      ? `${config.envelopes.length} envelopes · Tap any envelope to edit its note`
                      : `${openedCount} of ${config.envelopes.length} opened`}
                  </p>
                </div>

                {/* Tactile Envelope Grid */}
                <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {config.envelopes.map((env, idx) => {
                    const palette = getWhiskerPalette(env.tone);
                    const isOpened = openedSet.has(env.id);
                    const tilt = idx % 3 === 0 ? '-rotate-[1.2deg]' : idx % 3 === 1 ? 'rotate-[0.9deg]' : '-rotate-[0.5deg]';

                    return (
                      <button
                        key={env.id}
                        type="button"
                        onClick={() => handleOpenEnvelope(env)}
                        className={`group relative text-left rounded-2xl border p-5 pt-7 min-h-[172px] flex flex-col justify-between polaroid-shadow transition-transform duration-200 hover:-translate-y-1 hover:rotate-0 ${tilt}`}
                        style={{
                          backgroundColor: palette.cardBg,
                          borderColor: palette.border,
                        }}
                      >
                        {/* Envelope flap triangle hint */}
                        <svg
                          viewBox="0 0 280 56"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          className="absolute inset-x-0 top-0 h-11 w-full pointer-events-none opacity-65"
                        >
                          <path
                            d="M0 0 L140 44 L280 0"
                            fill="none"
                            stroke={palette.border}
                            strokeWidth="1.5"
                          />
                        </svg>

                        {/* Wax seal or opened mark */}
                        <span
                          aria-hidden="true"
                          className="absolute top-6 right-5 w-7 h-7 rounded-full flex items-center justify-center text-[11px] shadow-2xs transition-transform group-hover:scale-105"
                          style={{
                            backgroundColor: isOpened && mode === 'preview' ? '#FFFDF8' : palette.sealHex,
                            color: isOpened && mode === 'preview' ? palette.accent : '#FFFDF8',
                            border: `1.5px solid ${palette.sealBorder}`,
                          }}
                        >
                          {isOpened && mode === 'preview' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            '♡'
                          )}
                        </span>

                        <div className="relative z-10 pr-10 pt-2">
                          <span
                            className="text-[10px] uppercase tracking-[0.14em] font-medium inline-flex items-center gap-1"
                            style={{ color: palette.accent }}
                          >
                            {isOpened && mode === 'preview' ? (
                              <MailOpen className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <Mail className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{env.subtitle || (isOpened ? 'Opened' : 'Sealed')}</span>
                          </span>
                          <h2
                            className="mt-2 text-2xl leading-snug"
                            style={{
                              fontFamily: 'var(--font-handwritten)',
                              color: palette.text,
                            }}
                          >
                            {env.title}
                          </h2>
                        </div>

                        <div className="relative z-10 mt-4 pt-3 border-t flex items-center justify-between text-xs text-[#7B7167]" style={{ borderColor: palette.border }}>
                          <span>
                            {mode === 'edit'
                              ? 'Tap to edit'
                              : isOpened
                                ? 'Read again'
                                : 'Tap to unseal'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {mode === 'edit' && (
                  <div className="mt-7 flex flex-col items-center gap-6">
                    <button
                      type="button"
                      onClick={handleAddEnvelope}
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Add envelope</span>
                    </button>

                    <div className="w-full max-w-md rounded-2xl border border-[#2E2925]/12 bg-[#FFFDF8] p-4 space-y-2.5">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-[#7B7167]">
                        Closing message (shown once all envelopes are opened)
                      </p>
                      <input
                        type="text"
                        value={config.completionHeading}
                        onChange={(e) =>
                          updateConfig(
                            (prev) => ({ ...prev, completionHeading: e.target.value }),
                            { groupKey: 'ow-comp-head' }
                          )
                        }
                        aria-label="Closing heading"
                        className="w-full bg-transparent text-lg font-medium border-b border-dashed border-[#2E2925]/20 pb-1 focus:outline-none"
                        style={{ fontFamily: 'var(--font-serif-story)' }}
                      />
                      <textarea
                        value={config.completionMessage}
                        onChange={(e) =>
                          updateConfig(
                            (prev) => ({ ...prev, completionMessage: e.target.value }),
                            { groupKey: 'ow-comp-msg' }
                          )
                        }
                        rows={2}
                        aria-label="Closing message"
                        className="w-full bg-transparent text-xs text-[#645B53] focus:outline-none resize-y"
                      />
                    </div>
                  </div>
                )}

                {/* Completion summary when all envelopes opened in Preview */}
                {mode === 'preview' && allOpened && (
                  <div className="mt-12 max-w-md mx-auto text-center flex flex-col items-center pt-8 border-t border-[#2E2925]/10">
                    <MochiCharacter mood="holding-heart" size={96} className="mb-2" />
                    <h2
                      className="text-2xl sm:text-3xl font-medium text-[#2E2925]"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      {config.completionHeading}
                    </h2>
                    <p className="mt-2 text-sm text-[#645B53] leading-relaxed">
                      {config.completionMessage}
                    </p>
                    <div className="mt-6 flex flex-col gap-2.5 w-full max-w-xs">
                      <button
                        type="button"
                        onClick={handleMakeCopy}
                        className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                      >
                        Make One for Yourself
                      </button>
                      <button
                        type="button"
                        onClick={handleResetOpened}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] text-xs font-medium text-[#7B7167] hover:text-[#2E2925]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reseal all envelopes</span>
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'preview' && !allOpened && (
                  <div className="mt-10 flex flex-col items-center gap-3 text-center">
                    <button
                      type="button"
                      onClick={handleMakeCopy}
                      className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] hover:bg-[#F4EFE4] transition-colors"
                    >
                      Make One for Yourself
                    </button>
                    <p className="text-[11px] text-[#8C8278]">
                      {PRIVACY_MESSAGE}
                    </p>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </main>

        <WhiskerPageEnding className="max-w-4xl mx-auto px-5 sm:px-8 mt-4" />
      </div>
    </InlineEditorProvider>
  );
};
