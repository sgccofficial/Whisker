import React, { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Gift,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { GiftBoxLayer } from '../data/surprises';
import {
  GiftBoxProgress,
  SavedGiftBoxConfig,
  createFreshGiftBoxInstance,
  loadGiftBoxConfig,
  loadGiftBoxProgress,
  saveGiftBoxConfig,
  saveGiftBoxProgress,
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
import { WhiskerSelect } from './WhiskerSelect';

const LAYER_KIND_OPTIONS = [
  { value: 'note', label: 'Note' },
  { value: 'voucher', label: 'Voucher' },
  { value: 'memory', label: 'Promise' },
];

interface GiftBoxExperienceProps {
  storageId: string;
  isFreshCopy?: boolean;
  readOnlyRecipient?: boolean;
  initialConfigOverride?: SavedGiftBoxConfig;
  onPersistConfig?: (next: SavedGiftBoxConfig) => void;
  shareButton?: React.ReactNode;
  onCreateOwnCopy: (newInstanceId: string) => void;
  onBackToCatalogue: () => void;
}

export const GiftBoxExperience: React.FC<GiftBoxExperienceProps> = ({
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
  const [initialConfig] = useState<SavedGiftBoxConfig>(
    () => initialConfigOverride ?? loadGiftBoxConfig(storageId)
  );
  const [progress, setProgress] = useState<GiftBoxProgress>(() =>
    readOnlyRecipient ? { step: 'wrapped', revealedCount: 0 } : loadGiftBoxProgress(storageId)
  );
  const [openPaletteId, setOpenPaletteId] = useState<string | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  const persistConfig = useCallback(
    (next: SavedGiftBoxConfig) => {
      if (readOnlyRecipient) return;
      saveGiftBoxConfig(storageId, next);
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
  } = useExperienceHistory<SavedGiftBoxConfig>(`giftbox:${storageId}`, initialConfig, {
    enabled: !readOnlyRecipient,
    onPersist: persistConfig,
  });

  const boxPalette = getWhiskerPalette(config.boxTone);
  const ribbonPalette = getWhiskerPalette(config.ribbonTone);

  const updateProg = (next: GiftBoxProgress) => {
    setProgress(next);
    saveGiftBoxProgress(storageId, next);
  };

  const patchLayer = (id: string, patch: Partial<GiftBoxLayer>, groupKey?: string) => {
    updateConfig(
      (prev) => ({
        ...prev,
        layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }),
      { groupKey }
    );
  };

  const handleAddLayer = () => {
    const num = String(config.layers.length + 1).padStart(2, '0');
    const newLayer: GiftBoxLayer = {
      id: `gb-${Date.now().toString(36)}`,
      kind: 'note',
      label: `Keepsake ${num}`,
      title: 'One more tucked note',
      detail: 'Add a memory, compliment, or little voucher here.',
      tone: 'peach',
    };
    updateConfig((prev) => ({ ...prev, layers: [...prev.layers, newLayer] }));
  };

  const handleRemoveLayer = (id: string) => {
    if (config.layers.length <= 1) return;
    updateConfig((prev) => ({
      ...prev,
      layers: prev.layers.filter((l) => l.id !== id),
    }));
  };

  const handleMoveLayer = (idx: number, delta: -1 | 1) => {
    const to = idx + delta;
    if (to < 0 || to >= config.layers.length) return;
    updateConfig((prev) => ({
      ...prev,
      layers: moveItem(prev.layers, idx, to),
    }));
  };

  const handleMakeCopy = () => {
    const newId = createFreshGiftBoxInstance();
    onCreateOwnCopy(newId);
  };

  const activeRevealCount = Math.min(progress.revealedCount, config.layers.length);
  const activeLayer =
    progress.step === 'open' && activeRevealCount > 0
      ? config.layers[activeRevealCount - 1]
      : null;

  const handleTopBack = (): boolean => {
    if (reorderOpen) {
      setReorderOpen(false);
      return true;
    }
    if (mode === 'preview' && progress.step === 'open') {
      if (progress.revealedCount > 1) {
        updateProg({ step: 'open', revealedCount: progress.revealedCount - 1 });
        return true;
      }
      updateProg({ step: 'wrapped', revealedCount: 0 });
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

        <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-5 sm:px-8 py-8 sm:py-12 flex flex-col items-center justify-center">
          <div className="text-center max-w-lg w-full mb-7 space-y-1">
            <EditableText
              id="gb-eyebrow"
              as="p"
              label="Label"
              placeholder="Add a short label"
              maxLength={60}
              value={config.eyebrow}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, eyebrow: next }), {
                  groupKey: 'gb-eyebrow',
                })
              }
              className="text-xl text-[#8C8278] text-center"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            />
            <EditableText
              id="gb-title"
              as="h1"
              label="Gift box title"
              maxLength={120}
              value={config.title}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, title: next }), {
                  groupKey: 'gb-title',
                })
              }
              className="text-3xl sm:text-4xl font-medium tracking-tight text-center"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            />
            <EditableText
              id="gb-subtitle"
              as="p"
              multiline
              label="Opening instructions"
              placeholder="Add opening instructions"
              maxLength={220}
              value={config.subtitle}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, subtitle: next }), {
                  groupKey: 'gb-sub',
                })
              }
              className="mt-1.5 text-sm sm:text-base text-[#645B53] text-center"
            />
          </div>

          {mode === 'edit' ? (
            /* EDIT MODE */
            <section className="w-full space-y-5">
              {/* Box & Ribbon Colour Pickers */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPaletteId((c) => (c === 'box-tone' ? null : 'box-tone'))
                    }
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-xs font-medium text-[#5C534B]"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#2E2925]/20"
                      style={{ backgroundColor: boxPalette.cardBackBg }}
                    />
                    <span>Box: {boxPalette.label}</span>
                  </button>
                  {openPaletteId === 'box-tone' && (
                    <SimplePopover
                      onClose={() => setOpenPaletteId(null)}
                      className="left-0 top-11 w-[280px] max-w-[calc(100vw-32px)]"
                    >
                      <TapeTonePicker
                        value={config.boxTone}
                        onChange={(boxTone: TapeTone) =>
                          updateConfig((prev) => ({ ...prev, boxTone }))
                        }
                      />
                    </SimplePopover>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPaletteId((c) => (c === 'ribbon-tone' ? null : 'ribbon-tone'))
                    }
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-xs font-medium text-[#5C534B]"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#2E2925]/20"
                      style={{ backgroundColor: ribbonPalette.accent }}
                    />
                    <span>Ribbon: {ribbonPalette.label}</span>
                  </button>
                  {openPaletteId === 'ribbon-tone' && (
                    <SimplePopover
                      onClose={() => setOpenPaletteId(null)}
                      className="right-0 top-11 w-[280px] max-w-[calc(100vw-32px)]"
                    >
                      <TapeTonePicker
                        value={config.ribbonTone}
                        onChange={(ribbonTone: TapeTone) =>
                          updateConfig((prev) => ({ ...prev, ribbonTone }))
                        }
                      />
                    </SimplePopover>
                  )}
                </div>
              </div>

              {/* Editable Keepsake Layers */}
              {config.layers.map((layer, idx) => {
                const pal = getWhiskerPalette(layer.tone);
                return (
                  <article
                    key={layer.id}
                    className="relative rounded-2xl border p-5 polaroid-shadow space-y-2.5"
                    style={{ backgroundColor: pal.cardBg, borderColor: pal.border }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <WhiskerSelect
                          variant="pill"
                          ariaLabel="Keepsake type"
                          value={layer.kind}
                          onChange={(next) =>
                            patchLayer(layer.id, {
                              kind: next as GiftBoxLayer['kind'],
                            })
                          }
                          options={LAYER_KIND_OPTIONS}
                          className="min-h-[34px] px-3 text-[11px]"
                        />
                        <input
                          type="text"
                          value={layer.label}
                          onChange={(e) =>
                            patchLayer(layer.id, { label: e.target.value }, `gb-lbl-${layer.id}`)
                          }
                          aria-label="Layer label"
                          className="bg-transparent text-[11px] uppercase tracking-[0.12em] font-semibold focus:outline-none w-32"
                          style={{ color: pal.accent }}
                        />
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPaletteId((c) => (c === layer.id ? null : layer.id))
                          }
                          aria-label={`Choose palette for ${layer.label}`}
                          className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-[11px] text-[#5C534B]"
                        >
                          <Palette className="w-3 h-3" aria-hidden="true" />
                          <span>{pal.label}</span>
                        </button>
                        {openPaletteId === layer.id && (
                          <SimplePopover
                            onClose={() => setOpenPaletteId(null)}
                            className="right-0 top-9 w-[280px] max-w-[calc(100vw-32px)]"
                          >
                            <TapeTonePicker
                              value={layer.tone}
                              onChange={(tone: TapeTone) => patchLayer(layer.id, { tone })}
                            />
                          </SimplePopover>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      value={layer.title}
                      onChange={(e) =>
                        patchLayer(layer.id, { title: e.target.value }, `gb-t-${layer.id}`)
                      }
                      aria-label="Keepsake title"
                      className="w-full bg-transparent text-xl font-medium border-b border-dashed border-[#2E2925]/15 pb-1 focus:outline-none"
                      style={{ fontFamily: 'var(--font-serif-story)', color: pal.text }}
                    />
                    <textarea
                      value={layer.detail}
                      onChange={(e) =>
                        patchLayer(layer.id, { detail: e.target.value }, `gb-d-${layer.id}`)
                      }
                      rows={2}
                      aria-label="Keepsake message"
                      className="w-full bg-transparent text-sm leading-relaxed focus:outline-none resize-y"
                      style={{ color: pal.text }}
                    />

                    <div className="pt-2 border-t flex items-center justify-end text-xs text-[#645B53]" style={{ borderColor: pal.border }}>
                      {config.layers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLayer(layer.id)}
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

              <div className="flex flex-col items-center gap-5 pt-1">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleAddLayer}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34]"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add keepsake layer</span>
                  </button>
                  {config.layers.length > 1 && (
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
                    id="gb-final-message"
                    as="p"
                    multiline
                    label="Final message"
                    maxLength={280}
                    value={config.finalMessage}
                    onChange={(next) =>
                      updateConfig((prev) => ({ ...prev, finalMessage: next }), {
                        groupKey: 'gb-final-msg',
                      })
                    }
                    className="text-sm text-[#2E2925] text-center leading-relaxed"
                  />
                  <EditableText
                    id="gb-sender-name"
                    as="p"
                    label="Sign-off name"
                    placeholder="Your name"
                    maxLength={80}
                    value={config.senderName}
                    onChange={(next) =>
                      updateConfig((prev) => ({ ...prev, senderName: next }), {
                        groupKey: 'gb-sender',
                      })
                    }
                    className="text-2xl text-[#9E5B5B] text-center"
                    style={{ fontFamily: 'var(--font-handwritten)' }}
                  />
                </div>
              </div>
              <WalletReorderSheet
                open={reorderOpen}
                title="Reorder"
                items={config.layers.map((l) => ({
                  id: l.id,
                  kicker: l.label,
                  title: l.title,
                  secondary: l.detail,
                  tone: l.tone,
                }))}
                onCancel={() => setReorderOpen(false)}
                onDone={(orderedIds) => {
                  updateConfig((prev) => {
                    const map = new Map(prev.layers.map((l) => [l.id, l]));
                    const next = orderedIds
                      .map((id) => map.get(id))
                      .filter((l): l is GiftBoxLayer => Boolean(l));
                    return next.length === prev.layers.length ? { ...prev, layers: next } : prev;
                  });
                  setReorderOpen(false);
                }}
              />
            </section>
          ) : (
            /* PREVIEW MODE: Genuine multi-step unwrap ritual */
            <AnimatePresence mode="wait">
              {(progress.step === 'wrapped' || progress.step === 'untied') && (
                <motion.section
                  key={`box-${progress.step}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="flex flex-col items-center text-center"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (progress.step === 'wrapped') {
                        updateProg({ step: 'untied', revealedCount: 0 });
                      } else {
                        updateProg({ step: 'open', revealedCount: 1 });
                      }
                    }}
                    className="group relative flex flex-col items-center cursor-pointer focus-visible:outline-2"
                  >
                    <svg
                      viewBox="0 0 220 190"
                      fill="none"
                      className="w-56 h-48 transition-transform duration-300 group-hover:scale-[1.03]"
                      aria-hidden="true"
                    >
                      {/* Box Body */}
                      <rect
                        x="42"
                        y="82"
                        width="136"
                        height="86"
                        rx="12"
                        fill="#FFFDF8"
                        stroke="#3A322C"
                        strokeWidth="2.2"
                      />
                      {/* Vertical Ribbon (fades when untied) */}
                      <motion.rect
                        x="101"
                        y="82"
                        width="18"
                        height="86"
                        fill={ribbonPalette.accent}
                        animate={{ opacity: progress.step === 'wrapped' ? 1 : 0.2 }}
                      />
                      {/* Lid lifts subtly when untied */}
                      <motion.g
                        animate={
                          progress.step === 'untied'
                            ? { y: -18, rotate: -6 }
                            : { y: 0, rotate: 0 }
                        }
                        style={{ originX: '110px', originY: '72px' }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <rect
                          x="30"
                          y="56"
                          width="160"
                          height="30"
                          rx="8"
                          fill={boxPalette.cardBackBg}
                          stroke="#3A322C"
                          strokeWidth="2.2"
                        />
                        <rect
                          x="101"
                          y="56"
                          width="18"
                          height="30"
                          fill={ribbonPalette.accent}
                        />
                        {/* Bow unties cleanly */}
                        <motion.g
                          animate={{ opacity: progress.step === 'wrapped' ? 1 : 0 }}
                          transition={{ duration: 0.25 }}
                        >
                          <path
                            d="M110 56 C92 26, 62 28, 68 44 C72 54, 96 56, 110 56 Z"
                            fill={ribbonPalette.cardBackBg}
                            stroke="#3A322C"
                            strokeWidth="2"
                          />
                          <path
                            d="M110 56 C128 26, 158 28, 152 44 C148 54, 124 56, 110 56 Z"
                            fill={ribbonPalette.cardBackBg}
                            stroke="#3A322C"
                            strokeWidth="2"
                          />
                          <circle
                            cx="110"
                            cy="56"
                            r="7"
                            fill={ribbonPalette.accent}
                            stroke="#3A322C"
                            strokeWidth="1.8"
                          />
                        </motion.g>
                      </motion.g>
                    </svg>

                    <span className="mt-3 inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium group-hover:bg-[#413A34] transition-colors">
                      <Gift className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {progress.step === 'wrapped' ? 'Untie the ribbon' : 'Lift the lid'}
                      </span>
                    </span>
                  </button>

                  <p className="mt-4 text-xs text-[#8C8278] tabular-nums">
                    {config.layers.length} little keepsakes tucked inside
                  </p>
                </motion.section>
              )}

              {progress.step === 'open' && activeLayer && (
                <motion.section
                  key={`layer-${activeLayer.id}`}
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-md flex flex-col items-center"
                >
                  <p className="text-xs text-[#8C8278] tabular-nums mb-4">
                    Unwrapping {activeRevealCount} of {config.layers.length}
                  </p>

                  {(() => {
                    const pal = getWhiskerPalette(activeLayer.tone);
                    return (
                      <article
                        className="relative w-full rounded-2xl border polaroid-shadow p-7 sm:p-8 text-center"
                        style={{
                          backgroundColor: pal.cardBg,
                          borderColor: pal.border,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-[2px] -rotate-1"
                          style={{ backgroundColor: pal.tapeRgba }}
                        />
                        <p
                          className="text-[11px] uppercase tracking-[0.14em] font-semibold"
                          style={{ color: pal.accent }}
                        >
                          {activeLayer.label} · {activeLayer.kind}
                        </p>
                        <h2
                          className="mt-3 text-2xl sm:text-[26px] font-medium leading-snug"
                          style={{
                            fontFamily: 'var(--font-serif-story)',
                            color: pal.text,
                          }}
                        >
                          {activeLayer.title}
                        </h2>
                        <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#5C534B]">
                          {activeLayer.detail}
                        </p>
                      </article>
                    );
                  })()}

                  <div className="mt-7 flex items-center gap-3">
                    {activeRevealCount > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateProg({
                            step: 'open',
                            revealedCount: activeRevealCount - 1,
                          })
                        }
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925]"
                      >
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                        <span>Previous</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (activeRevealCount < config.layers.length) {
                          updateProg({
                            step: 'open',
                            revealedCount: activeRevealCount + 1,
                          });
                        } else {
                          updateProg({
                            step: 'done',
                            revealedCount: config.layers.length,
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34]"
                    >
                      <span>
                        {activeRevealCount < config.layers.length
                          ? 'Unwrap next'
                          : 'Close gift box'}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.section>
              )}

              {progress.step === 'done' && (
                <motion.section
                  key="box-done"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full max-w-md text-center flex flex-col items-center"
                >
                  <MochiCharacter mood="celebrating" size={112} className="mb-2" />
                  <h2
                    className="text-3xl font-medium text-[#2E2925]"
                    style={{ fontFamily: 'var(--font-serif-story)' }}
                  >
                    Everything unwrapped!
                  </h2>
                  <p className="mt-2.5 text-sm sm:text-base text-[#645B53] leading-relaxed">
                    {config.finalMessage}
                  </p>
                  <p
                    className="mt-2 text-2xl text-[#9E5B5B]"
                    style={{ fontFamily: 'var(--font-handwritten)' }}
                  >
                    — {config.senderName}
                  </p>

                  <div className="mt-7 w-full max-w-xs flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={handleMakeCopy}
                      className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34]"
                    >
                      Make One for Yourself
                    </button>
                    <button
                      type="button"
                      onClick={() => updateProg({ step: 'wrapped', revealedCount: 0 })}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] text-xs font-medium text-[#7B7167] hover:text-[#2E2925]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Re-wrap gift box</span>
                    </button>
                  </div>
                  <p className="mt-4 text-[11px] text-[#8C8278]">{PRIVACY_MESSAGE}</p>
                </motion.section>
              )}
            </AnimatePresence>
          )}
        </main>

        <WhiskerPageEnding className="max-w-3xl mx-auto px-5 sm:px-8 mt-4" />
      </div>
    </InlineEditorProvider>
  );
};
