/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Eye, Link2, Pencil } from 'lucide-react';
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
import {
  CloudCreationRecord,
  CreationExperienceType,
  SharedSnapshotRecord,
  createCreationId,
  enqueueOfflineCreation,
  fetchActiveShare,
  fetchShareResponseById,
  flushOfflineQueue,
  getShareIdFromUrl,
  getStoredResponseId,
  removeOfflineCreation,
  submitLockedShareResponse,
  upsertCreation,
} from './services/creationService';
import { uploadCreationImage } from './services/storageService';
import { useAuth } from './contexts/AuthContext';
import { armBrowserBackGuard, useBackHandler } from './utils/backNavigation';
import { ShareModal } from './components/ShareModal';
import {
  DeckPlayProgress,
  SavedDeckState,
  loadDeckState,
  parseDeckState,
} from './data/deckStorage';
import { SavedQuizConfig, loadQuizConfig, parseQuizConfig } from './data/quizStorage';
import {
  SavedLetterConfig,
  SavedOpenWhenConfig,
  loadLetterConfig,
  loadOpenWhenConfig,
} from './data/letterStorage';
import { SavedScrapbookConfig, loadScrapbookConfig } from './data/scrapbookStorage';
import {
  SavedGiftBoxConfig,
  SavedReasonsConfig,
  loadGiftBoxConfig,
  loadReasonsConfig,
} from './data/surpriseStorage';
import { OccasionCardData } from './data/occasionCards';
import { loadOccasionCardConfig } from './data/occasionCardStorage';
import { WhiskerHome } from './components/WhiskerHome';
import { ExperienceCatalogue } from './components/ExperienceCatalogue';
import { PersonalSpace, SpaceTab } from './components/PersonalSpace';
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
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface NavSnapshot {
  view: AppView;
  selectedFormat: ExperienceFormatId | 'all';
  selectedOccasion: OccasionId | 'all';
  activeDeckId: string;
  activeDeckStorageId: string;
  activeExpId: string;
  activeExpStorageId: string;
  activeCloudCreation: CloudCreationRecord | null;
  cloudOverrideContent: Record<string, unknown> | null;
  accountTab: SpaceTab;
  editorMode: EditorMode;
  scrollY: number;
}

const IS_DEV = import.meta.env.DEV;

const SCENE_TABS: Array<{ id: JourneyStage | 'scrapbook'; label: string }> = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'question', label: 'Question' },
  { id: 'surprise', label: 'Surprise' },
  { id: 'card', label: 'Envelope' },
  { id: 'scrapbook', label: 'Scrapbook' },
];

