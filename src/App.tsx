/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Eye, Pencil } from 'lucide-react';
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
import { PersonalSpace } from './components/PersonalSpace';
import { DeckExperience } from './components/DeckExperience';
import { QuizExperience } from './components/QuizExperience';
import { OpenWhenExperience } from './components/OpenWhenExperience';
import { LetterForYouExperience } from './components/LetterForYouExperience';
import { ScrapbookExperience } from './components/ScrapbookExperience';
import { ReasonsExperience } from './components/ReasonsExperience';
import { GiftBoxExperience } from './components/GiftBoxExperience';
import { OccasionCardExperience } from './components/OccasionCardExperience';
import { getQuizTemplateById, HOW_WELL_DO_YOU_KNOW_ME_QUIZ } from './data/quizzes';
import { OccasionCardId, isOccasionCardId } from './data/occasionCards';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { WelcomeScene } from './components/WelcomeScene';
import { TrustQuestionScene } from './components/TrustQuestionScene';
import { YesSurpriseScene } from './components/YesSurpriseScene';
import { EnvelopeScene } from './components/EnvelopeScene';
import { ScrapbookCard } from './components/ScrapbookCard';
import { EndingScene } from './components/EndingScene';
import { PhotoLightbox } from './components/PhotoLightbox';
import { EditorMode, InlineEditorProvider } from './components/InlineEditorContext';
import { WhiskerPageEnding } from './components/WhiskerPageEnding';
import { UndoRedoControls } from './components/UndoRedoControls';
import { useExperienceHistory } from './hooks/useExperienceHistory';

