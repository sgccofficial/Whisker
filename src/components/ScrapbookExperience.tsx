import React, { useState, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ScrapbookMemoryPage } from '../data/scrapbooks';
import {
  SavedScrapbookConfig,
  ScrapbookProgress,
  createFreshScrapbookInstance,
  loadScrapbookConfig,
  loadScrapbookProgress,
  saveScrapbookConfig,
  saveScrapbookProgress,
} from '../data/scrapbookStorage';
import { getWhiskerPalette, TapeTone } from '../data/palettes';
import { moveItem } from '../data/instanceStorage';
import { EditorMode, InlineEditorProvider } from './InlineEditorContext';
import { useBackHandler } from '../utils/backNavigation';
import { EditableText, TapeTonePicker } from './InlineEditable';
import { useExperienceHistory } from '../hooks/useExperienceHistory';
import { ExperienceChrome, PRIVACY_MESSAGE, SimplePopover } from './ExperienceChrome';
import { MochiCharacter } from './Characters';
import { WhiskerPageEnding } from './WhiskerPageEnding';
import { WalletReorderSheet } from './WalletReorderSheet';

interface ScrapbookExperienceProps {
  storageId: string;
  isFreshCopy?: boolean;
  readOnlyRecipient?: boolean;
  initialConfigOverride?: SavedScrapbookConfig;
  onPersistConfig?: (next: SavedScrapbookConfig) => void;
  onUploadPhotoFile?: (file: File) => Promise<string | null>;
  shareButton?: React.ReactNode;
  onCreateOwnCopy: (newInstanceId: string) => void;
  onBackToCatalogue: () => void;
}

function readAndShrinkImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new window.Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maxDim = 920;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const ScrapbookExperience: React.FC<ScrapbookExperienceProps> = ({
  storageId,
  isFreshCopy = false,
  readOnlyRecipient = false,
  initialConfigOverride,
  onPersistConfig,
  onUploadPhotoFile,
  shareButton,
  onCreateOwnCopy,
  onBackToCatalogue,
}) => {
  const [mode, setMode] = useState<EditorMode>(
    readOnlyRecipient ? 'preview' : isFreshCopy ? 'edit' : 'preview'
  );
  const [initialConfig] = useState<SavedScrapbookConfig>(
    () => initialConfigOverride ?? loadScrapbookConfig(storageId)
  );
  const [progress, setProgress] = useState<ScrapbookProgress>(() =>
    readOnlyRecipient ? { currentPage: 0, finished: false } : loadScrapbookProgress(storageId)
  );
  const [activeIdx, setActiveIdx] = useState<number>(() =>
    Math.min(progress.currentPage, Math.max(0, initialConfig.pages.length - 1))
  );
  const [slideDir, setSlideDir] = useState(1);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const persistConfig = useCallback(
    (next: SavedScrapbookConfig) => {
      if (readOnlyRecipient) return;
      saveScrapbookConfig(storageId, next);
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
  } = useExperienceHistory<SavedScrapbookConfig>(`scrapbook:${storageId}`, initialConfig, {
    enabled: !readOnlyRecipient,
    onPersist: persistConfig,
  });

  const safeIdx = Math.min(activeIdx, Math.max(0, config.pages.length - 1));
  const page = config.pages[safeIdx];
  const palette = getWhiskerPalette(page?.tone ?? 'cream');

  const updateProg = (next: ScrapbookProgress) => {
    setProgress(next);
    saveScrapbookProgress(storageId, next);
  };

  const patchPage = (idx: number, patch: Partial<ScrapbookMemoryPage>, groupKey?: string) => {
    updateConfig(
      (prev) => ({
        ...prev,
        pages: prev.pages.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
      }),
      { groupKey }
    );
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !page) return;
    setUploadingPhoto(true);
    try {
      if (onUploadPhotoFile) {
        const uploadedUrl = await onUploadPhotoFile(file);
        if (uploadedUrl) {
          patchPage(safeIdx, { photoSrc: uploadedUrl, photoAlt: page.title || 'Uploaded memory' });
          return;
        }
      }
      const dataUrl = await readAndShrinkImage(file);
      patchPage(safeIdx, { photoSrc: dataUrl, photoAlt: page.title || 'Uploaded memory' });
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleAddPage = () => {
    const newPage: ScrapbookMemoryPage = {
      id: `mem-${Date.now().toString(36)}`,
      dateLabel: `Chapter ${String(config.pages.length + 1).padStart(2, '0')}`,
      title: 'A new memory page',
      photoSrc: '',
      photoAlt: 'Scrapbook memory photo',
      caption: 'Add a photo and tell the story behind this moment.',
      marginNote: 'write a tiny note here',
      tone: 'cream',
    };
    updateConfig((prev) => ({ ...prev, pages: [...prev.pages, newPage] }));
    setSlideDir(1);
    setActiveIdx(config.pages.length);
  };

  const handleRemovePage = () => {
    if (config.pages.length <= 1) return;
    updateConfig((prev) => ({
      ...prev,
      pages: prev.pages.filter((_, i) => i !== safeIdx),
    }));
    setActiveIdx((i) => Math.max(0, Math.min(i, config.pages.length - 2)));
  };

  const handleMovePage = (delta: -1 | 1) => {
    const to = safeIdx + delta;
    if (to < 0 || to >= config.pages.length) return;
    updateConfig((prev) => ({
      ...prev,
      pages: moveItem(prev.pages, safeIdx, to),
    }));
    setActiveIdx(to);
  };

  const handlePrev = () => {
    if (safeIdx > 0) {
      setSlideDir(-1);
      const next = safeIdx - 1;
      setActiveIdx(next);
      updateProg({ currentPage: next, finished: false });
    }
  };

  const handleNext = () => {
    if (safeIdx < config.pages.length - 1) {
      setSlideDir(1);
      const next = safeIdx + 1;
      setActiveIdx(next);
      updateProg({ currentPage: next, finished: false });
    } else if (mode === 'preview') {
      updateProg({ currentPage: safeIdx, finished: true });
    }
  };

  const handleMakeCopy = () => {
    const newId = createFreshScrapbookInstance();
    onCreateOwnCopy(newId);
  };

  const handleTopBack = (): boolean => {
    if (reorderOpen) {
      setReorderOpen(false);
      return true;
    }
    if (progress.finished) {
      const last = Math.max(0, config.pages.length - 1);
      setActiveIdx(last);
      updateProg({ currentPage: last, finished: false });
      return true;
    }
    if (safeIdx > 0) {
      const prev = safeIdx - 1;
      setSlideDir(-1);
      setActiveIdx(prev);
      updateProg({ currentPage: prev, finished: false });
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
            if (next === 'edit' && progress.finished) {
              updateProg({ ...progress, finished: false });
            }
          }}
          onBack={handleTopBack}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          readOnly={readOnlyRecipient}
          rightSlot={shareButton}
        />

        <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-5 sm:px-8 py-8 sm:py-10 flex flex-col items-center">
          {/* Header — directly editable via EditableText in Edit mode */}
          <div className="text-center max-w-xl w-full mb-7 space-y-1">
            <EditableText
              id="sb-eyebrow"
              as="p"
              label="Label"
              placeholder="Add a short label"
              maxLength={60}
              value={config.eyebrow}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, eyebrow: next }), {
                  groupKey: 'sb-eyebrow',
                })
              }
              className="text-xl text-[#8C8278] text-center"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            />
            <EditableText
              id="sb-title"
              as="h1"
              label="Scrapbook title"
              maxLength={120}
              value={config.title}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, title: next }), {
                  groupKey: 'sb-title',
                })
              }
              className="text-3xl sm:text-4xl font-medium tracking-tight text-center"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            />
            <EditableText
              id="sb-subtitle"
              as="p"
              label="Introduction"
              placeholder="Add a short introduction"
              maxLength={220}
              value={config.subtitle}
              onChange={(next) =>
                updateConfig((prev) => ({ ...prev, subtitle: next }), {
                  groupKey: 'sb-sub',
                })
              }
              className="mt-1.5 text-sm sm:text-base text-[#645B53] text-center"
            />
          </div>

          {progress.finished && mode === 'preview' ? (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-md text-center flex flex-col items-center py-6"
            >
              <MochiCharacter mood="waving" size={112} className="mb-2" />
              <h2
                className="text-3xl font-medium text-[#2E2925]"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                That&apos;s the last page for now
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#645B53] leading-relaxed">
                {config.closingNote}
              </p>
              <div className="mt-7 w-full max-w-xs flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleMakeCopy}
                  className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                >
                  Make One for Yourself
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveIdx(0);
                    updateProg({ currentPage: 0, finished: false });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] text-xs font-medium text-[#7B7167] hover:text-[#2E2925]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Flip through from page 1</span>
                </button>
              </div>
              <p className="mt-4 text-[11px] text-[#8C8278]">
                {PRIVACY_MESSAGE}
              </p>
            </motion.section>
          ) : (
            page && (
              <div className="w-full max-w-xl">
                {/* Page indicator */}
                <div className="flex items-center justify-between text-xs text-[#7B7167] mb-3 px-1">
                  <span className="tabular-nums">
                    Page {String(safeIdx + 1).padStart(2, '0')} of{' '}
                    {String(config.pages.length).padStart(2, '0')}
                  </span>
                  {mode === 'edit' && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setPaletteOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-[11px] text-[#5C534B]"
                      >
                        <Palette className="w-3 h-3" aria-hidden="true" />
                        <span>{palette.label}</span>
                      </button>
                      {paletteOpen && (
                        <SimplePopover
                          onClose={() => setPaletteOpen(false)}
                          className="right-0 top-9 w-[280px] max-w-[calc(100vw-32px)]"
                        >
                          <TapeTonePicker
                            value={page.tone}
                            onChange={(tone: TapeTone) => patchPage(safeIdx, { tone })}
                          />
                        </SimplePopover>
                      )}
                    </div>
                  )}
                </div>

                {/* Scrapbook Spread Card */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.article
                    key={page.id}
                    initial={{ opacity: 0, x: slideDir * 28 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -slideDir * 28 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="relative rounded-2xl border polaroid-shadow p-5 sm:p-8"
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

                    {/* Date & Title */}
                    {mode === 'edit' ? (
                      <div className="mb-5">
                        <input
                          type="text"
                          value={page.dateLabel}
                          onChange={(e) =>
                            patchPage(safeIdx, { dateLabel: e.target.value }, `sb-date-${page.id}`)
                          }
                          aria-label="Date or chapter label"
                          className="w-full bg-transparent text-[11px] uppercase tracking-[0.12em] font-semibold border-b border-dashed border-[#2E2925]/20 pb-0.5 focus:outline-none"
                          style={{ color: palette.accent }}
                        />
                        <input
                          type="text"
                          value={page.title}
                          onChange={(e) =>
                            patchPage(safeIdx, { title: e.target.value }, `sb-ptitle-${page.id}`)
                          }
                          aria-label="Memory title"
                          className="mt-2 w-full bg-transparent text-2xl font-medium border-b border-dashed border-[#2E2925]/20 pb-1 focus:outline-none"
                          style={{
                            fontFamily: 'var(--font-serif-story)',
                            color: palette.text,
                          }}
                        />
                      </div>
                    ) : (
                      <div className="mb-5">
                        <p
                          className="text-[11px] uppercase tracking-[0.12em] font-semibold"
                          style={{ color: palette.accent }}
                        >
                          {page.dateLabel}
                        </p>
                        <h2
                          className="mt-1 text-2xl sm:text-[26px] font-medium leading-snug"
                          style={{
                            fontFamily: 'var(--font-serif-story)',
                            color: palette.text,
                          }}
                        >
                          {page.title}
                        </h2>
                      </div>
                    )}

                    {/* Taped Polaroid Photo */}
                    <div className="relative mx-auto max-w-md bg-[#FFFDF8] p-2.5 pb-6 rounded-[4px] border border-[#3A322C]/14 polaroid-shadow -rotate-[0.8deg]">
                      <span
                        aria-hidden="true"
                        className="washi-tape absolute -top-2.5 right-6 w-12 h-3.5 rounded-[2px] rotate-6"
                        style={{ backgroundColor: palette.tapeRgba }}
                      />
                      <div className="aspect-[4/3] w-full rounded-[2px] overflow-hidden bg-[#EFE8DC] flex items-center justify-center">
                        {page.photoSrc ? (
                          <img
                            src={page.photoSrc}
                            alt={page.photoAlt || page.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-[#8C8278] px-4 text-center">
                            <ImageIcon className="w-7 h-7 opacity-55" aria-hidden="true" />
                            <span className="text-xs">No photo yet</span>
                          </div>
                        )}
                      </div>

                      {/* Handwritten margin note below Polaroid */}
                      {mode === 'edit' ? (
                        <input
                          type="text"
                          value={page.marginNote}
                          onChange={(e) =>
                            patchPage(safeIdx, { marginNote: e.target.value }, `sb-mn-${page.id}`)
                          }
                          aria-label="Handwritten Polaroid note"
                          placeholder="Short handwritten note..."
                          className="mt-2.5 w-full bg-transparent text-center text-xl border-b border-dashed border-[#2E2925]/15 focus:outline-none"
                          style={{
                            fontFamily: 'var(--font-handwritten)',
                            color: palette.text,
                          }}
                        />
                      ) : (
                        page.marginNote && (
                          <p
                            className="mt-2.5 text-center text-xl leading-tight"
                            style={{
                              fontFamily: 'var(--font-handwritten)',
                              color: palette.text,
                            }}
                          >
                            {page.marginNote}
                          </p>
                        )
                      )}
                    </div>

                    {/* Edit photo controls */}
                    {mode === 'edit' && (
                      <div className="mt-4 flex flex-col sm:flex-row items-center gap-2.5 justify-center">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadPhoto}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[#FFFDF8] border border-[#2E2925]/15 text-xs font-medium text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-60"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {uploadingPhoto
                              ? 'Uploading…'
                              : page.photoSrc
                                ? 'Replace photo'
                                : 'Upload photo'}
                          </span>
                        </button>
                        <input
                          type="url"
                          value={page.photoSrc.startsWith('data:') ? '' : page.photoSrc}
                          onChange={(e) => patchPage(safeIdx, { photoSrc: e.target.value })}
                          placeholder="...or paste image URL"
                          aria-label="Photo URL"
                          className="w-full sm:w-52 min-h-[38px] px-3 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-xs text-[#2E2925] focus:outline-none"
                        />
                      </div>
                    )}

                    {/* Caption */}
                    <div className="mt-6 pt-4 border-t" style={{ borderColor: palette.border }}>
                      {mode === 'edit' ? (
                        <textarea
                          value={page.caption}
                          onChange={(e) =>
                            patchPage(safeIdx, { caption: e.target.value }, `sb-cap-${page.id}`)
                          }
                          rows={3}
                          aria-label="Memory caption"
                          placeholder="Write the story behind this memory..."
                          className="w-full bg-transparent text-sm sm:text-base leading-relaxed focus:outline-none resize-y"
                          style={{ color: palette.text }}
                        />
                      ) : (
                        <p
                          className="text-sm sm:text-base leading-relaxed text-center max-w-md mx-auto"
                          style={{ color: palette.text }}
                        >
                          {page.caption}
                        </p>
                      )}
                    </div>
                  </motion.article>
                </AnimatePresence>

                {/* Edit page actions + directly editable closing message */}
                {mode === 'edit' && (
                  <>
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-[#5C534B]">
                      <button
                        type="button"
                        onClick={handleAddPage}
                        className="inline-flex items-center gap-1.5 py-1.5 hover:text-[#2E2925]"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add page</span>
                      </button>
                      {config.pages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setReorderOpen(true)}
                          className="inline-flex items-center gap-1.5 py-1.5 hover:text-[#2E2925]"
                        >
                          <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reorder</span>
                        </button>
                      )}
                      {config.pages.length > 1 && (
                        <button
                          type="button"
                          onClick={handleRemovePage}
                          className="inline-flex items-center gap-1.5 py-1.5 text-[#9E5B5B] hover:text-[#7D3E3E]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove page</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-8 w-full max-w-md text-center pt-5 border-t border-[#2E2925]/10 space-y-1.5">
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#8C8278]">
                        Closing note
                      </p>
                      <EditableText
                        id="sb-closing-note"
                        as="p"
                        multiline
                        label="Closing message"
                        placeholder="Add a closing message"
                        maxLength={280}
                        value={config.closingNote}
                        onChange={(next) =>
                          updateConfig((prev) => ({ ...prev, closingNote: next }), {
                            groupKey: 'sb-closing',
                          })
                        }
                        className="text-sm sm:text-base text-[#645B53] leading-relaxed text-center"
                      />
                    </div>
                  </>
                )}
                <WalletReorderSheet
                  open={reorderOpen}
                  title="Reorder"
                  items={config.pages.map((p, i) => ({
                    id: p.id,
                    kicker: p.dateLabel || `Page ${String(i + 1).padStart(2, '0')}`,
                    title: p.title || 'Untitled memory',
                    secondary: p.caption,
                    tone: p.tone,
                    thumbnailSrc: p.photoSrc || undefined,
                  }))}
                  activeItemId={page?.id}
                  onCancel={() => setReorderOpen(false)}
                  onDone={(orderedIds) => {
                    const currentId = page?.id;
                    updateConfig((prev) => {
                      const map = new Map(prev.pages.map((p) => [p.id, p]));
                      const nextPages = orderedIds
                        .map((id) => map.get(id))
                        .filter((p): p is ScrapbookMemoryPage => Boolean(p));
                      return nextPages.length === prev.pages.length
                        ? { ...prev, pages: nextPages }
                        : prev;
                    });
                    if (currentId) {
                      const nextIdx = orderedIds.indexOf(currentId);
                      if (nextIdx >= 0) setActiveIdx(nextIdx);
                    }
                    setReorderOpen(false);
                  }}
                />

                {/* Navigation */}
                <div className="mt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={safeIdx === 0}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] disabled:opacity-35 hover:bg-[#F4EFE4] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={mode === 'edit' && safeIdx >= config.pages.length - 1}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium disabled:opacity-35 hover:bg-[#413A34] transition-colors"
                  >
                    <span>
                      {safeIdx < config.pages.length - 1 ? 'Next page' : 'Finish scrapbook'}
                    </span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )
          )}
        </main>

        <WhiskerPageEnding className="max-w-3xl mx-auto px-5 sm:px-8 mt-4" />
      </div>
    </InlineEditorProvider>
  );
};