export default function App() {
  const { user, profile, isEmailVerified } = useAuth();

  // Preserve direct read-only shared links (?p=<id> or ?g=<id>)
  const [sharedPageId, setSharedPageId] = useState<string | null>(() =>
    getSharedPageIdFromUrl()
  );
  // New universal share links (?s=<shareId>)
  const [activeShareId, setActiveShareId] = useState<string | null>(() =>
    getShareIdFromUrl()
  );
  const [activeShareSnapshot, setActiveShareSnapshot] = useState<SharedSnapshotRecord | null>(null);
  const [shareLockedAnswers, setShareLockedAnswers] = useState<Record<string, unknown> | null>(null);
  const [loadingShared, setLoadingShared] = useState<boolean>(() =>
    Boolean(getSharedPageIdFromUrl() || getShareIdFromUrl())
  );
  const [sharedNotFound, setSharedNotFound] = useState(false);
  const [sharedCardConfig, setSharedCardConfig] = useState<ExperienceConfig | null>(null);

  // Active cloud creation & ShareModal state
  const [activeCloudCreation, setActiveCloudCreation] = useState<CloudCreationRecord | null>(null);
  const [cloudOverrideContent, setCloudOverrideContent] = useState<Record<string, unknown> | null>(
    null
  );
  const [cloudSaveState, setCloudSaveState] = useState<SaveState>('idle');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const lastCloudPayloadRef = useRef<{ content: Record<string, unknown>; title?: string } | null>(
    null
  );
  const pendingCloudIdRef = useRef<string | null>(null);
  const prevUidRef = useRef<string | null>(user?.uid ?? null);

  // Platform navigation state & real Back history stack
  const [view, setView] = useState<AppView>('home');
  const [accountTab, setAccountTab] = useState<SpaceTab>('creations');
  const navHistoryRef = useRef<NavSnapshot[]>([]);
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

  const isReadOnlyShared = Boolean(sharedPageId || activeShareId);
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

  // Load active ?s=<shareId> snapshot (plus any previously submitted locked response)
  useEffect(() => {
    if (!activeShareId) {
      setActiveShareSnapshot(null);
      setShareLockedAnswers(null);
      return;
    }

    let active = true;
    setLoadingShared(true);
    setSharedNotFound(false);

    fetchActiveShare(activeShareId)
      .then(async (found) => {
        if (!active) return;
        if (!found) {
          setLoadingShared(false);
          setSharedNotFound(true);
          return;
        }
        const storedRespId = getStoredResponseId(activeShareId);
        if (storedRespId) {
          const resp = await fetchShareResponseById(activeShareId, storedRespId);
          if (active && resp?.locked) {
            setShareLockedAnswers(resp.answers);
          }
        }
        if (!active) return;
        setActiveShareSnapshot(found);
        setLoadingShared(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadingShared(false);
        setSharedNotFound(true);
      });

    return () => {
      active = false;
    };
  }, [activeShareId]);

  // Watch browser navigation for shared URL changes
  useEffect(() => {
    const onPopState = () => {
      const nextShared = getSharedPageIdFromUrl();
      const nextShareId = getShareIdFromUrl();
      setSharedPageId(nextShared);
      setActiveShareId(nextShareId);
      if (!nextShared && !nextShareId) {
        setSharedCardConfig(null);
        setActiveShareSnapshot(null);
        setShareLockedAnswers(null);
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
      if (cloudSyncTimerRef.current) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, []);

  // Isolate workspaces strictly whenever account UID changes (sign-out or account switch)
  useEffect(() => {
    const nextUid = user?.uid ?? null;
    if (prevUidRef.current !== nextUid) {
      prevUidRef.current = nextUid;
      if (cloudSyncTimerRef.current) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
      pendingCloudIdRef.current = null;
      lastCloudPayloadRef.current = null;
      setActiveCloudCreation(null);
      setCloudOverrideContent(null);
      setCloudSaveState('idle');
      navHistoryRef.current = navHistoryRef.current.filter(
        (snap) => snap.view === 'home' || snap.view === 'catalogue' || snap.view === 'account'
      );
    }
    if (nextUid && isEmailVerified) {
      flushOfflineQueue(nextUid).catch(() => {});
    }
  }, [user?.uid, isEmailVerified]);

  // Retry queued offline cloud writes when connectivity returns
  useEffect(() => {
    const onOnline = () => {
      if (user?.uid && isEmailVerified) {
        flushOfflineQueue(user.uid).catch(() => {});
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [user?.uid, isEmailVerified]);

  // Fade out transient cloud "Saved" status
  useEffect(() => {
    if (cloudSaveState !== 'saved') return;
    const t = window.setTimeout(() => setCloudSaveState('idle'), 2000);
    return () => window.clearTimeout(t);
  }, [cloudSaveState]);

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

  // Helper to resolve current experience metadata & content for saving/sharing to Firestore
  const buildCurrentCreationPayload = useCallback(
    (overrideContent?: Record<string, unknown>, overrideTitle?: string) => {
      const existingId =
        activeCloudCreation?.id ??
        pendingCloudIdRef.current ??
        createCreationId(
          view === 'deck'
            ? activeDeckId
            : view === 'best-friend-card'
              ? 'best-friend-card'
              : activeExpId || view
        );
      pendingCloudIdRef.current = existingId;

      let experienceType: CreationExperienceType = 'deck';
      let templateId = activeExpId || view;
      let title = overrideTitle || 'Whisker creation';
      let content: Record<string, unknown> = overrideContent ?? {};

      if (view === 'best-friend-card') {
        experienceType = 'best-friend-card';
        templateId = 'best-friend-card';
        const cfg = (overrideContent ?? cardConfig) as ExperienceConfig;
        title = overrideTitle || cfg.envelopeLabel || 'Best Friend Card';
        content = cfg as unknown as Record<string, unknown>;
      } else if (view === 'deck') {
        experienceType = 'deck';
        templateId = activeDeckId;
        const deckDef = getDeckContentById(activeDeckId) ?? BEST_FRIEND_QUESTIONS_DECK;
        const state = (overrideContent ?? loadDeckState(deckDef, activeDeckStorageId)) as SavedDeckState;
        title = overrideTitle || state.title || deckDef.title;
        content = state as unknown as Record<string, unknown>;
      } else if (view === 'quiz') {
        experienceType = 'quiz';
        templateId = activeExpId || HOW_WELL_DO_YOU_KNOW_ME_QUIZ.id;
        const tpl = getQuizTemplateById(templateId) ?? HOW_WELL_DO_YOU_KNOW_ME_QUIZ;
        const cfg = (overrideContent ?? loadQuizConfig(tpl, activeExpStorageId || templateId)) as SavedQuizConfig;
        title = overrideTitle || cfg.title || tpl.title;
        content = cfg as unknown as Record<string, unknown>;
      } else if (view === 'open-when') {
        experienceType = 'open-when';
        templateId = 'open-when';
        const cfg = (overrideContent ?? loadOpenWhenConfig(activeExpStorageId || 'open-when')) as SavedOpenWhenConfig;
        title = overrideTitle || cfg.title || 'Open When...';
        content = cfg as unknown as Record<string, unknown>;
      } else if (view === 'letter-for-you') {
        experienceType = 'letter-for-you';
        templateId = 'a-letter-for-you';
        const cfg = (overrideContent ?? loadLetterConfig(activeExpStorageId || 'a-letter-for-you')) as SavedLetterConfig;
        title = overrideTitle || cfg.envelopeLabel || 'A Letter for You';
        content = cfg as unknown as Record<string, unknown>;
      } else if (view === 'scrapbook') {
        experienceType = 'scrapbook';
        templateId = 'our-memories';
        const cfg = (overrideContent ?? loadScrapbookConfig(activeExpStorageId || 'our-memories')) as SavedScrapbookConfig;
        title = overrideTitle || cfg.title || 'Our Memories';
        content = cfg as unknown as Record<string, unknown>;
      } else if (view === 'reasons') {
        experienceType = 'reasons';
        templateId = 'reasons-why-youre-special';
        const cfg = (overrideContent ?? loadReasonsConfig(activeExpStorageId || 'reasons-why-youre-special')) as SavedReasonsConfig;
        title = overrideTitle || cfg.title || 'Reasons Why You Are Special';
        content = cfg as unknown as Record<string, unknown>;
      } else if (view === 'gift-box') {
        experienceType = 'gift-box';
        templateId = 'mystery-gift-box';
        const cfg = (overrideContent ?? loadGiftBoxConfig(activeExpStorageId || 'mystery-gift-box')) as SavedGiftBoxConfig;
        title = overrideTitle || cfg.title || 'Mystery Gift Box';
        content = cfg as unknown as Record<string, unknown>;
      } else if (view === 'occasion-card') {
        experienceType = 'occasion-card';
        const safeCardId: OccasionCardId = isOccasionCardId(activeExpId)
          ? activeExpId
          : 'birthday-card';
        templateId = safeCardId;
        const cfg = (overrideContent ??
          loadOccasionCardConfig(safeCardId, activeExpStorageId || safeCardId)) as OccasionCardData;
        title = overrideTitle || cfg.headline || safeCardId;
        content = cfg as unknown as Record<string, unknown>;
      }

      return {
        id: existingId,
        experienceType,
        templateId,
        title,
        content,
        order: activeCloudCreation?.order ?? 0,
        published: activeCloudCreation?.published ?? false,
        shareId: activeCloudCreation?.shareId ?? '',
      };
    },
    [
      activeCloudCreation,
      view,
      activeDeckId,
      activeDeckStorageId,
      activeExpId,
      activeExpStorageId,
      cardConfig,
    ]
  );

  const runCloudSave = useCallback(
    async (nextContent: Record<string, unknown>, title?: string) => {
      if (!user || !isEmailVerified) return;
      const payload = buildCurrentCreationPayload(nextContent, title);
      setCloudSaveState('saving');
      try {
        const saved = await upsertCreation(payload);
        removeOfflineCreation(user.uid, saved.id);
        setActiveCloudCreation(saved);
        setCloudSaveState('saved');
      } catch {
        enqueueOfflineCreation(user.uid, {
          id: payload.id,
          experienceType: payload.experienceType,
          templateId: payload.templateId,
          title: payload.title,
          content: payload.content,
          order: payload.order,
          published: payload.published,
          shareId: payload.shareId,
          queuedAt: Date.now(),
        });
        setCloudSaveState('error');
      }
    },
    [user, isEmailVerified, buildCurrentCreationPayload]
  );

  const scheduleCloudSync = useCallback(
    (nextContent: Record<string, unknown>, title?: string) => {
      if (!user || !isEmailVerified) return;
      lastCloudPayloadRef.current = { content: nextContent, title };
      if (cloudSyncTimerRef.current) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
      setCloudSaveState('saving');
      cloudSyncTimerRef.current = window.setTimeout(() => {
        runCloudSave(nextContent, title);
      }, 900);
    },
    [user, isEmailVerified, runCloudSave]
  );

  const handleRetryCloudSave = useCallback(() => {
    if (!lastCloudPayloadRef.current) return;
    runCloudSave(lastCloudPayloadRef.current.content, lastCloudPayloadRef.current.title);
  }, [runCloudSave]);

  const handleEnsureCurrentSaved = useCallback(async () => {
    if (!user || !isEmailVerified) return null;
    const payload = buildCurrentCreationPayload();
    const saved = await upsertCreation(payload);
    setActiveCloudCreation(saved);
    return saved;
  }, [user, isEmailVerified, buildCurrentCreationPayload]);

  const pushNavHistory = useCallback(() => {
    navHistoryRef.current.push({
      view,
      selectedFormat,
      selectedOccasion,
      activeDeckId,
      activeDeckStorageId,
      activeExpId,
      activeExpStorageId,
      activeCloudCreation,
      cloudOverrideContent,
      accountTab,
      editorMode,
      scrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    });
    if (navHistoryRef.current.length > 30) {
      navHistoryRef.current.shift();
    }
    armBrowserBackGuard();
  }, [
    view,
    selectedFormat,
    selectedOccasion,
    activeDeckId,
    activeDeckStorageId,
    activeExpId,
    activeExpStorageId,
    activeCloudCreation,
    cloudOverrideContent,
    accountTab,
    editorMode,
  ]);

  const handleOpenCloudCreation = useCallback(
    (creation: CloudCreationRecord) => {
      pushNavHistory();
      pendingCloudIdRef.current = creation.id;
      setActiveCloudCreation(creation);
      setCloudOverrideContent(creation.content);
      setCloudSaveState('idle');
      setEditorMode('preview');
      setDeckLaunchCount((count) => count + 1);

      switch (creation.experienceType) {
        case 'best-friend-card':
          resetCardHistory(creation.content as unknown as ExperienceConfig);
          setStage('welcome');
          setScrapbookRevealed(false);
          setView('best-friend-card');
          break;
        case 'deck':
          setSelectedFormat('decks');
          setActiveDeckId(creation.templateId);
          setActiveDeckStorageId(creation.id);
          setIsFreshDeckCopy(false);
          setView('deck');
          break;
        case 'quiz':
          setSelectedFormat('quizzes');
          setActiveExpId(creation.templateId);
          setActiveExpStorageId(creation.id);
          setIsFreshExpCopy(false);
          setView('quiz');
          break;
        case 'occasion-card':
          setSelectedFormat('cards');
          setActiveExpId(creation.templateId);
          setActiveExpStorageId(creation.id);
          setIsFreshExpCopy(false);
          setView('occasion-card');
          break;
        case 'open-when':
          setSelectedFormat('letters');
          setActiveExpStorageId(creation.id);
          setIsFreshExpCopy(false);
          setView('open-when');
          break;
        case 'letter-for-you':
          setSelectedFormat('letters');
          setActiveExpStorageId(creation.id);
          setIsFreshExpCopy(false);
          setView('letter-for-you');
          break;
        case 'scrapbook':
          setSelectedFormat('scrapbooks');
          setActiveExpStorageId(creation.id);
          setIsFreshExpCopy(false);
          setView('scrapbook');
          break;
        case 'reasons':
          setSelectedFormat('surprises');
          setActiveExpStorageId(creation.id);
          setIsFreshExpCopy(false);
          setView('reasons');
          break;
        case 'gift-box':
          setSelectedFormat('surprises');
          setActiveExpStorageId(creation.id);
          setIsFreshExpCopy(false);
          setView('gift-box');
          break;
      }
      window.scrollTo({ top: 0 });
    },
    [pushNavHistory, resetCardHistory]
  );

  const handleShareButtonClick = useCallback(() => {
    setShareModalOpen(true);
  }, []);

  const renderShareButton = useCallback(
    () => (
      <button
        type="button"
        onClick={handleShareButtonClick}
        aria-label="Share experience"
        className="w-[82px] h-[38px] sm:w-[88px] sm:h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-xs font-medium text-[#2E2925] hover:bg-[#F4EFE4] active:bg-[#EFE7DA] transition-colors shadow-2xs shrink-0 whitespace-nowrap"
      >
        <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Share</span>
      </button>
    ),
    [handleShareButtonClick]
  );

  const renderSyncPill = useCallback(() => {
    if (!user || !isEmailVerified || cloudSaveState === 'idle') return null;
    if (cloudSaveState === 'error') {
      return (
        <button
          type="button"
          onClick={handleRetryCloudSave}
          className="inline-flex items-center min-h-[26px] px-2.5 rounded-full bg-[#FDF2F0] border border-[#C97B72]/35 text-[11px] font-medium text-[#8C3F37] whitespace-nowrap"
        >
          Retry save
        </button>
      );
    }
    return (
      <span
        role="status"
        className="inline-flex items-center min-h-[26px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/8 text-[11px] text-[#645B53] whitespace-nowrap"
      >
        {cloudSaveState === 'saving' ? 'Saving…' : 'Saved'}
      </span>
    );
  }, [user, isEmailVerified, cloudSaveState, handleRetryCloudSave]);

  const handleUploadScrapbookPhoto = useCallback(
    async (file: File): Promise<string | null> => {
      if (!user || !isEmailVerified) return null;
      const cid = activeCloudCreation?.id ?? createCreationId('our-memories');
      const res = await uploadCreationImage(cid, file);
      return res.url;
    },
    [user, isEmailVerified, activeCloudCreation]
  );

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
    if (isReadOnlyShared || view !== 'best-friend-card') {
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
  }, [isReadOnlyShared, view, handleUndoCard, handleRedoCard]);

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

  // Platform navigation handlers backed by real history stack
  const handleGoHome = useCallback(() => {
    commitCardHistoryGroup();
    flushPendingCardSave();
    setActivePhoto(null);
    setScrapbookRevealed(false);
    setNearEnding(false);
    navHistoryRef.current = [];
    setView('home');
    window.scrollTo({ top: 0 });
  }, [commitCardHistoryGroup, flushPendingCardSave]);

  const handleBack = useCallback(() => {
    commitCardHistoryGroup();
    flushPendingCardSave();
    setActivePhoto(null);
    setNearEnding(false);
    const prev = navHistoryRef.current.pop();
    if (prev) {
      setSelectedFormat(prev.selectedFormat);
      setSelectedOccasion(prev.selectedOccasion);
      setActiveDeckId(prev.activeDeckId);
      setActiveDeckStorageId(prev.activeDeckStorageId);
      setActiveExpId(prev.activeExpId);
      setActiveExpStorageId(prev.activeExpStorageId);
      setActiveCloudCreation(prev.activeCloudCreation);
      setCloudOverrideContent(prev.cloudOverrideContent);
      pendingCloudIdRef.current = prev.activeCloudCreation?.id ?? null;
      setAccountTab(prev.accountTab);
      setEditorMode(prev.editorMode);
      setView(prev.view);
      window.setTimeout(() => window.scrollTo({ top: prev.scrollY }), 0);
      return;
    }
    if (view === 'catalogue' || view === 'account') {
      setView('home');
    } else {
      setView('catalogue');
    }
    window.scrollTo({ top: 0 });
  }, [commitCardHistoryGroup, flushPendingCardSave, view]);

  const handleBestFriendCardBack = useCallback((): boolean => {
    if (activePhoto) {
      setActivePhoto(null);
      return true;
    }
    if (stage === 'card' && scrapbookRevealed) {
      setScrapbookRevealed(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    }
    if (stage === 'card') {
      setStage('surprise');
      window.scrollTo({ top: 0 });
      return true;
    }
    if (stage === 'surprise') {
      setStage('question');
      window.scrollTo({ top: 0 });
      return true;
    }
    if (stage === 'question') {
      setStage('welcome');
      window.scrollTo({ top: 0 });
      return true;
    }
    handleBack();
    return true;
  }, [activePhoto, stage, scrapbookRevealed, handleBack]);

  useBackHandler(
    () => {
      handleBack();
      return true;
    },
    !isReadOnlyShared && view === 'catalogue'
  );

  useBackHandler(
    handleBestFriendCardBack,
    !isReadOnlyShared && view === 'best-friend-card'
  );

  const handleOpenCatalogue = useCallback(
    (format: ExperienceFormatId | 'all' = 'all', occasion: OccasionId | 'all' = 'all') => {
      commitCardHistoryGroup();
      flushPendingCardSave();
      pushNavHistory();
      setActivePhoto(null);
      setSelectedFormat(format);
      setSelectedOccasion(occasion);
      setView('catalogue');
      window.scrollTo({ top: 0 });
    },
    [commitCardHistoryGroup, flushPendingCardSave, pushNavHistory]
  );

  const handleOpenAccount = useCallback(() => {
    commitCardHistoryGroup();
    flushPendingCardSave();
    pushNavHistory();
    setActivePhoto(null);
    setScrapbookRevealed(false);
    setNearEnding(false);
    setAccountTab('creations');
    setView('account');
    window.scrollTo({ top: 0 });
  }, [commitCardHistoryGroup, flushPendingCardSave, pushNavHistory]);

  const handleLaunchTemplate = useCallback(
    (template: ExperienceTemplate, deckStorageId?: string) => {
      if (template.availability !== 'available' || !template.runtimeTarget) return;
      pushNavHistory();
      setActiveCloudCreation(null);
      setCloudOverrideContent(null);
      setCloudSaveState('idle');

      // When signed in and starting a fresh template, assign a unique cloud ID immediately
      // and prefill the creator's profile name as a non-destructive default.
      const isSignedInVerified = Boolean(user && isEmailVerified);
      const isNewTemplateLaunch = !deckStorageId && isSignedInVerified;
      const newCloudId = isNewTemplateLaunch ? createCreationId(template.id) : null;
      pendingCloudIdRef.current = newCloudId;
      const defaultCreatorName = (
        profile?.displayName ||
        user?.displayName ||
        profile?.username ||
        ''
      ).trim();

      if (template.runtimeTarget.kind === 'best-friend-card') {
        const freshSaved = loadSavedExperience();
        if (isNewTemplateLaunch && defaultCreatorName) {
          freshSaved.endingSignOff = `with love, ${defaultCreatorName}`;
        }
        resetCardHistory(freshSaved);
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
        const resolvedStorage = deckStorageId ?? newCloudId ?? targetDeckId;
        setSelectedFormat('decks');
        setActiveDeckId(targetDeckId);
        setActiveDeckStorageId(resolvedStorage);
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
        setActiveExpStorageId(deckStorageId ?? newCloudId ?? targetId);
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
        setActiveExpStorageId(deckStorageId ?? newCloudId ?? targetId);
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('occasion-card');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'open-when') {
        setSelectedFormat('letters');
        setActiveExpStorageId(deckStorageId ?? newCloudId ?? 'open-when');
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('open-when');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'letter-for-you') {
        const resolved = deckStorageId ?? newCloudId ?? 'a-letter-for-you';
        if (isNewTemplateLaunch && defaultCreatorName) {
          const base = loadLetterConfig(resolved);
          setCloudOverrideContent({
            ...base,
            fromLabel: `with love, ${defaultCreatorName}`,
          } as unknown as Record<string, unknown>);
        }
        setSelectedFormat('letters');
        setActiveExpStorageId(resolved);
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('letter-for-you');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'scrapbook') {
        setSelectedFormat('scrapbooks');
        setActiveExpStorageId(deckStorageId ?? newCloudId ?? 'our-memories');
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('scrapbook');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'reasons') {
        setSelectedFormat('surprises');
        setActiveExpStorageId(deckStorageId ?? newCloudId ?? 'reasons-why-youre-special');
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('reasons');
        window.scrollTo({ top: 0 });
        return;
      }

      if (template.runtimeTarget.kind === 'gift-box') {
        const resolved = deckStorageId ?? newCloudId ?? 'mystery-gift-box';
        if (isNewTemplateLaunch && defaultCreatorName) {
          const base = loadGiftBoxConfig(resolved);
          setCloudOverrideContent({
            ...base,
            senderName: defaultCreatorName,
          } as unknown as Record<string, unknown>);
        }
        setSelectedFormat('surprises');
        setActiveExpStorageId(resolved);
        setIsFreshExpCopy(false);
        setDeckLaunchCount((count) => count + 1);
        setView('gift-box');
        window.scrollTo({ top: 0 });
      }
    },
    [pushNavHistory, user, isEmailVerified, profile, resetCardHistory]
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

  // Active ?s=<shareId> Recipient-Only Views
  if (activeShareId && activeShareSnapshot) {
    const returnToWhisker = () => {
      window.location.href = window.location.pathname;
    };
    const makeFreshFromShare = (
      nextView: AppView,
      format: ExperienceFormatId,
      newId: string,
      templateId = ''
    ) => {
      setActiveShareId(null);
      setActiveShareSnapshot(null);
      setShareLockedAnswers(null);
      window.history.replaceState({}, '', window.location.pathname);
      handleLaunchFreshCopy(nextView, format, newId, templateId);
    };

    if (activeShareSnapshot.experienceType === 'deck') {
      const deckDef =
        getDeckContentById(activeShareSnapshot.templateId) ?? BEST_FRIEND_QUESTIONS_DECK;
      const parsed = parseDeckState(
        JSON.stringify(activeShareSnapshot.content),
        deckDef
      );
      return (
        <DeckExperience
          key={`share-${activeShareSnapshot.shareId}`}
          deck={deckDef}
          storageDeckId={activeShareSnapshot.shareId}
          readOnlyRecipient
          initialStateOverride={parsed}
          initialRecipientAnswers={
            shareLockedAnswers
              ? (shareLockedAnswers as unknown as DeckPlayProgress)
              : undefined
          }
          initiallyCompleted={Boolean(shareLockedAnswers)}
          onSubmitRecipientAnswers={async (answers) => {
            await submitLockedShareResponse(
              activeShareSnapshot,
              answers as unknown as Record<string, unknown>
            );
            setShareLockedAnswers(answers as unknown as Record<string, unknown>);
          }}
          onCreateOwnCopy={(newId, tplId) =>
            makeFreshFromShare('deck', 'decks', newId, tplId)
          }
          onBackToCatalogue={returnToWhisker}
          onBackHome={returnToWhisker}
        />
      );
    }

    if (activeShareSnapshot.experienceType === 'quiz') {
      const quizDef =
        getQuizTemplateById(activeShareSnapshot.templateId) ?? HOW_WELL_DO_YOU_KNOW_ME_QUIZ;
      const parsed = parseQuizConfig(activeShareSnapshot.content, quizDef);
      return (
        <QuizExperience
          key={`share-${activeShareSnapshot.shareId}`}
          template={quizDef}
          storageId={activeShareSnapshot.shareId}
          readOnlyRecipient
          initialConfigOverride={parsed}
          initialRecipientAnswers={
            shareLockedAnswers
              ? (shareLockedAnswers as Record<string, number>)
              : undefined
          }
          initiallyCompleted={Boolean(shareLockedAnswers)}
          onSubmitRecipientAnswers={async (answers) => {
            await submitLockedShareResponse(activeShareSnapshot, answers);
            setShareLockedAnswers(answers);
          }}
          onCreateOwnCopy={(newId, tplId) =>
            makeFreshFromShare('quiz', 'quizzes', newId, tplId)
          }
          onBackToCatalogue={returnToWhisker}
        />
      );
    }

    if (activeShareSnapshot.experienceType === 'open-when') {
      return (
        <OpenWhenExperience
          key={`share-${activeShareSnapshot.shareId}`}
          storageId={activeShareSnapshot.shareId}
          readOnlyRecipient
          initialConfigOverride={activeShareSnapshot.content as unknown as SavedOpenWhenConfig}
          onCreateOwnCopy={(newId) => makeFreshFromShare('open-when', 'letters', newId)}
          onBackToCatalogue={returnToWhisker}
        />
      );
    }

    if (activeShareSnapshot.experienceType === 'letter-for-you') {
      return (
        <LetterForYouExperience
          key={`share-${activeShareSnapshot.shareId}`}
          storageId={activeShareSnapshot.shareId}
          readOnlyRecipient
          initialConfigOverride={activeShareSnapshot.content as unknown as SavedLetterConfig}
          onCreateOwnCopy={(newId) => makeFreshFromShare('letter-for-you', 'letters', newId)}
          onBackToCatalogue={returnToWhisker}
        />
      );
    }

    if (activeShareSnapshot.experienceType === 'scrapbook') {
      return (
        <ScrapbookExperience
          key={`share-${activeShareSnapshot.shareId}`}
          storageId={activeShareSnapshot.shareId}
          readOnlyRecipient
          initialConfigOverride={activeShareSnapshot.content as unknown as SavedScrapbookConfig}
          onCreateOwnCopy={(newId) => makeFreshFromShare('scrapbook', 'scrapbooks', newId)}
          onBackToCatalogue={returnToWhisker}
        />
      );
    }

    if (activeShareSnapshot.experienceType === 'reasons') {
      return (
        <ReasonsExperience
          key={`share-${activeShareSnapshot.shareId}`}
          storageId={activeShareSnapshot.shareId}
          readOnlyRecipient
          initialConfigOverride={activeShareSnapshot.content as unknown as SavedReasonsConfig}
          onCreateOwnCopy={(newId) => makeFreshFromShare('reasons', 'surprises', newId)}
          onBackToCatalogue={returnToWhisker}
        />
      );
    }

    if (activeShareSnapshot.experienceType === 'gift-box') {
      return (
        <GiftBoxExperience
          key={`share-${activeShareSnapshot.shareId}`}
          storageId={activeShareSnapshot.shareId}
          readOnlyRecipient
          initialConfigOverride={activeShareSnapshot.content as unknown as SavedGiftBoxConfig}
          onCreateOwnCopy={(newId) => makeFreshFromShare('gift-box', 'surprises', newId)}
          onBackToCatalogue={returnToWhisker}
        />
      );
    }

    if (activeShareSnapshot.experienceType === 'occasion-card') {
      const safeCardId: OccasionCardId = isOccasionCardId(activeShareSnapshot.templateId)
        ? activeShareSnapshot.templateId
        : 'birthday-card';
      return (
        <OccasionCardExperience
          key={`share-${activeShareSnapshot.shareId}`}
          cardId={safeCardId}
          storageId={activeShareSnapshot.shareId}
          readOnlyRecipient
          initialConfigOverride={activeShareSnapshot.content as unknown as OccasionCardData}
          onCreateOwnCopy={(newId, cId) =>
            makeFreshFromShare('occasion-card', 'cards', newId, cId)
          }
          onBackToCatalogue={returnToWhisker}
        />
      );
    }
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
        onBackHome={handleBack}
        onLaunchTemplate={handleLaunchTemplate}
      />
    );
  }

  // 2b. Personal Space (My Account & My Creations with Guest mode + Firebase Auth)
  if (!isReadOnlyShared && view === 'account') {
    return (
      <>
        <PersonalSpace
          initialTab={accountTab}
          onTabChange={setAccountTab}
          onBack={handleBack}
          onGoHome={handleGoHome}
          onExploreCatalogue={() => handleOpenCatalogue('all', 'all')}
          onOpenTemplate={handleLaunchTemplate}
          onOpenCloudCreation={handleOpenCloudCreation}
          onShareCloudCreation={(creation) => {
            setActiveCloudCreation(creation);
            setShareModalOpen(true);
          }}
          onAfterSignOut={() => {
            setActiveCloudCreation(null);
            setCloudOverrideContent(null);
            pendingCloudIdRef.current = null;
            navHistoryRef.current = [];
          }}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
        />
      </>
    );
  }

  // 3. Reusable Interactive Deck Experience (with direct in-place editing)
  if (!isReadOnlyShared && view === 'deck') {
    const activeDeck = getDeckContentById(activeDeckId) ?? BEST_FRIEND_QUESTIONS_DECK;
    return (
      <>
        <DeckExperience
          key={`${activeDeckStorageId}-${deckLaunchCount}`}
          deck={activeDeck}
          storageDeckId={activeDeckStorageId}
          isFreshCopy={isFreshDeckCopy}
          initialStateOverride={
            cloudOverrideContent
              ? parseDeckState(JSON.stringify(cloudOverrideContent), activeDeck)
              : undefined
          }
          onPersistState={(next) =>
            scheduleCloudSync(next as unknown as Record<string, unknown>, next.title)
          }
          shareButton={renderShareButton()}
          onCreateOwnCopy={handleCreateOwnDeckCopy}
          onBackToCatalogue={handleBack}
          onBackHome={handleGoHome}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </>
    );
  }

  // 3b. Quizzes
  if (!isReadOnlyShared && view === 'quiz') {
    const activeQuiz = getQuizTemplateById(activeExpId) ?? HOW_WELL_DO_YOU_KNOW_ME_QUIZ;
    return (
      <>
        <QuizExperience
          key={`${activeExpStorageId}-${deckLaunchCount}`}
          template={activeQuiz}
          storageId={activeExpStorageId || activeQuiz.id}
          isFreshCopy={isFreshExpCopy}
          initialConfigOverride={
            cloudOverrideContent
              ? parseQuizConfig(cloudOverrideContent, activeQuiz)
              : undefined
          }
          onPersistConfig={(next) =>
            scheduleCloudSync(next as unknown as Record<string, unknown>, next.title)
          }
          shareButton={renderShareButton()}
          onCreateOwnCopy={(newId, tplId) => handleLaunchFreshCopy('quiz', 'quizzes', newId, tplId)}
          onBackToCatalogue={handleBack}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </>
    );
  }

  // 3c. Letters — Open When...
  if (!isReadOnlyShared && view === 'open-when') {
    return (
      <>
        <OpenWhenExperience
          key={`${activeExpStorageId}-${deckLaunchCount}`}
          storageId={activeExpStorageId || 'open-when'}
          isFreshCopy={isFreshExpCopy}
          initialConfigOverride={
            cloudOverrideContent
              ? (cloudOverrideContent as unknown as SavedOpenWhenConfig)
              : undefined
          }
          onPersistConfig={(next) =>
            scheduleCloudSync(next as unknown as Record<string, unknown>, next.title)
          }
          shareButton={renderShareButton()}
          onCreateOwnCopy={(newId) => handleLaunchFreshCopy('open-when', 'letters', newId)}
          onBackToCatalogue={handleBack}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </>
    );
  }

  // 3d. Letters — A Letter for You
  if (!isReadOnlyShared && view === 'letter-for-you') {
    return (
      <>
        <LetterForYouExperience
          key={`${activeExpStorageId}-${deckLaunchCount}`}
          storageId={activeExpStorageId || 'a-letter-for-you'}
          isFreshCopy={isFreshExpCopy}
          initialConfigOverride={
            cloudOverrideContent
              ? (cloudOverrideContent as unknown as SavedLetterConfig)
              : undefined
          }
          onPersistConfig={(next) =>
            scheduleCloudSync(next as unknown as Record<string, unknown>, next.envelopeLabel)
          }
          shareButton={renderShareButton()}
          onCreateOwnCopy={(newId) => handleLaunchFreshCopy('letter-for-you', 'letters', newId)}
          onBackToCatalogue={handleBack}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </>
    );
  }

  // 3e. Scrapbooks — Our Memories
  if (!isReadOnlyShared && view === 'scrapbook') {
    return (
      <>
        <ScrapbookExperience
          key={`${activeExpStorageId}-${deckLaunchCount}`}
          storageId={activeExpStorageId || 'our-memories'}
          isFreshCopy={isFreshExpCopy}
          initialConfigOverride={
            cloudOverrideContent
              ? (cloudOverrideContent as unknown as SavedScrapbookConfig)
              : undefined
          }
          onPersistConfig={(next) =>
            scheduleCloudSync(next as unknown as Record<string, unknown>, next.title)
          }
          onUploadPhotoFile={handleUploadScrapbookPhoto}
          shareButton={renderShareButton()}
          onCreateOwnCopy={(newId) => handleLaunchFreshCopy('scrapbook', 'scrapbooks', newId)}
          onBackToCatalogue={handleBack}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </>
    );
  }

  // 3f. Surprises — Reasons Why You're Special
  if (!isReadOnlyShared && view === 'reasons') {
    return (
      <>
        <ReasonsExperience
          key={`${activeExpStorageId}-${deckLaunchCount}`}
          storageId={activeExpStorageId || 'reasons-why-youre-special'}
          isFreshCopy={isFreshExpCopy}
          initialConfigOverride={
            cloudOverrideContent
              ? (cloudOverrideContent as unknown as SavedReasonsConfig)
              : undefined
          }
          onPersistConfig={(next) =>
            scheduleCloudSync(next as unknown as Record<string, unknown>, next.title)
          }
          shareButton={renderShareButton()}
          onCreateOwnCopy={(newId) => handleLaunchFreshCopy('reasons', 'surprises', newId)}
          onBackToCatalogue={handleBack}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </>
    );
  }

  // 3g. Surprises — Mystery Gift Box
  if (!isReadOnlyShared && view === 'gift-box') {
    return (
      <>
        <GiftBoxExperience
          key={`${activeExpStorageId}-${deckLaunchCount}`}
          storageId={activeExpStorageId || 'mystery-gift-box'}
          isFreshCopy={isFreshExpCopy}
          initialConfigOverride={
            cloudOverrideContent
              ? (cloudOverrideContent as unknown as SavedGiftBoxConfig)
              : undefined
          }
          onPersistConfig={(next) =>
            scheduleCloudSync(next as unknown as Record<string, unknown>, next.title)
          }
          shareButton={renderShareButton()}
          onCreateOwnCopy={(newId) => handleLaunchFreshCopy('gift-box', 'surprises', newId)}
          onBackToCatalogue={handleBack}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </>
    );
  }

  // 3h. Tailored Occasion Cards (6 unique interactive card templates)
  if (!isReadOnlyShared && view === 'occasion-card') {
    const safeCardId: OccasionCardId = isOccasionCardId(activeExpId)
      ? activeExpId
      : 'birthday-card';
    return (
      <>
        <OccasionCardExperience
          key={`${activeExpStorageId}-${deckLaunchCount}`}
          cardId={safeCardId}
          storageId={activeExpStorageId || safeCardId}
          isFreshCopy={isFreshExpCopy}
          initialConfigOverride={
            cloudOverrideContent
              ? (cloudOverrideContent as unknown as OccasionCardData)
              : undefined
          }
          onPersistConfig={(next) =>
            scheduleCloudSync(next as unknown as Record<string, unknown>, next.headline)
          }
          shareButton={renderShareButton()}
          onCreateOwnCopy={(newId, cId) => handleLaunchFreshCopy('occasion-card', 'cards', newId, cId)}
          onBackToCatalogue={handleBack}
        />
        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </>
    );
  }

  // 4. Existing Best Friend Card Experience — Directly Editable In-Place
  const config = isReadOnlyShared
    ? (sharedCardConfig ??
      (activeShareSnapshot?.content as unknown as ExperienceConfig | undefined) ??
      DEFAULT_EXPERIENCE)
    : cardConfig;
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
            <div className="w-full max-w-5xl grid grid-cols-[1fr_auto_1fr] items-start gap-2">
              {/* Left: Arrow-only back button returning to previous step/screen */}
              <div className="justify-self-start pt-0.5">
                <button
                  type="button"
                  onClick={handleBestFriendCardBack}
                  aria-label="Back"
                  className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-[#FFFDF8] border border-[#2E2925]/10 text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors shadow-2xs shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Center: Edit | Preview Toggle */}
              <div className="justify-self-center pt-0.5">
                <div
                  role="group"
                  aria-label="Editor mode"
                  className="inline-flex items-center p-1 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 shadow-2xs"
                >
                  <button
                    type="button"
                    aria-pressed={effectiveEditorMode === 'edit'}
                    onClick={() => handleSwitchEditorMode('edit')}
                    className={`inline-flex items-center gap-1 sm:gap-1.5 min-h-[32px] sm:min-h-[34px] px-2.5 sm:px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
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
                    className={`inline-flex items-center gap-1 sm:gap-1.5 min-h-[32px] sm:min-h-[34px] px-2.5 sm:px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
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

              {/* Right: Undo/Redo in BOTH Edit and Preview modes with Share centered directly underneath */}
              <div className="justify-self-end flex flex-col items-center gap-1.5 w-[82px] sm:w-[88px] shrink-0">
                <UndoRedoControls
                  canUndo={canUndoCard}
                  canRedo={canRedoCard}
                  onUndo={handleUndoCard}
                  onRedo={handleRedoCard}
                />
                <div className="w-full flex items-center justify-center">
                  {renderShareButton()}
                </div>
              </div>
            </div>

            {/* Scene switcher (Edit mode only) + quiet sync status when active */}
            {(effectiveEditorMode === 'edit' || (user && isEmailVerified && cloudSaveState !== 'idle')) && (
              <div className="w-full max-w-5xl flex flex-wrap items-center justify-center gap-2 pt-0.5">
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
                {renderSyncPill()}
                {effectiveEditorMode === 'edit' && saveState !== 'idle' && !user && (
                  <span
                    role="status"
                    className="inline-flex items-center min-h-[26px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/8 text-[11px] text-[#645B53] whitespace-nowrap"
                  >
                    {saveState === 'saving' ? 'Saving…' : 'Saved'}
                  </span>
                )}
              </div>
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

        <ShareModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          creation={activeCloudCreation}
          onUpdatedCreation={(updated) => setActiveCloudCreation(updated)}
          onEnsureSaved={handleEnsureCurrentSaved}
        />
      </main>
    </InlineEditorProvider>
  );
}
