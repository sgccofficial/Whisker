/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Eye, Home, Pencil } from 'lucide-react';
import {
  DEFAULT_EXPERIENCE,
  ExperienceConfig,
  ScrapbookPhoto,
  bakeDefaultsToProject,
  loadSavedExperience,
  saveExperience,
} from './data/experienceContent';
import {
  ExperienceFormatId,
  ExperienceTemplate,
  OccasionId,
} from './data/catalogue';
import { BEST_FRIEND_QUESTIONS_DECK, getDeckContentById } from './data/decks';
import {
  fetchSharedPageById,
  getSharedPageIdFromUrl,
} from './services/pageService';
import { WhiskerHome } from './components/WhiskerHome';
import { ExperienceCatalogue } from './components/ExperienceCatalogue';
import { DeckExperience } from './components/DeckExperience';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { WelcomeScene } from './components/WelcomeScene';
import { TrustQuestionScene } from './components/TrustQuestionScene';
import { YesSurpriseScene } from './components/YesSurpriseScene';
import { EnvelopeScene } from './components/EnvelopeScene';
import { ScrapbookCard } from './components/ScrapbookCard';
import { EndingScene } from './components/EndingScene';
import { PhotoLightbox } from './components/PhotoLightbox';
import { EditorMode, InlineEditorProvider } from './components/InlineEditorContext';

type AppView = 'home' | 'catalogue' | 'best-friend-card' | 'deck';
type JourneyStage = 'welcome' | 'question' | 'surprise' | 'card';
type SaveState = 'idle' | 'saving' | 'saved';

const IS_DEV = import.meta.env.DEV;

const SCENE_TABS: Array<{ id: JourneyStage | 'scrapbook'; label: string }> = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'question', label: 'Question' },
  { id: 'surprise', label: 'Surprise' },
  { id: 'card', label: 'Envelope' },
  { id: 'scrapbook', label: 'Scrapbook' },
];