type AppView =
  | 'home'
  | 'catalogue'
  | 'account'
  | 'best-friend-card'
  | 'occasion-card'
  | 'deck'
  | 'quiz'
  | 'open-when'
  | 'letter-for-you'
  | 'scrapbook'
  | 'reasons'
  | 'gift-box';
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
  const [activeDeckStorageId, setActiveDeckStorageId] = useState<string>(
    BEST_FRIEND_QUESTIONS_DECK.id
  );
  const [isFreshDeckCopy, setIsFreshDeckCopy] = useState(false);
  const [deckLaunchCount, setDeckLaunchCount] = useState(0);
  const [activeExpId, setActiveExpId] = useState<string>('');
  const [activeExpStorageId, setActiveExpStorageId] = useState<string>('');
  const [isFreshExpCopy, setIsFreshExpCopy] = useState(false);

  // Direct in-place editing mode for Best Friend Card ('preview' by default, switchable to 'edit')
  const [editorMode, setEditorMode] = useState<EditorMode>('preview');

  // Existing Best Friend Card experience state with isolated Undo/Redo history
  const [stage, setStage] = useState<JourneyStage>('welcome');
  const [scrapbookRevealed, setScrapbookRevealed] = useState(false);
  const [nearEnding, setNearEnding] = useState(false);
  const [activePhoto, setActivePhoto] = useState<ScrapbookPhoto | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  const isReadOnlyShared = Boolean(sharedPageId);
  const effectiveEditorMode: EditorMode = isReadOnlyShared ? 'preview' : editorMode;
  const syncTimerRef = useRef<number | null>(null);
  const pendingConfigRef = useRef<ExperienceConfig | null>(null);
  const scheduleCardSaveRef = useRef<(nextConfig: ExperienceConfig) => void>(() => {});
  const replacePresentInPlaceRef = useRef<
    (updater: (prev: ExperienceConfig) => ExperienceConfig) => void
  >(() => {});

  const [initialCardConfig] = useState<ExperienceConfig>(() => loadSavedExperience());

  const {
    state: cardConfig,
    canUndo: canUndoCard,
    canRedo: canRedoCard,
    updateState: updateCardHistory,
    undo: undoCard,
    redo: redoCard,
    commitGroup: commitCardHistoryGroup,
    resetHistory: resetCardHistory,
    replacePresentInPlace: replaceCardPresentInPlace,
  } = useExperienceHistory<ExperienceConfig>('best-friend-card', initialCardConfig, {
    enabled: !isReadOnlyShared,
    onPersist: (nextConfig) => {
      scheduleCardSaveRef.current(nextConfig);
    },
  });
  replacePresentInPlaceRef.current = replaceCardPresentInPlace;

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
        replacePresentInPlaceRef.current((current) => {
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
  scheduleCardSaveRef.current = scheduleCardSave;

  const DISCRETE_CONFIG_KEYS = new Set<string>([
    'envelopeSealTone',
    'envelopeSealSymbol',
    'reflectionTapeTone',
    'textAlignOverrides',
  ]);

  const handlePatchCardConfig = useCallback(
    (patch: Partial<ExperienceConfig>) => {
      if (isReadOnlyShared) return;
      const keys = Object.keys(patch).sort();
      const isDiscrete = keys.every((k) => DISCRETE_CONFIG_KEYS.has(k));
      const groupKey = isDiscrete ? undefined : `patch:${keys.join(',')}`;
      updateCardHistory((prev) => ({ ...prev, ...patch }), { groupKey });
    },
    [isReadOnlyShared, updateCardHistory]
  );

  const handleUpdatePhoto = useCallback(
    (id: string, patch: Partial<ScrapbookPhoto>) => {
      if (isReadOnlyShared) return;
      const keys = Object.keys(patch).sort();
      const isDiscrete = keys.some(
        (k) => k === 'src' || k === 'aspect' || k === 'tape'
      );
      const groupKey = isDiscrete ? undefined : `photo:${id}:${keys.join(',')}`;
      updateCardHistory(
        (prev) => ({
          ...prev,
          photos: prev.photos.map((photo) =>
            photo.id === id ? { ...photo, ...patch } : photo
          ),
        }),
        { groupKey }
      );
    },
    [isReadOnlyShared, updateCardHistory]
  );

  const handleUndoCard = useCallback(() => {
    if (isReadOnlyShared) return;
    undoCard();
  }, [isReadOnlyShared, undoCard]);

  const handleRedoCard = useCallback(() => {
    if (isReadOnlyShared) return;
    redoCard();
  }, [isReadOnlyShared, redoCard]);

  useEffect(() => {
    if (
      isReadOnlyShared ||
      view !== 'best-friend-card' ||
      effectiveEditorMode !== 'edit'
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedoCard();
        } else {
          handleUndoCard();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedoCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isReadOnlyShared, view, effectiveEditorMode, handleUndoCard, handleRedoCard]);

  const handleSwitchEditorMode = useCallback(
    (nextMode: EditorMode) => {
      commitCardHistoryGroup();
      if (nextMode === 'preview') {
        flushPendingCardSave();
      }
      setEditorMode(nextMode);
    },
    [commitCardHistoryGroup, flushPendingCardSave]
  );

  const handleJumpScene = useCallback(
    (target: JourneyStage | 'scrapbook') => {
      commitCardHistoryGroup();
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
    [commitCardHistoryGroup, flushPendingCardSave]
  );

  // Platform navigation handlers
  const handleGoHome = useCallback(() => {
    commitCardHistoryGroup();
    flushPendingCardSave();
    setActivePhoto(null);
    setScrapbookRevealed(false);
    setNearEnding(false);
    setView('home');
    window.scrollTo({ top: 0 });
  }, [commitCardHistoryGroup, flushPendingCardSave]);

  const handleOpenCatalogue = useCallback(
    (format: ExperienceFormatId | 'all' = 'all', occasion: OccasionId | 'all' = 'all') => {
      commitCardHistoryGroup();
      flushPendingCardSave();
      setActivePhoto(null);
      setSelectedFormat(format);
      setSelectedOccasion(occasion);
      setView('catalogue');
      window.scrollTo({ top: 0 });
    },
    [commitCardHistoryGroup, flushPendingCardSave]
  );

  const handleBackToCatalogue = useCallback(() => {
    commitCardHistoryGroup();
    flushPendingCardSave();
    setActivePhoto(null);
    setScrapbookRevealed(false);
    setNearEnding(false);
    setView('catalogue');
    window.scrollTo({ top: 0 });
  }, [commitCardHistoryGroup, flushPendingCardSave]);

  const handleOpenAccount = useCallback(() => {
    commitCardHistoryGroup();
    flushPendingCardSave();
    setActivePhoto(null);
    setScrapbookRevealed(false);
    setNearEnding(false);
    setView('account');
    window.scrollTo({ top: 0 });
  }, [commitCardHistoryGroup, flushPendingCardSave]);

  const handleLaunchTemplate = useCallback(
    (template: ExperienceTemplate, deckStorageId?: string) => {
      if (template.availability !== 'available' || !template.runtimeTarget) return;

      if (template.runtimeTarget.kind === 'best-friend-card') {
        const freshSaved = loadSavedExperience();
        if (JSON.stringify(freshSaved) !== JSON.stringify(cardConfig)) {
          resetCardHistory(freshSaved);
        }
        setSelectedFormat('cards');
        setStage('welcome');
        setScrapbookRevealed(false);
        setNearEnding(false);
        setActivePhoto(null);
        setEditorMode('preview');
        setSaveState('idle');
        setView('best-friend-card');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'deck') {
        const targetDeckId = template.runtimeTarget.deckId;
        setSelectedFormat('decks');
        setActiveDeckId(targetDeckId);
        setActiveDeckStorageId(deckStorageId ?? targetDeckId);
        setIsFreshDeckCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('deck');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'quiz') {
        const targetId = template.runtimeTarget.quizId;
        setSelectedFormat('quizzes');
        setActiveExpId(targetId);
        setActiveExpStorageId(deckStorageId ?? targetId);
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('quiz');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'occasion-card') {
        const targetId = template.runtimeTarget.cardId;
        setSelectedFormat('cards');
        setActiveExpId(targetId);
        setActiveExpStorageId(deckStorageId ?? targetId);
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('occasion-card');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'open-when') {
        setSelectedFormat('letters');
        setActiveExpStorageId(deckStorageId ?? 'open-when');
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('open-when');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'letter-for-you') {
        setSelectedFormat('letters');
        setActiveExpStorageId(deckStorageId ?? 'a-letter-for-you');
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('letter-for-you');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'scrapbook') {
        setSelectedFormat('scrapbooks');
        setActiveExpStorageId(deckStorageId ?? 'our-memories');
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('scrapbook');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'reasons') {
        setSelectedFormat('surprises');
        setActiveExpStorageId(deckStorageId ?? 'reasons-why-youre-special');
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('reasons');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'gift-box') {
        setSelectedFormat('surprises');
        setActiveExpStorageId(deckStorageId ?? 'mystery-gift-box');
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('gift-box');
        window.scrollTo({ top: 0 });
      }
    },
    [cardConfig, resetCardHistory]
  );

  const handleCreateOwnDeckCopy = useCallback(
    (newInstanceId: string, templateDeckId: string) => {
      setSelectedFormat('decks');
      setActiveDeckId(templateDeckId);
      setActiveDeckStorageId(newInstanceId);
      setIsFreshDeckCopy(true);
      setDeckLaunchCount((count) => count + 1);
      setView('deck');
      window.scrollTo({ top: 0 });
    },
    []
  );

  const handleLaunchFreshCopy = useCallback(
    (
      nextView: AppView,
      format: ExperienceFormatId,
      newInstanceId: string,
      templateId = ''
    ) => {
      setSelectedFormat(format);
      if (templateId) setActiveExpId(templateId);
      setActiveExpStorageId(newInstanceId);
      setIsFreshExpCopy(true);
      setDeckLaunchCount((count) => count + 1);
      setView(nextView);
      window.scrollTo({ top: 0 });
    },
    []
  );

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
      <main className="relative min-h-[100dvh] w-full flex flex-col bg-[#FBF8F1] text-[#2E2925] px-6 pt-12">
        <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />
        <div className="relative z-10 my-auto max-w-md w-full mx-auto rounded-2xl paper-card p-8 text-center space-y-4">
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
        <WhiskerPageEnding className="max-w-md w-full mx-auto mt-16" />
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
        onOpenAccount={handleOpenAccount}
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
        onBackHome={handleGoHome}
        onLaunchTemplate={handleLaunchTemplate}
      />
    );
  }

  // 2b. Local-first Personal Space ("Your space")
  if (!isReadOnlyShared && view === 'account') {
    return (
      <PersonalSpace
        onBackHome={handleGoHome}
        onExploreCatalogue={() => handleOpenCatalogue('all', 'all')}
        onOpenTemplate={handleLaunchTemplate}
      />
    );
  }

  // 3. Reusable Interactive Deck Experience (with direct in-place editing)
  if (!isReadOnlyShared && view === 'deck') {
    const activeDeck = getDeckContentById(activeDeckId) ?? BEST_FRIEND_QUESTIONS_DECK;
    return (
      <DeckExperience
        key={`${activeDeckStorageId}-${deckLaunchCount}`}
        deck={activeDeck}
        storageDeckId={activeDeckStorageId}
        isFreshCopy={isFreshDeckCopy}
        onCreateOwnCopy={handleCreateOwnDeckCopy}
        onBackToCatalogue={handleBackToCatalogue}
        onBackHome={handleGoHome}
      />
    );
  }

  // 3b. Quizzes
  if (!isReadOnlyShared && view === 'quiz') {
    const activeQuiz = getQuizTemplateById(activeExpId) ?? HOW_WELL_DO_YOU_KNOW_ME_QUIZ;
    return (
      <QuizExperience
        key={`${activeExpStorageId}-${deckLaunchCount}`}
        template={activeQuiz}
        storageId={activeExpStorageId || activeQuiz.id}
        isFreshCopy={isFreshExpCopy}
        onCreateOwnCopy={(newId, tplId) => handleLaunchFreshCopy('quiz', 'quizzes', newId, tplId)}
        onBackToCatalogue={handleBackToCatalogue}
      />
    );
  }

  // 3c. Letters — Open When...
  if (!isReadOnlyShared && view === 'open-when') {
    return (
      <OpenWhenExperience
        key={`${activeExpStorageId}-${deckLaunchCount}`}
        storageId={activeExpStorageId || 'open-when'}
        isFreshCopy={isFreshExpCopy}
        onCreateOwnCopy={(newId) => handleLaunchFreshCopy('open-when', 'letters', newId)}
        onBackToCatalogue={handleBackToCatalogue}
      />
    );
  }

  // 3d. Letters — A Letter for You
  if (!isReadOnlyShared && view === 'letter-for-you') {
    return (
      <LetterForYouExperience
        key={`${activeExpStorageId}-${deckLaunchCount}`}
        storageId={activeExpStorageId || 'a-letter-for-you'}
        isFreshCopy={isFreshExpCopy}
        onCreateOwnCopy={(newId) => handleLaunchFreshCopy('letter-for-you', 'letters', newId)}
        onBackToCatalogue={handleBackToCatalogue}
      />
    );
  }

  // 3e. Scrapbooks — Our Memories
  if (!isReadOnlyShared && view === 'scrapbook') {
    return (
      <ScrapbookExperience
        key={`${activeExpStorageId}-${deckLaunchCount}`}
        storageId={activeExpStorageId || 'our-memories'}
        isFreshCopy={isFreshExpCopy}
        onCreateOwnCopy={(newId) => handleLaunchFreshCopy('scrapbook', 'scrapbooks', newId)}
        onBackToCatalogue={handleBackToCatalogue}
      />
    );
  }

  // 3f. Surprises — Reasons Why You're Special
  if (!isReadOnlyShared && view === 'reasons') {
    return (
      <ReasonsExperience
        key={`${activeExpStorageId}-${deckLaunchCount}`}
        storageId={activeExpStorageId || 'reasons-why-youre-special'}
        isFreshCopy={isFreshExpCopy}
        onCreateOwnCopy={(newId) => handleLaunchFreshCopy('reasons', 'surprises', newId)}
        onBackToCatalogue={handleBackToCatalogue}
      />
    );
  }

  // 3g. Surprises — Mystery Gift Box
  if (!isReadOnlyShared && view === 'gift-box') {
    return (
      <GiftBoxExperience
        key={`${activeExpStorageId}-${deckLaunchCount}`}
        storageId={activeExpStorageId || 'mystery-gift-box'}
        isFreshCopy={isFreshExpCopy}
        onCreateOwnCopy={(newId) => handleLaunchFreshCopy('gift-box', 'surprises', newId)}
        onBackToCatalogue={handleBackToCatalogue}
      />
    );
  }

  // 3h. Tailored Occasion Cards (6 unique interactive card templates)
  if (!isReadOnlyShared && view === 'occasion-card') {
    const safeCardId: OccasionCardId = isOccasionCardId(activeExpId)
      ? activeExpId
      : 'birthday-card';
    return (
      <OccasionCardExperience
        key={`${activeExpStorageId}-${deckLaunchCount}`}
        cardId={safeCardId}
        storageId={activeExpStorageId || safeCardId}
        isFreshCopy={isFreshExpCopy}
        onCreateOwnCopy={(newId, cId) => handleLaunchFreshCopy('occasion-card', 'cards', newId, cId)}
        onBackToCatalogue={handleBackToCatalogue}
      />
    );
  }

  // 4. Existing Best Friend Card Experience — Directly Editable In-Place
  const config = isReadOnlyShared ? (sharedCardConfig ?? DEFAULT_EXPERIENCE) : cardConfig;
  const activeSceneTab: JourneyStage | 'scrapbook' =
    stage === 'card' && scrapbookRevealed ? 'scrapbook' : stage;

  return (
    <InlineEditorProvider
      mode={effectiveEditorMode}
      onSelectionChange={commitCardHistoryGroup}
    >
      <main className="relative min-h-[100dvh] w-full flex flex-col overflow-x-clip bg-[#FBF8F1] text-[#2E2925]">
        {/* Soft warm paper backdrop with gentle drifting elements & tappable stars */}
        <AmbientBackdrop
          quiet={nearEnding}
          hideStars={Boolean(activePhoto) || effectiveEditorMode === 'edit'}
        />

        {/* Sticky Mode & Navigation Header (occupies real flow height so scenes centre cleanly below it) */}
        {!isReadOnlyShared && (
          <header
            data-editor-top-bar="true"
            className="sticky top-0 z-40 w-full bg-[#FBF8F1]/90 backdrop-blur-sm border-b border-[#2E2925]/8 px-3 sm:px-5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 flex flex-col items-center gap-2"
          >
            <div className="relative w-full max-w-5xl min-h-[44px] flex items-center justify-between gap-2">
              {/* Left: Arrow-only back button to Catalogue */}
              <button
                type="button"
                onClick={handleBackToCatalogue}
                aria-label="Back to catalogue"
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF8] border border-[#2E2925]/10 text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors shadow-2xs shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              {/* Center: Clear Edit | Preview Mode Toggle (true centred regardless of right status pill) */}
              <div className="absolute left-1/2 -translate-x-1/2 flex items-center">
                <div
                  role="group"
                  aria-label="Editor mode"
                  className="inline-flex items-center p-1 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 shadow-2xs"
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

              {/* Right: Edit-mode Undo/Redo controls & subtle desktop save feedback (hidden in Preview) */}
              <div className="min-w-[44px] flex justify-end items-center gap-2 shrink-0">
                {effectiveEditorMode === 'edit' && (
                  <>
                    {saveState !== 'idle' && (
                      <span
                        role="status"
                        className="hidden md:inline-flex items-center min-h-[34px] px-3 rounded-full bg-[#FFFDF8] border border-[#2E2925]/8 text-[11px] text-[#645B53] whitespace-nowrap"
                      >
                        {saveState === 'saving' ? 'Saving…' : 'Saved'}
                      </span>
                    )}
                    <UndoRedoControls
                      canUndo={canUndoCard}
                      canRedo={canRedoCard}
                      onUndo={handleUndoCard}
                      onRedo={handleRedoCard}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Edit-Mode Only: Quiet Scene Switcher so creators can jump directly to any scene */}
            {effectiveEditorMode === 'edit' && (
              <nav
                aria-label="Jump to scene to edit"
                className="max-w-full overflow-x-auto flex items-center gap-1 p-1 rounded-full bg-[#FFFDF8] border border-[#2E2925]/10 shadow-2xs"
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
          </header>
        )}

        {/* Centred understated brand watermark in Preview mode and shared recipient view */}
        {(effectiveEditorMode === 'preview' || isReadOnlyShared) && (
          <div
            aria-label="whisker."
            className={`relative z-10 w-full flex justify-center pointer-events-none select-none ${
              isReadOnlyShared
                ? 'pt-[max(1.25rem,env(safe-area-inset-top))] pb-1'
                : 'pt-3.5 pb-0.5'
            }`}
          >
            <span
              className="text-lg sm:text-xl font-semibold tracking-[-0.025em] text-[#7D7267]/50"
              style={{ fontFamily: 'var(--font-brand)' }}
            >
              whisker.
            </span>
          </div>
        )}

        {/* Continuous Whisker interactive experience — centred cleanly within the remaining viewport */}
        <div className="relative z-10 flex-1 w-full flex flex-col pb-[env(safe-area-inset-bottom)]">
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
                className="relative z-10 flex-1 w-full flex flex-col"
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