export default function App() {
  // Preserve direct read-only shared links (?p=<id> or ?g=<id>)
  const [sharedPageId, setSharedPageId] = useState<string | null>(() =>
    getSharedPageIdFromUrl()
  );
  const [loadingShared, setLoadingShared] = useState<boolean>(() =>
    Boolean(getSharedPageIdFromUrl())
  );
  const [sharedNotFound, setSharedNotFound] = useState(false);
  const [sharedCardConfig, setSharedCardConfig] = useState<ExperienceConfig | null>(null);

  // Platform navigation state: opens on the Whisker home screen
  const [view, setView] = useState<AppView>('home');
  const [selectedFormat, setSelectedFormat] = useState<ExperienceFormatId | 'all'>('all');
  const [selectedOccasion, setSelectedOccasion] = useState<OccasionId | 'all'>('all');
  const [activeDeckId, setActiveDeckId] = useState<string>(BEST_FRIEND_QUESTIONS_DECK.id);

  // Direct in-place editing mode for Best Friend Card ('edit' vs recipient 'preview')
  const [editorMode, setEditorMode] = useState<EditorMode>('edit');

  // Existing Best Friend Card experience state (preserved intact)
  const [cardConfig, setCardConfig] = useState<ExperienceConfig>(() =>
    loadSavedExperience()
  );
  const [stage, setStage] = useState<JourneyStage>('welcome');
  const [scrapbookRevealed, setScrapbookRevealed] = useState(false);
  const [nearEnding, setNearEnding] = useState(false);
  const [activePhoto, setActivePhoto] = useState<ScrapbookPhoto | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  const isReadOnlyShared = Boolean(sharedPageId);
  const effectiveEditorMode: EditorMode = isReadOnlyShared ? 'preview' : editorMode;
  const syncTimerRef = useRef<number | null>(null);
  const pendingConfigRef = useRef<ExperienceConfig | null>(null);

  // Load read-only shared Best Friend Card if ?p=<id> or ?g=<id> is in URL
  useEffect(() => {
    if (!sharedPageId) {
      setLoadingShared(false);
      setSharedNotFound(false);
      setSharedCardConfig(null);
      return;
    }

    let active = true;
    setLoadingShared(true);
    setSharedNotFound(false);

    fetchSharedPageById(sharedPageId)
      .then((found) => {
        if (!active) return;
        setLoadingShared(false);
        if (!found) {
          setSharedNotFound(true);
          return;
        }
        setSharedCardConfig(found.config);
        setView('best-friend-card');
        setStage('welcome');
        setScrapbookRevealed(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadingShared(false);
        setSharedNotFound(true);
      });

    return () => {
      active = false;
    };
  }, [sharedPageId]);

  // Watch browser navigation for shared URL changes
  useEffect(() => {
    const onPopState = () => {
      const nextShared = getSharedPageIdFromUrl();
      setSharedPageId(nextShared);
      if (!nextShared) {
        setSharedCardConfig(null);
        setView('home');
        setActivePhoto(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  // Quiet ambient stars when scrolling into the closing scene of Best Friend Card
  useEffect(() => {
    if (view !== 'best-friend-card' || !scrapbookRevealed) {
      setNearEnding(false);
      return;
    }
    const handleScroll = () => {
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      setNearEnding(docHeight - scrollBottom < 420);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [view, scrapbookRevealed]);

  // Fade out transient "Saved" indicator after a brief moment
  useEffect(() => {
    if (saveState !== 'saved') return;
    const t = window.setTimeout(() => setSaveState('idle'), 2000);
    return () => window.clearTimeout(t);
  }, [saveState]);

  const persistCardConfig = useCallback(async (nextConfig: ExperienceConfig) => {
    saveExperience(nextConfig);
    if (IS_DEV) {
      setSaveState('saving');
      const baked = await bakeDefaultsToProject(nextConfig);
      if (baked) {
        setCardConfig((current) => {
          const upgraded: ExperienceConfig = {
            ...current,
            photos: current.photos.map((photo, idx) => {
              const bakedPhoto = baked.photos[idx];
              if (
                photo.src === nextConfig.photos[idx]?.src &&
                photo.src.startsWith('data:image/') &&
                bakedPhoto?.src &&
                !bakedPhoto.src.startsWith('data:')
              ) {
                return { ...photo, src: bakedPhoto.src };
              }
              return photo;
            }),
          };
          saveExperience(upgraded);
          return upgraded;
        });
      }
    }
    setSaveState('saved');
  }, []);

  const flushPendingCardSave = useCallback(() => {
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    if (pendingConfigRef.current) {
      const toSave = pendingConfigRef.current;
      pendingConfigRef.current = null;
      persistCardConfig(toSave);
    }
  }, [persistCardConfig]);

  const scheduleCardSave = useCallback(
    (nextConfig: ExperienceConfig) => {
      saveExperience(nextConfig);
      pendingConfigRef.current = nextConfig;
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
      setSaveState('saving');
      syncTimerRef.current = window.setTimeout(() => {
        const toSave = pendingConfigRef.current;
        pendingConfigRef.current = null;
        if (toSave) {
          persistCardConfig(toSave);
        }
      }, 650);
    },
    [persistCardConfig]
  );

  const handlePatchCardConfig = useCallback(
    (patch: Partial<ExperienceConfig>) => {
      if (isReadOnlyShared) return;
      setCardConfig((prev) => {
        const next: ExperienceConfig = { ...prev, ...patch };
        scheduleCardSave(next);
        return next;
      });
    },
    [isReadOnlyShared, scheduleCardSave]
  );

  const handleUpdatePhoto = useCallback(
    (id: string, patch: Partial<ScrapbookPhoto>) => {
      if (isReadOnlyShared) return;
      setCardConfig((prev) => {
        const next: ExperienceConfig = {
          ...prev,
          photos: prev.photos.map((photo) =>
            photo.id === id ? { ...photo, ...patch } : photo
          ),
        };
        scheduleCardSave(next);
        return next;
      });
    },
    [isReadOnlyShared, scheduleCardSave]
  );

  const handleSwitchEditorMode = useCallback(
    (nextMode: EditorMode) => {
      if (nextMode === 'preview') {
        flushPendingCardSave();
      }
      setEditorMode(nextMode);
    },
    [flushPendingCardSave]
  );

  const handleJumpScene = useCallback(
    (target: JourneyStage | 'scrapbook') => {
      flushPendingCardSave();
      setActivePhoto(null);
      if (target === 'scrapbook') {
        setStage('card');
        setScrapbookRevealed(true);
        window.setTimeout(() => {
          const el = document.getElementById('scrapbook-start');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 120);
        return;
      }
      setStage(target);
      if (target !== 'card') {
        setScrapbookRevealed(false);
      }
      window.scrollTo({ top: 0 });
    },
    [flushPendingCardSave]
  );

  // Platform navigation handlers
  const handleGoHome = useCallback(() => {
    flushPendingCardSave();
    setActivePhoto(null);
    setScrapbookRevealed(false);
    setNearEnding(false);
    setView('home');
    window.scrollTo({ top: 0 });
  }, [flushPendingCardSave]);

  const handleOpenCatalogue = useCallback(
    (format: ExperienceFormatId | 'all' = 'all', occasion: OccasionId | 'all' = 'all') => {
      flushPendingCardSave();
      setActivePhoto(null);
      setSelectedFormat(format);
      setSelectedOccasion(occasion);
      setView('catalogue');
      window.scrollTo({ top: 0 });
    },
    [flushPendingCardSave]
  );

  const handleBackToCatalogue = useCallback(() => {
    flushPendingCardSave();
    setActivePhoto(null);
    setScrapbookRevealed(false);
    setNearEnding(false);
    setView('catalogue');
    window.scrollTo({ top: 0 });
  }, [flushPendingCardSave]);

  const handleLaunchTemplate = useCallback((template: ExperienceTemplate) => {
    if (template.availability !== 'available' || !template.runtimeTarget) return;

    if (template.runtimeTarget.kind === 'best-friend-card') {
      setSelectedFormat('cards');
      setStage('welcome');
      setScrapbookRevealed(false);
      setNearEnding(false);
      setActivePhoto(null);
      setEditorMode('edit');
      setSaveState('idle');
      setView('best-friend-card');
      window.scrollTo({ top: 0 });
      return;
    }

    if (template.runtimeTarget.kind === 'deck') {
      setSelectedFormat('decks');
      setActiveDeckId(template.runtimeTarget.deckId);
      setView('deck');
      window.scrollTo({ top: 0 });
    }
  }, []);

  const handleRevealScrapbook = useCallback(() => {
    setScrapbookRevealed(true);
    window.setTimeout(() => {
      const el = document.getElementById('scrapbook-start');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
  }, []);

  const handleReplayCard = useCallback(() => {
    setActivePhoto(null);
    setScrapbookRevealed(false);
    setNearEnding(false);
    setStage('welcome');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Shared read-only link loading / not found states
  if (isReadOnlyShared && loadingShared) {
    return (
      <main className="min-h-[100dvh] w-full flex items-center justify-center bg-[#FBF8F1] text-[#2E2925] px-6">
        <p
          className="text-lg text-[#7B7167]"
          style={{ fontFamily: 'var(--font-serif-story)' }}
        >
          Opening something made for you...
        </p>
      </main>
    );
  }

  if (isReadOnlyShared && sharedNotFound) {
    return (
      <main className="min-h-[100dvh] w-full flex items-center justify-center bg-[#FBF8F1] text-[#2E2925] px-6">
        <div className="max-w-md w-full rounded-2xl paper-card p-8 text-center space-y-4">
          <h1
            className="text-2xl font-medium text-[#2E2925]"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            We couldn&apos;t find this experience
          </h1>
          <p className="text-sm text-[#6B6158] leading-relaxed">
            This link may be incomplete or the experience may have been removed.
          </p>
          <a
            href={window.location.pathname}
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
          >
            Go to Whisker
          </a>
        </div>
      </main>
    );
  }

  // 1. Whisker Home Screen
  if (!isReadOnlyShared && view === 'home') {
    return (
      <WhiskerHome
        onSelectFormat={(format) => handleOpenCatalogue(format, 'all')}
        onSelectOccasion={(occasion) => handleOpenCatalogue('all', occasion)}
        onOpenCatalogue={() => handleOpenCatalogue('all', 'all')}
        onLaunchTemplate={handleLaunchTemplate}
      />
    );
  }

  // 2. Experience Catalogue
  if (!isReadOnlyShared && view === 'catalogue') {
    return (
      <ExperienceCatalogue
        selectedFormat={selectedFormat}
        selectedOccasion={selectedOccasion}
        onChangeFormat={setSelectedFormat}
        onChangeOccasion={setSelectedOccasion}
        onBackHome={handleGoHome}
        onLaunchTemplate={handleLaunchTemplate}
      />
    );
  }

  // 3. Reusable Interactive Deck Experience (with direct in-place editing)
  if (!isReadOnlyShared && view === 'deck') {
    const activeDeck = getDeckContentById(activeDeckId) ?? BEST_FRIEND_QUESTIONS_DECK;
    return (
      <DeckExperience
        deck={activeDeck}
        onBackToCatalogue={handleBackToCatalogue}
        onBackHome={handleGoHome}
      />
    );
  }

  // 4. Existing Best Friend Card Experience — Directly Editable In-Place
  const config = isReadOnlyShared ? (sharedCardConfig ?? DEFAULT_EXPERIENCE) : cardConfig;
  const activeSceneTab: JourneyStage | 'scrapbook' =
    stage === 'card' && scrapbookRevealed ? 'scrapbook' : stage;

  return (
    <InlineEditorProvider mode={effectiveEditorMode}>
      <main className="relative min-h-[100dvh] w-full overflow-x-clip bg-[#FBF8F1] text-[#2E2925]">
        {/* Soft warm paper backdrop with gentle drifting elements & tappable stars */}
        <AmbientBackdrop
          quiet={nearEnding}
          hideStars={Boolean(activePhoto) || effectiveEditorMode === 'edit'}
        />

        {/* Lightweight Floating Mode & Navigation Layer (hidden on recipient shared links) */}
        {!isReadOnlyShared && (
          <div className="fixed top-3 left-3 right-3 z-40 flex flex-col items-center gap-2 pointer-events-none">
            <div className="w-full max-w-5xl flex items-center justify-between gap-2">
              {/* Left: Back to Catalogue & Home */}
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  onClick={handleBackToCatalogue}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full bg-[#FFFDF8]/92 backdrop-blur-sm border border-[#2E2925]/10 text-xs font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#FFFDF8] transition-colors whitespace-nowrap shadow-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Catalogue</span>
                </button>

                <button
                  type="button"
                  onClick={handleGoHome}
                  aria-label="Back to Whisker home"
                  className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full bg-[#FFFDF8]/92 backdrop-blur-sm border border-[#2E2925]/10 text-[#5C534B] hover:text-[#2E2925] hover:bg-[#FFFDF8] transition-colors shadow-xs"
                >
                  <Home className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Center: Clear Edit | Preview Mode Toggle */}
              <div className="pointer-events-auto flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Editor mode"
                  className="inline-flex items-center p-1 rounded-full bg-[#FFFDF8]/95 backdrop-blur-sm border border-[#2E2925]/12 shadow-sm"
                >
                  <button
                    type="button"
                    aria-pressed={effectiveEditorMode === 'edit'}
                    onClick={() => handleSwitchEditorMode('edit')}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                      effectiveEditorMode === 'edit'
                        ? 'bg-[#2E2925] text-[#FFFDF8]'
                        : 'text-[#5C534B] hover:text-[#2E2925]'
                    }`}
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={effectiveEditorMode === 'preview'}
                    onClick={() => handleSwitchEditorMode('preview')}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                      effectiveEditorMode === 'preview'
                        ? 'bg-[#2E2925] text-[#FFFDF8]'
                        : 'text-[#5C534B] hover:text-[#2E2925]'
                    }`}
                  >
                    <Eye className="w-3 h-3" aria-hidden="true" />
                    <span>Preview</span>
                  </button>
                </div>
              </div>

              {/* Right: Subtle live save feedback (balanced width for center alignment) */}
              <div className="min-w-[72px] sm:min-w-[110px] flex justify-end pointer-events-auto">
                {effectiveEditorMode === 'edit' && saveState !== 'idle' && (
                  <span
                    role="status"
                    className="inline-flex items-center min-h-[34px] px-3 rounded-full bg-[#FFFDF8]/90 backdrop-blur-sm border border-[#2E2925]/8 text-[11px] text-[#645B53] whitespace-nowrap"
                  >
                    {saveState === 'saving' ? 'Saving…' : 'Saved'}
                  </span>
                )}
              </div>
            </div>

            {/* Edit-Mode Only: Quiet Scene Switcher so creators can jump directly to any scene */}
            {effectiveEditorMode === 'edit' && (
              <nav
                aria-label="Jump to scene to edit"
                className="pointer-events-auto max-w-full overflow-x-auto flex items-center gap-1 p-1 rounded-full bg-[#FFFDF8]/92 backdrop-blur-sm border border-[#2E2925]/10 shadow-xs"
              >
                {SCENE_TABS.map((tab) => {
                  const isActive = activeSceneTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleJumpScene(tab.id)}
                      aria-current={isActive ? 'step' : undefined}
                      className={`min-h-[32px] px-3 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#EFE7DA] text-[#2E2925]'
                          : 'text-[#645B53] hover:text-[#2E2925]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
        )}

        {/* Background-blended brand mark continuing gently across all screens (hidden behind Edit toolbar to avoid overlap) */}
        {effectiveEditorMode === 'preview' && (
          <div
            aria-label="whisker."
            className="fixed top-16 left-1/2 -translate-x-1/2 z-[1] pointer-events-none select-none"
          >
            <span
              className="text-lg sm:text-xl font-semibold tracking-[-0.025em] text-[#7D7267]/50"
              style={{ fontFamily: 'var(--font-brand)' }}
            >
              whisker.
            </span>
          </div>
        )}

        {/* Continuous Whisker interactive experience — same components in both Edit & Preview */}
        <div className={effectiveEditorMode === 'edit' ? 'pt-12' : ''}>
          <AnimatePresence mode="wait">
            {stage === 'welcome' && (
              <WelcomeScene
                key="stage-welcome"
                config={config}
                onPatchConfig={handlePatchCardConfig}
                onEnter={() => setStage('question')}
              />
            )}

            {stage === 'question' && (
              <TrustQuestionScene
                key="stage-question"
                config={config}
                onPatchConfig={handlePatchCardConfig}
                onYes={() => setStage('surprise')}
              />
            )}

            {stage === 'surprise' && (
              <YesSurpriseScene
                key="stage-surprise"
                config={config}
                onPatchConfig={handlePatchCardConfig}
                onOpenGift={() => {
                  setStage('card');
                  window.scrollTo({ top: 0 });
                }}
              />
            )}

            {stage === 'card' && (
              <motion.div
                key="stage-card"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55 }}
                className="relative z-10 w-full"
              >
                {/* Scene 05: Envelope opening into the first letter card */}
                <EnvelopeScene
                  config={config}
                  isScrapbookRevealed={scrapbookRevealed}
                  onPatchConfig={handlePatchCardConfig}
                  onRevealScrapbook={handleRevealScrapbook}
                />

                {/* Scene 06 & 07: The Scrapbook Memories + The Quiet Ending */}
                {scrapbookRevealed && (
                  <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <ScrapbookCard
                      config={config}
                      onSelectPhoto={(photo) => setActivePhoto(photo)}
                      onPatchConfig={handlePatchCardConfig}
                      onUpdatePhoto={handleUpdatePhoto}
                    />

                    <EndingScene
                      config={config}
                      onPatchConfig={handlePatchCardConfig}
                      onReplay={handleReplayCard}
                      onBackHome={!isReadOnlyShared ? handleGoHome : undefined}
                    />
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Enlarged Polaroid Lightbox */}
        <PhotoLightbox
          photo={activePhoto}
          onClose={() => setActivePhoto(null)}
        />
      </main>
    </InlineEditorProvider>
  );
}
