import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  RotateCcw,
  Shuffle,
  Plus,
  Trash2,
  Check,
  Pencil,
  Eye,
  CheckCircle2,
  Circle,
  X,
} from 'lucide-react';
import {
  DeckCardItem,
  DeckTemplateContent,
  createNewCardForDeck,
} from '../data/decks';
import {
  DeckPlayProgress,
  SavedDeckState,
  createEmptyPlayProgress,
  createFreshDeckInstance,
  loadDeckPlayProgress,
  loadDeckState,
  saveDeckPlayProgress,
  saveDeckState,
} from '../data/deckStorage';
import { TapeTone } from '../data/experienceContent';
import { getWhiskerPalette } from '../data/palettes';
import { MochiCharacter } from './Characters';
import {
  EditableText,
  FloatingEditorPopover,
  TapeTonePicker,
} from './InlineEditable';
import {
  EditorMode,
  InlineEditorProvider,
  useInlineEditor,
} from './InlineEditorContext';
import {
  DeckBackContent,
  DeckComparisonCardFace,
} from './DeckCardContent';
import { WhiskerPageEnding } from './WhiskerPageEnding';
import { UndoRedoControls } from './UndoRedoControls';
import { useBackHandler } from '../utils/backNavigation';
import { DeckReorderSheet } from './DeckReorderSheet';
import { useExperienceHistory } from '../hooks/useExperienceHistory';

interface DeckExperienceProps {
  deck: DeckTemplateContent;
  storageDeckId?: string;
  isFreshCopy?: boolean;
  readOnlyRecipient?: boolean;
  initialStateOverride?: SavedDeckState;
  initialRecipientAnswers?: DeckPlayProgress;
  initiallyCompleted?: boolean;
  onPersistState?: (next: SavedDeckState) => void;
  onSubmitRecipientAnswers?: (answers: DeckPlayProgress) => Promise<void> | void;
  shareButton?: React.ReactNode;
  onCreateOwnCopy?: (newInstanceId: string, templateDeckId: string) => void;
  onBackToCatalogue: () => void;
  onBackHome: () => void;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface DeckInnerProps {
  deck: DeckTemplateContent;
  storageDeckId: string;
  isFreshCopy?: boolean;
  readOnlyRecipient?: boolean;
  initialStateOverride?: SavedDeckState;
  initialRecipientAnswers?: DeckPlayProgress;
  initiallyCompleted?: boolean;
  onPersistState?: (next: SavedDeckState) => void;
  onSubmitRecipientAnswers?: (answers: DeckPlayProgress) => Promise<void> | void;
  shareButton?: React.ReactNode;
  onCreateOwnCopy?: (newInstanceId: string, templateDeckId: string) => void;
  editorMode: EditorMode;
  onChangeEditorMode: (mode: EditorMode) => void;
  onBackToCatalogue: () => void;
  onBackHome: () => void;
}

const DeckExperienceInner: React.FC<DeckInnerProps> = ({
  deck,
  storageDeckId,
  isFreshCopy = false,
  readOnlyRecipient = false,
  initialStateOverride,
  initialRecipientAnswers,
  initiallyCompleted = false,
  onPersistState,
  onSubmitRecipientAnswers,
  shareButton,
  onCreateOwnCopy,
  editorMode,
  onChangeEditorMode,
  onBackToCatalogue,
}) => {
  const { isEditMode: rawEditMode, selectedId, selectElement, clearSelection } = useInlineEditor();
  const isEditMode = readOnlyRecipient ? false : rawEditMode;

  const [initialDeckState] = useState<SavedDeckState>(() =>
    initialStateOverride ?? loadDeckState(deck, storageDeckId)
  );
  const {
    state: deckState,
    canUndo,
    canRedo,
    updateState: updateDeckHistory,
    undo: undoDeck,
    redo: redoDeck,
    commitGroup: commitDeckHistoryGroup,
    resetHistory: resetDeckHistory,
  } = useExperienceHistory<SavedDeckState>(`deck:${storageDeckId}`, initialDeckState, {
    enabled: !readOnlyRecipient,
    onPersist: (next) => {
      if (readOnlyRecipient) return;
      saveDeckState(storageDeckId, next);
      onPersistState?.(next);
      setSaveNotice('saved');
    },
  });

  const [playProgress, setPlayProgress] = useState<DeckPlayProgress>(() =>
    initialRecipientAnswers ?? loadDeckPlayProgress(storageDeckId)
  );
  // Session-only card ID order when shuffled in Preview mode (preserves saved custom order)
  const [previewOrderIds, setPreviewOrderIds] = useState<string[] | null>(null);

  const [completed, setCompleted] = useState(initiallyCompleted);
  const [hasSubmittedLocked, setHasSubmittedLocked] = useState(initiallyCompleted);
  const [submittingAnswers, setSubmittingAnswers] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const [compareIndex, setCompareIndex] = useState(0);
  const [compareDirection, setCompareDirection] = useState<1 | -1>(1);
  const [showFreshCopyBanner, setShowFreshCopyBanner] = useState(isFreshCopy);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [saveNotice, setSaveNotice] = useState<'idle' | 'saved'>('idle');
  const [isReorderOpen, setIsReorderOpen] = useState(false);
  const [showChallengeIndex, setShowChallengeIndex] = useState(false);
  const frontTapeRef = useRef<HTMLDivElement | null>(null);
  const backTapeRef = useRef<HTMLDivElement | null>(null);
  const mountedStorageIdRef = useRef<string>(storageDeckId);

  // Sync when deck template or isolated storage copy changes
  useEffect(() => {
    if (mountedStorageIdRef.current !== storageDeckId) {
      mountedStorageIdRef.current = storageDeckId;
      const fresh = loadDeckState(deck, storageDeckId);
      resetDeckHistory(fresh);
      setPlayProgress(loadDeckPlayProgress(storageDeckId));
      setPreviewOrderIds(null);
      setCompleted(false);
      setShowComparison(false);
      setCompareIndex(0);
      setShowFreshCopyBanner(isFreshCopy);
      setCurrentIndex(0);
      setIsFlipped(false);
      setRevealedIds([]);
      setIsReorderOpen(false);
      setShowChallengeIndex(false);
    }
  }, [deck, storageDeckId, isFreshCopy, resetDeckHistory]);

  // Commit typing transaction group whenever selection closes or moves between fields
  useEffect(() => {
    commitDeckHistoryGroup();
  }, [selectedId, commitDeckHistoryGroup]);

  // Close mode-specific panels cleanly on mode switch and finalize active typing group
  useEffect(() => {
    commitDeckHistoryGroup();
    if (isEditMode) {
      setShowChallengeIndex(false);
      setPreviewOrderIds(null);
    } else {
      setIsReorderOpen(false);
    }
  }, [isEditMode, commitDeckHistoryGroup]);

  const persistDeck = useCallback(
    (
      next: SavedDeckState | ((prev: SavedDeckState) => SavedDeckState),
      groupKey?: string
    ) => {
      updateDeckHistory(next, { groupKey });
    },
    [updateDeckHistory]
  );

  const persistProgress = useCallback(
    (updater: (prev: DeckPlayProgress) => DeckPlayProgress) => {
      setPlayProgress((prev) => {
        const next = updater(prev);
        saveDeckPlayProgress(storageDeckId, next);
        return next;
      });
    },
    [storageDeckId]
  );

  useEffect(() => {
    if (saveNotice !== 'saved') return;
    const t = window.setTimeout(() => setSaveNotice('idle'), 1600);
    return () => window.clearTimeout(t);
  }, [saveNotice]);

  // Displayed cards: saved custom order in Edit mode; optional session-shuffled order in Preview mode
  const displayCards = useMemo(() => {
    if (isEditMode || !previewOrderIds) {
      return deckState.cards;
    }
    const byId = new Map<string, DeckCardItem>(
      deckState.cards.map((c) => [c.id, c])
    );
    const ordered: DeckCardItem[] = [];
    for (const id of previewOrderIds) {
      const found = byId.get(id);
      if (found) {
        ordered.push(found);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      ordered.push(remaining);
    }
    return ordered;
  }, [deckState.cards, isEditMode, previewOrderIds]);

  const totalCards = displayCards.length;
  const safeIndex = Math.min(currentIndex, Math.max(totalCards - 1, 0));
  const activeCard = displayCards[safeIndex] ?? displayCards[0];
  const progressPercent =
    totalCards > 0 ? Math.round(((safeIndex + 1) / totalCards) * 100) : 0;

  const completedChallengeSet = useMemo(
    () => new Set(playProgress.completedChallengeIds),
    [playProgress.completedChallengeIds]
  );
  const completedChallengeCount = useMemo(
    () => displayCards.filter((c) => completedChallengeSet.has(c.id)).length,
    [displayCards, completedChallengeSet]
  );

  const updateActiveCard = (patch: Partial<DeckCardItem>) => {
    if (!activeCard) return;
    const targetCardId = activeCard.id;
    const keys = Object.keys(patch).sort();
    const isToneOnly = keys.length === 1 && keys[0] === 'tone';
    const groupKey = isToneOnly
      ? undefined
      : `card:${targetCardId}:${keys.join(',')}`;
    persistDeck(
      (prev) => ({
        ...prev,
        cards: prev.cards.map((card) =>
          card.id === targetCardId ? { ...card, ...patch } : card
        ),
      }),
      groupKey
    );
  };

  const updateParticipantName = (idx: 0 | 1, nextName: string) => {
    persistDeck(
      (prev) => ({
        ...prev,
        participants: [
          idx === 0 ? nextName : prev.participants[0],
          idx === 1 ? nextName : prev.participants[1],
        ],
      }),
      `participant:${idx}`
    );
  };

  const markCardRevealed = useCallback((cardId: string) => {
    setRevealedIds((prev) => (prev.includes(cardId) ? prev : [...prev, cardId]));
  }, []);

  const handleToggleFlip = useCallback(() => {
    if (!activeCard) return;
    clearSelection();
    setIsFlipped((prev) => {
      const next = !prev;
      if (next) {
        markCardRevealed(activeCard.id);
      }
      return next;
    });
  }, [activeCard, clearSelection, markCardRevealed]);

  const handleNext = useCallback(async () => {
    clearSelection();
    if (safeIndex + 1 >= totalCards) {
      if (readOnlyRecipient && hasSubmittedLocked) {
        setCompleted(true);
        setIsFlipped(false);
        return;
      }
      if (readOnlyRecipient && onSubmitRecipientAnswers && !submittingAnswers) {
        setSubmittingAnswers(true);
        try {
          await onSubmitRecipientAnswers(playProgress);
          setHasSubmittedLocked(true);
        } finally {
          setSubmittingAnswers(false);
        }
      } else if (readOnlyRecipient) {
        setHasSubmittedLocked(true);
      }
      setCompleted(true);
      setIsFlipped(false);
      return;
    }
    setDirection(1);
    setIsFlipped(false);
    setCurrentIndex(Math.min(safeIndex + 1, totalCards - 1));
  }, [
    safeIndex,
    totalCards,
    clearSelection,
    readOnlyRecipient,
    hasSubmittedLocked,
    onSubmitRecipientAnswers,
    submittingAnswers,
    playProgress,
  ]);

  const handlePrev = useCallback(() => {
    if (safeIndex <= 0) return;
    clearSelection();
    setDirection(-1);
    setIsFlipped(false);
    setCurrentIndex(Math.max(safeIndex - 1, 0));
  }, [safeIndex, clearSelection]);

  const handleJumpToCard = useCallback(
    (targetIndex: number, openFlipped = false) => {
      clearSelection();
      setCompleted(false);
      setDirection(targetIndex >= safeIndex ? 1 : -1);
      setCurrentIndex(Math.max(0, Math.min(targetIndex, totalCards - 1)));
      setIsFlipped(openFlipped);
      if (openFlipped && displayCards[targetIndex]) {
        markCardRevealed(displayCards[targetIndex].id);
      }
    },
    [clearSelection, safeIndex, totalCards, displayCards, markCardRevealed]
  );

  const handleRestart = useCallback(() => {
    if (readOnlyRecipient && hasSubmittedLocked) return;
    clearSelection();
    setDirection(-1);
    setCurrentIndex(0);
    setIsFlipped(false);
    setRevealedIds([]);
    setPreviewOrderIds(null);
    setCompleted(false);
    setShowComparison(false);
    setShowChallengeIndex(false);
    const empty = createEmptyPlayProgress();
    setPlayProgress(empty);
    saveDeckPlayProgress(storageDeckId, empty);
  }, [clearSelection, storageDeckId, readOnlyRecipient, hasSubmittedLocked]);

  const handleMakeOwnCopy = useCallback(() => {
    clearSelection();
    const created = createFreshDeckInstance(deck);
    if (onCreateOwnCopy) {
      onCreateOwnCopy(created.instanceId, deck.id);
    }
  }, [clearSelection, deck, onCreateOwnCopy]);

  const handleShuffle = () => {
    clearSelection();
    if (isEditMode) {
      persistDeck((prev) => ({
        ...prev,
        cards: shuffleArray(prev.cards),
      }));
    } else {
      setPreviewOrderIds(shuffleArray(displayCards.map((c) => c.id)));
    }
    setCurrentIndex(0);
    setIsFlipped(false);
    setCompleted(false);
  };

  const handleAddCard = () => {
    clearSelection();
    const newCard = createNewCardForDeck(deck.kind, deckState.cards.length);
    const nextLen = deckState.cards.length + 1;
    persistDeck((prev) => ({
      ...prev,
      cards: [...prev.cards, newCard],
    }));
    setCompleted(false);
    setDirection(1);
    setCurrentIndex(nextLen - 1);
    setIsFlipped(true);
  };

  const handleRemoveCardById = (cardId: string) => {
    if (deckState.cards.length <= 1) return;
    clearSelection();
    const removedIdx = deckState.cards.findIndex((c) => c.id === cardId);
    const remainingCount = deckState.cards.length - 1;
    persistDeck((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
    }));
    if (removedIdx <= safeIndex) {
      setCurrentIndex(Math.max(0, Math.min(safeIndex, remainingCount - 1)));
    }
    setIsFlipped(false);
  };

  const handleConfirmReorder = useCallback(
    (reorderedCards: DeckCardItem[]) => {
      clearSelection();
      const activeId = activeCard?.id;
      persistDeck((prev) => ({ ...prev, cards: reorderedCards }));
      if (activeId) {
        const nextIdx = reorderedCards.findIndex((c) => c.id === activeId);
        if (nextIdx >= 0) {
          setCurrentIndex(nextIdx);
        }
      }
      setIsReorderOpen(false);
    },
    [activeCard?.id, clearSelection, persistDeck]
  );

  const handleUndo = useCallback(() => {
    clearSelection();
    const currentId = activeCard?.id;
    const restored = undoDeck();
    if (!restored) return;
    setPreviewOrderIds(null);
    if (currentId) {
      const nextIdx = restored.cards.findIndex((c) => c.id === currentId);
      if (nextIdx >= 0) {
        setCurrentIndex(nextIdx);
        return;
      }
    }
    setCurrentIndex((prev) =>
      Math.max(0, Math.min(prev, Math.max(restored.cards.length - 1, 0)))
    );
  }, [activeCard?.id, clearSelection, undoDeck]);

  const handleRedo = useCallback(() => {
    clearSelection();
    const currentId = activeCard?.id;
    const restored = redoDeck();
    if (!restored) return;
    setPreviewOrderIds(null);
    if (currentId) {
      const nextIdx = restored.cards.findIndex((c) => c.id === currentId);
      if (nextIdx >= 0) {
        setCurrentIndex(nextIdx);
        return;
      }
    }
    setCurrentIndex((prev) =>
      Math.max(0, Math.min(prev, Math.max(restored.cards.length - 1, 0)))
    );
  }, [activeCard?.id, clearSelection, redoDeck]);

  // Interactive Preview handlers (recipient answers -> separate playProgress)
  const handleChangeQuestionAnswer = (answer: string) => {
    if (!activeCard) return;
    const cardId = activeCard.id;
    persistProgress((prev) => {
      const nextQuestions = { ...prev.questions };
      if (answer.length > 0) {
        nextQuestions[cardId] = answer;
      } else {
        delete nextQuestions[cardId];
      }
      return {
        ...prev,
        questions: nextQuestions,
      };
    });
  };

  const handleSelectThisOrThat = (choice: 'A' | 'B') => {
    if (!activeCard) return;
    persistProgress((prev) => ({
      ...prev,
      thisOrThat: {
        ...prev.thisOrThat,
        [activeCard.id]: {
          choice,
          reason: prev.thisOrThat[activeCard.id]?.reason ?? '',
        },
      },
    }));
  };

  const handleChangeThisOrThatReason = (reason: string) => {
    if (!activeCard) return;
    persistProgress((prev) => {
      const existing = prev.thisOrThat[activeCard.id];
      if (!existing) return prev;
      return {
        ...prev,
        thisOrThat: {
          ...prev.thisOrThat,
          [activeCard.id]: { ...existing, reason },
        },
      };
    });
  };

  const handleVoteMoreLikely = (vote: 'A' | 'B') => {
    if (!activeCard) return;
    persistProgress((prev) => ({
      ...prev,
      moreLikely: {
        ...prev.moreLikely,
        [activeCard.id]: vote,
      },
    }));
  };

  const handleToggleChallengeDone = () => {
    if (!activeCard) return;
    persistProgress((prev) => {
      const exists = prev.completedChallengeIds.includes(activeCard.id);
      return {
        ...prev,
        completedChallengeIds: exists
          ? prev.completedChallengeIds.filter((id) => id !== activeCard.id)
          : [...prev.completedChallengeIds, activeCard.id],
      };
    });
  };

  // Creator answer handlers (Edit mode -> SavedDeckState.creatorAnswers, supports Undo/Redo)
  const handleChangeCreatorQuestionAnswer = (answer: string) => {
    if (!activeCard) return;
    const cardId = activeCard.id;
    persistDeck(
      (prev) => {
        const nextQuestions = { ...prev.creatorAnswers.questions };
        if (answer.length > 0) {
          nextQuestions[cardId] = answer;
        } else {
          delete nextQuestions[cardId];
        }
        return {
          ...prev,
          creatorAnswers: {
            ...prev.creatorAnswers,
            questions: nextQuestions,
          },
        };
      },
      `creator-question:${cardId}`
    );
  };

  const handleSelectCreatorThisOrThat = (choice: 'A' | 'B') => {
    if (!activeCard) return;
    const cardId = activeCard.id;
    persistDeck((prev) => {
      const current = prev.creatorAnswers.thisOrThat[cardId];
      const nextMap = { ...prev.creatorAnswers.thisOrThat };
      if (current?.choice === choice) {
        delete nextMap[cardId];
      } else {
        nextMap[cardId] = {
          choice,
          reason: current?.reason ?? '',
        };
      }
      return {
        ...prev,
        creatorAnswers: {
          ...prev.creatorAnswers,
          thisOrThat: nextMap,
        },
      };
    });
  };

  const handleChangeCreatorThisOrThatReason = (reason: string) => {
    if (!activeCard) return;
    const cardId = activeCard.id;
    persistDeck(
      (prev) => {
        const existing = prev.creatorAnswers.thisOrThat[cardId];
        if (!existing) return prev;
        return {
          ...prev,
          creatorAnswers: {
            ...prev.creatorAnswers,
            thisOrThat: {
              ...prev.creatorAnswers.thisOrThat,
              [cardId]: { ...existing, reason },
            },
          },
        };
      },
      `creator-tot-reason:${cardId}`
    );
  };

  const handleVoteCreatorMoreLikely = (vote: 'A' | 'B') => {
    if (!activeCard) return;
    const cardId = activeCard.id;
    persistDeck((prev) => {
      const nextMap = { ...prev.creatorAnswers.moreLikely };
      if (nextMap[cardId] === vote) {
        delete nextMap[cardId];
      } else {
        nextMap[cardId] = vote;
      }
      return {
        ...prev,
        creatorAnswers: {
          ...prev.creatorAnswers,
          moreLikely: nextMap,
        },
      };
    });
  };

  const handleToggleCreatorChallengeDone = () => {
    if (!activeCard) return;
    const cardId = activeCard.id;
    persistDeck((prev) => {
      const exists = prev.creatorAnswers.completedChallengeIds.includes(cardId);
      return {
        ...prev,
        creatorAnswers: {
          ...prev.creatorAnswers,
          completedChallengeIds: exists
            ? prev.creatorAnswers.completedChallengeIds.filter((id) => id !== cardId)
            : [...prev.creatorAnswers.completedChallengeIds, cardId],
        },
      };
    });
  };

  // Keyboard navigation in Preview mode and Undo/Redo shortcuts in Edit mode
  useEffect(() => {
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

      if (!readOnlyRecipient) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) {
            handleRedo();
          } else {
            handleUndo();
          }
          return;
        }
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          handleRedo();
          return;
        }
      }
      if (isEditMode) return;

      if (completed) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (
        e.key === ' ' &&
        target?.tagName !== 'BUTTON' &&
        target?.getAttribute('role') !== 'button'
      ) {
        e.preventDefault();
        handleToggleFlip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [completed, isEditMode, readOnlyRecipient, handleNext, handlePrev, handleToggleFlip, handleUndo, handleRedo]);

  const handleCardDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (isEditMode) return;
    if (info.offset.x < -70) {
      handleNext();
    } else if (info.offset.x > 70 && safeIndex > 0) {
      handlePrev();
    }
  };

  const frontTapeId = activeCard ? `deck-tape-front-${activeCard.id}` : 'deck-tape-front';
  const backTapeId = activeCard ? `deck-tape-back-${activeCard.id}` : 'deck-tape-back';
  const isFrontTapeSelected = isEditMode && selectedId === frontTapeId;
  const isBackTapeSelected = isEditMode && selectedId === backTapeId;
  const activeTone: TapeTone = activeCard?.tone ?? 'lavender';
  const activePalette = getWhiskerPalette(activeTone);
  const isActiveChallengeDone = activeCard
    ? completedChallengeSet.has(activeCard.id)
    : false;

  const isActiveCreatorChallengeDone = activeCard
    ? deckState.creatorAnswers.completedChallengeIds.includes(activeCard.id)
    : false;

  // Taller card frame for interactive choices/voting/challenge/answer inputs so nothing clips on mobile
  const cardHeightClass =
    deck.kind === 'questions'
      ? isEditMode
        ? 'h-[430px] sm:h-[455px]'
        : 'h-[420px] sm:h-[445px]'
      : deck.kind === 'this-or-that'
        ? isEditMode
          ? 'h-[520px] sm:h-[540px]'
          : 'h-[450px] sm:h-[465px]'
        : isEditMode
          ? 'h-[470px] sm:h-[490px]'
          : 'h-[415px] sm:h-[435px]';

  const flipToBackLabel =
    deck.kind === 'this-or-that'
      ? isEditMode
        ? 'Edit choices →'
        : 'See choices →'
      : deck.kind === 'more-likely'
        ? isEditMode
          ? 'Edit scenario →'
          : 'Reveal →'
        : deck.kind === 'challenges'
          ? isEditMode
            ? 'Edit challenge →'
            : 'Open dare →'
          : isEditMode
            ? 'Flip to question →'
            : 'Reveal →';

  const backFooterHint = isEditMode
    ? 'Tap text or tape to edit'
    : deck.kind === 'this-or-that'
      ? playProgress.thisOrThat[activeCard?.id ?? '']
        ? 'Choice saved · tap Next'
        : 'Pick either option'
      : deck.kind === 'more-likely'
        ? playProgress.moreLikely[activeCard?.id ?? '']
          ? 'Vote recorded'
          : 'Tap a name to vote'
        : deck.kind === 'challenges'
          ? isActiveChallengeDone
            ? 'Marked complete'
            : 'Try it anytime'
          : playProgress.questions[activeCard?.id ?? '']?.trim()
            ? 'Answer saved'
            : 'Take your time';

  const completionStatText = useMemo(() => {
    if (deck.kind === 'this-or-that') {
      const count = displayCards.filter((c) => Boolean(playProgress.thisOrThat[c.id])).length;
      return `${count} of ${totalCards} answered`;
    }
    if (deck.kind === 'more-likely') {
      const count = displayCards.filter((c) => Boolean(playProgress.moreLikely[c.id])).length;
      return `${count} of ${totalCards} answered`;
    }
    if (deck.kind === 'challenges') {
      return `${completedChallengeCount} of ${totalCards} completed`;
    }
    const count = displayCards.filter((c) => Boolean(playProgress.questions[c.id]?.trim())).length;
    return count > 0
      ? `${count} of ${totalCards} answered`
      : `${Math.max(revealedIds.length, totalCards)} of ${totalCards} cards seen`;
  }, [
    deck.kind,
    displayCards,
    playProgress.thisOrThat,
    playProgress.moreLikely,
    playProgress.questions,
    completedChallengeCount,
    revealedIds.length,
    totalCards,
  ]);

  const handleDeckBack = useCallback((): boolean => {
    if (showComparison) {
      if (compareIndex > 0) {
        setCompareDirection(-1);
        setCompareIndex((idx) => Math.max(0, idx - 1));
        return true;
      }
      setShowComparison(false);
      return true;
    }
    if (completed) {
      setCompleted(false);
      setCurrentIndex(Math.max(0, totalCards - 1));
      return true;
    }
    if (safeIndex > 0) {
      handlePrev();
      return true;
    }
    onBackToCatalogue();
    return true;
  }, [showComparison, compareIndex, completed, totalCards, safeIndex, handlePrev, onBackToCatalogue]);

  useBackHandler(handleDeckBack, true);

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
      <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

      {/* Compact balanced top navigation with Edit | Preview and stacked Undo/Redo + Share */}
      <header
        data-editor-top-bar="true"
        className="sticky top-0 z-30 bg-[#FBF8F1]/92 backdrop-blur-sm border-b border-[#2E2925]/8 px-3 sm:px-5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5"
      >
        <div className="w-full max-w-5xl mx-auto grid grid-cols-[1fr_auto_1fr] items-start gap-2">
          <div className="justify-self-start pt-0.5">
            <button
              type="button"
              onClick={handleDeckBack}
              aria-label="Back"
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-[#FFFDF8] border border-[#2E2925]/10 text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors shadow-2xs shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="justify-self-center pt-0.5">
            {!readOnlyRecipient && (
              <div
                role="group"
                aria-label="Deck editor mode"
                className="inline-flex items-center p-1 rounded-full bg-[#EFE9DD] border border-[#2E2925]/10"
              >
                <button
                  type="button"
                  aria-pressed={editorMode === 'edit'}
                  onClick={() => onChangeEditorMode('edit')}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 min-h-[32px] sm:min-h-[34px] px-2.5 sm:px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    editorMode === 'edit'
                      ? 'bg-[#2E2925] text-[#FFFDF8] shadow-xs'
                      : 'text-[#5C534B] hover:text-[#2E2925]'
                  }`}
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  aria-pressed={editorMode === 'preview'}
                  onClick={() => onChangeEditorMode('preview')}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 min-h-[32px] sm:min-h-[34px] px-2.5 sm:px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    editorMode === 'preview'
                      ? 'bg-[#2E2925] text-[#FFFDF8] shadow-xs'
                      : 'text-[#5C534B] hover:text-[#2E2925]'
                  }`}
                >
                  <Eye className="w-3 h-3" aria-hidden="true" />
                  <span>Preview</span>
                </button>
              </div>
            )}
          </div>

          <div className="justify-self-end flex flex-col items-center gap-1.5 w-[82px] sm:w-[88px] shrink-0">
            {!readOnlyRecipient && (
              <>
                <UndoRedoControls
                  canUndo={canUndo}
                  canRedo={canRedo}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                />
                {shareButton && (
                  <div className="w-full flex items-center justify-center">
                    {shareButton}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {isEditMode && saveNotice === 'saved' && (
          <div className="w-full max-w-5xl mx-auto flex justify-center pt-1">
            <span
              role="status"
              className="inline-flex items-center min-h-[26px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/8 text-[11px] text-[#5B7859] whitespace-nowrap"
            >
              Saved
            </span>
          </div>
        )}
      </header>

      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-5 sm:px-8 py-6 sm:py-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col">
        <AnimatePresence mode="wait">
          {!completed && activeCard ? (
            <motion.section
              key="deck-play"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-lg mx-auto my-auto flex flex-col items-center"
            >
              {showFreshCopyBanner && (
                <div
                  role="status"
                  className="w-full mb-4 rounded-xl bg-[#F3F8F2] border border-[#6C8E68]/22 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left text-xs text-[#3C563B]"
                >
                  <span className="leading-snug">
                    Fresh copy started. Your data stays private.
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFreshCopyBanner(false)}
                    aria-label="Dismiss notice"
                    className="inline-flex items-center justify-center min-w-[32px] min-h-[32px] rounded-full hover:bg-[#E2EFE0] transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Deck Header (Title, Dedication, and Participant Names for More-Likely decks) */}
              <div className="w-full text-center mb-5 space-y-1">
                <EditableText
                  id="deck-title"
                  as="h1"
                  label="Deck title"
                  maxLength={80}
                  value={deckState.title}
                  onChange={(next) =>
                    persistDeck((prev) => ({ ...prev, title: next }), 'deck-title')
                  }
                  className="text-2xl sm:text-3xl font-medium text-[#2E2925] text-center"
                  style={{ fontFamily: 'var(--font-serif-story)' }}
                />

                {(deckState.introMessage || isEditMode) && (
                  <div className="max-w-md mx-auto">
                    <EditableText
                      id="deck-intro-message"
                      as="p"
                      label="Introductory message"
                      placeholder="Add a short intro line"
                      maxLength={240}
                      value={deckState.introMessage}
                      onChange={(next) =>
                        persistDeck((prev) => ({ ...prev, introMessage: next }), 'deck-intro')
                      }
                      className="text-xs sm:text-sm text-[#645B53] text-center leading-relaxed"
                    />
                  </div>
                )}

                {(deckState.recipientNote || isEditMode) && (
                  <div className="max-w-xs mx-auto">
                    <EditableText
                      id="deck-dedication"
                      as="p"
                      label="Dedication"
                      placeholder="Add dedication (e.g. For Maya ♡)"
                      maxLength={90}
                      value={deckState.recipientNote}
                      onChange={(next) =>
                        persistDeck(
                          (prev) => ({ ...prev, recipientNote: next }),
                          'deck-dedication'
                        )
                      }
                      className="text-lg text-[#B56E6E] text-center"
                      style={{ fontFamily: 'var(--font-handwritten)' }}
                    />
                  </div>
                )}

                {/* Custom participant names bar (Edit mode for Who Is More Likely To?) */}
                {deck.kind === 'more-likely' && isEditMode && (
                  <div className="pt-2 flex items-center justify-center gap-2 text-xs text-[#645B53]">
                    <span>Players:</span>
                    <div className="w-24">
                      <EditableText
                        id="deck-header-participant-0"
                        as="span"
                        label="Person 1"
                        maxLength={28}
                        value={deckState.participants[0]}
                        onChange={(next) => updateParticipantName(0, next)}
                        className="block text-xs font-medium text-[#2E2925] text-center"
                      />
                    </div>
                    <span aria-hidden="true" className="text-[#B5AAA0]">
                      &amp;
                    </span>
                    <div className="w-24">
                      <EditableText
                        id="deck-header-participant-1"
                        as="span"
                        label="Person 2"
                        maxLength={28}
                        value={deckState.participants[1]}
                        onChange={(next) => updateParticipantName(1, next)}
                        className="block text-xs font-medium text-[#2E2925] text-center"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-3 flex items-center justify-between text-xs text-[#645B53] tabular-nums">
                  <span>
                    Card {safeIndex + 1} of {totalCards}
                    {deck.kind === 'challenges' && !isEditMode && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-[#4B6E48]">
                          {completedChallengeCount} done
                        </span>
                      </>
                    )}
                  </span>
                  <span>{progressPercent}%</span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={safeIndex + 1}
                  aria-valuemin={1}
                  aria-valuemax={totalCards}
                  aria-label={`Card ${safeIndex + 1} of ${totalCards}`}
                  className="mt-2 w-full h-1.5 rounded-full bg-[#E8E0D3] overflow-hidden"
                >
                  <motion.div
                    className="h-full rounded-full bg-[#B56E6E]"
                    initial={false}
                    animate={{ width: `${progressPercent}%` }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>

              {/* Tactile Stacked Card Area */}
              <div
                className={`relative w-full max-w-[390px] sm:max-w-[430px] ${cardHeightClass} flex items-center justify-center my-2`}
              >
                {safeIndex + 2 < totalCards && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-6 top-5 bottom-0 rounded-2xl bg-[#EFE9DD] border border-[#3A322C]/10 rotate-[3.5deg] pointer-events-none"
                  />
                )}
                {safeIndex + 1 < totalCards && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-3 top-2.5 bottom-0.5 rounded-2xl bg-[#F6EFE4] border border-[#3A322C]/12 -rotate-[2.2deg] pointer-events-none"
                  />
                )}

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeCard.id}
                    initial={{ opacity: 0, x: direction * 36, rotate: direction * 2 }}
                    animate={{ opacity: 1, x: 0, rotate: 0 }}
                    exit={{ opacity: 0, x: direction * -36, rotate: direction * -2 }}
                    transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                    drag={isEditMode ? false : 'x'}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.22}
                    onDragEnd={handleCardDragEnd}
                    className={`relative z-10 w-full ${cardHeightClass} deck-perspective`}
                  >
                    <motion.div
                      animate={{ rotateY: isFlipped ? 180 : 0 }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="relative w-full h-full deck-preserve-3d"
                    >
                      {/* FRONT FACE */}
                      <div
                        role={isEditMode ? undefined : 'button'}
                        tabIndex={isEditMode || isFlipped ? -1 : 0}
                        aria-hidden={isFlipped}
                        onClick={() => {
                          if (!isEditMode && !isFlipped) handleToggleFlip();
                        }}
                        onKeyDown={(e) => {
                          if (
                            !isEditMode &&
                            !isFlipped &&
                            (e.key === 'Enter' || e.key === ' ')
                          ) {
                            e.preventDefault();
                            handleToggleFlip();
                          }
                        }}
                        aria-label={
                          isEditMode
                            ? undefined
                            : `Card ${safeIndex + 1}: ${activeCard.frontLabel}. Tap to flip.`
                        }
                        className={`absolute inset-0 deck-backface-hidden rounded-2xl paper-card p-6 sm:p-8 flex flex-col justify-between ${
                          isEditMode ? '' : 'cursor-pointer'
                        } ${isFlipped ? 'pointer-events-none' : ''}`}
                        style={{
                          backgroundColor: activePalette.cardBg,
                          borderColor: activePalette.border,
                        }}
                      >
                        {/* Washi tape — customizable palette in Edit mode */}
                        <div
                          ref={frontTapeRef}
                          data-inline-editable="true"
                          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
                        >
                          {isEditMode ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectElement(isFrontTapeSelected ? null : frontTapeId);
                              }}
                              aria-label="Customize card palette"
                              className={`washi-tape block w-20 h-5 rounded-[2px] -rotate-1 hover:scale-105 transition-transform ${
                                isFrontTapeSelected
                                  ? 'ring-2 ring-[#B56E6E] ring-offset-2'
                                  : ''
                              }`}
                              style={{ backgroundColor: activePalette.tapeRgba }}
                            />
                          ) : (
                            <span
                              className="washi-tape block w-20 h-5 rounded-[2px] -rotate-1"
                              style={{ backgroundColor: activePalette.tapeRgba }}
                              aria-hidden="true"
                            />
                          )}

                          <FloatingEditorPopover
                            anchorRef={frontTapeRef}
                            open={isFrontTapeSelected && !isFlipped}
                          >
                            <div className="w-[280px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-xl p-3.5 space-y-2.5">
                              <TapeTonePicker
                                label="Card color"
                                value={activeTone}
                                onChange={(tone) => updateActiveCard({ tone })}
                              />
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={clearSelection}
                                  className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium"
                                >
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                  <span>Done</span>
                                </button>
                              </div>
                            </div>
                          </FloatingEditorPopover>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs text-[#7B7167] tabular-nums">
                          <div className="min-w-0 flex-1 flex items-center gap-1.5">
                            <EditableText
                              id={`deck-front-label-${activeCard.id}`}
                              as="span"
                              label="Card label"
                              maxLength={44}
                              value={activeCard.frontLabel}
                              onChange={(next) => updateActiveCard({ frontLabel: next })}
                              className="text-xs text-[#7B7167]"
                            />
                            {deck.kind === 'challenges' &&
                              !isEditMode &&
                              isActiveChallengeDone && (
                                <span className="inline-flex items-center gap-1 text-[#4B6E48] font-medium shrink-0">
                                  <span aria-hidden="true">·</span>
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                  <span>Done</span>
                                </span>
                              )}
                          </div>
                          <span className="shrink-0">
                            {String(safeIndex + 1).padStart(2, '0')} /{' '}
                            {String(totalCards).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="my-auto py-4 text-center space-y-3">
                          <span
                            className="inline-block text-2xl"
                            style={{ color: activePalette.accent }}
                            aria-hidden="true"
                          >
                            ✦
                          </span>
                          <EditableText
                            id={`deck-front-teaser-${activeCard.id}`}
                            as="p"
                            multiline
                            label="Front teaser"
                            maxLength={140}
                            value={activeCard.frontTeaser}
                            onChange={(next) => updateActiveCard({ frontTeaser: next })}
                            className="text-2xl sm:text-[1.7rem] leading-snug text-[#2E2925] text-center"
                            style={{ fontFamily: 'var(--font-serif-story)' }}
                          />
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#2E2925]/8 text-xs text-[#645B53]">
                          <span
                            className="text-base text-[#7B7167]"
                            style={{ fontFamily: 'var(--font-handwritten)' }}
                          >
                            {isEditMode ? 'tap text or tape to edit' : 'tap card to flip'}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFlip();
                            }}
                            className="min-h-[36px] px-1 font-medium text-[#2E2925] hover:underline whitespace-nowrap"
                          >
                            {flipToBackLabel}
                          </button>
                        </div>
                      </div>

                      {/* BACK FACE (Type-Specific Interactive Content) */}
                      <div
                        role={isEditMode ? undefined : 'button'}
                        tabIndex={isEditMode || !isFlipped ? -1 : 0}
                        aria-hidden={!isFlipped}
                        onClick={() => {
                          if (!isEditMode && isFlipped) handleToggleFlip();
                        }}
                        onKeyDown={(e) => {
                          if (
                            !isEditMode &&
                            isFlipped &&
                            e.target === e.currentTarget &&
                            (e.key === 'Enter' || e.key === ' ')
                          ) {
                            e.preventDefault();
                            handleToggleFlip();
                          }
                        }}
                        aria-label={
                          isEditMode
                            ? undefined
                            : `${activeCard.question}. Tap card background to flip back.`
                        }
                        className={`absolute inset-0 deck-backface-hidden deck-rotate-y-180 rounded-2xl paper-card p-5 sm:p-7 flex flex-col justify-between bg-[#FFFDF8] ${
                          isEditMode ? '' : 'cursor-pointer'
                        } ${!isFlipped ? 'pointer-events-none' : ''}`}
                      >
                        {/* Washi tape on back face — also customizable in Edit mode */}
                        <div
                          ref={backTapeRef}
                          data-inline-editable="true"
                          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
                        >
                          {isEditMode ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectElement(isBackTapeSelected ? null : backTapeId);
                              }}
                              aria-label="Customize card color"
                              className={`washi-tape block w-20 h-5 rounded-[2px] rotate-1 hover:scale-105 transition-transform ${
                                isBackTapeSelected
                                  ? 'ring-2 ring-[#B56E6E] ring-offset-2'
                                  : ''
                              }`}
                              style={{ backgroundColor: activePalette.tapeRgba }}
                            />
                          ) : (
                            <span
                              className="washi-tape block w-20 h-5 rounded-[2px] rotate-1 pointer-events-none"
                              style={{ backgroundColor: activePalette.tapeRgba }}
                              aria-hidden="true"
                            />
                          )}

                          <FloatingEditorPopover
                            anchorRef={backTapeRef}
                            open={isBackTapeSelected && isFlipped}
                          >
                            <div className="w-[280px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-xl p-3.5 space-y-2.5">
                              <TapeTonePicker
                                label="Card color"
                                value={activeTone}
                                onChange={(tone) => updateActiveCard({ tone })}
                              />
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={clearSelection}
                                  className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium"
                                >
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                  <span>Done</span>
                                </button>
                              </div>
                            </div>
                          </FloatingEditorPopover>
                        </div>

                        <div className="flex items-center justify-between text-xs text-[#8C8278] tabular-nums shrink-0">
                          <span style={{ color: activePalette.accent }}>
                            {activeCard.frontLabel}
                          </span>
                          <span>
                            {String(safeIndex + 1).padStart(2, '0')} /{' '}
                            {String(totalCards).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="flex-1 flex flex-col justify-center overflow-y-auto px-0.5">
                          <DeckBackContent
                            kind={deck.kind}
                            card={activeCard}
                            participants={deckState.participants}
                            isEditMode={isEditMode}
                            questionAnswer={playProgress.questions[activeCard.id]}
                            thisOrThatSelection={playProgress.thisOrThat[activeCard.id]}
                            moreLikelyVote={playProgress.moreLikely[activeCard.id]}
                            isChallengeDone={isActiveChallengeDone}
                            creatorQuestionAnswer={deckState.creatorAnswers.questions[activeCard.id]}
                            creatorThisOrThatSelection={
                              deckState.creatorAnswers.thisOrThat[activeCard.id]
                            }
                            creatorMoreLikelyVote={
                              deckState.creatorAnswers.moreLikely[activeCard.id]
                            }
                            isCreatorChallengeDone={isActiveCreatorChallengeDone}
                            onUpdateCard={updateActiveCard}
                            onUpdateParticipant={updateParticipantName}
                            onChangeQuestionAnswer={handleChangeQuestionAnswer}
                            onSelectThisOrThat={handleSelectThisOrThat}
                            onChangeThisOrThatReason={handleChangeThisOrThatReason}
                            onVoteMoreLikely={handleVoteMoreLikely}
                            onToggleChallengeDone={handleToggleChallengeDone}
                            onChangeCreatorQuestionAnswer={handleChangeCreatorQuestionAnswer}
                            onSelectCreatorThisOrThat={handleSelectCreatorThisOrThat}
                            onChangeCreatorThisOrThatReason={handleChangeCreatorThisOrThatReason}
                            onVoteCreatorMoreLikely={handleVoteCreatorMoreLikely}
                            onToggleCreatorChallengeDone={handleToggleCreatorChallengeDone}
                          />
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#2E2925]/8 text-xs text-[#8C8278] shrink-0">
                          <span>{backFooterHint}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFlip();
                            }}
                            className="min-h-[36px] px-1 text-[#5C534B] hover:text-[#2E2925] whitespace-nowrap"
                          >
                            Flip back
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Ergonomic Thumb-Zone Navigation Controls */}
              <div className="w-full max-w-[430px] mt-6 flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={safeIndex === 0}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-4 sm:px-5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFlip}
                  className="inline-flex items-center justify-center min-h-[48px] px-4 rounded-full text-sm font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#EFE9DD] transition-colors whitespace-nowrap shrink-0"
                >
                  {isFlipped ? 'Flip back' : 'Flip card'}
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-5 sm:px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{safeIndex + 1 === totalCards ? 'Finish' : 'Next'}</span>
                  {safeIndex + 1 === totalCards ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Contextual Edit Controls (two centred pill-free rows) vs Preview Utilities */}
              {isEditMode ? (
                <div className="mt-5 w-full max-w-[430px] flex flex-col items-center gap-1 text-xs text-[#6B6158]">
                  {/* Row 1: Add card, Reorder, Shuffle */}
                  <div className="flex flex-wrap items-center justify-center gap-x-6 sm:gap-x-8 gap-y-1">
                    <button
                      type="button"
                      onClick={handleAddCard}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-[#5C534B] font-medium hover:text-[#2E2925] transition-all duration-150 active:scale-95 active:opacity-70 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Add card</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        clearSelection();
                        setIsReorderOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-[#5C534B] font-medium hover:text-[#2E2925] transition-all duration-150 active:scale-95 active:opacity-70 whitespace-nowrap"
                    >
                      <ArrowUpDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Reorder</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShuffle}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-[#5C534B] font-medium hover:text-[#2E2925] transition-all duration-150 active:scale-95 active:opacity-70 whitespace-nowrap"
                    >
                      <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Shuffle</span>
                    </button>
                  </div>

                  {/* Row 2: Remove */}
                  {deckState.cards.length > 1 && (
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveCardById(activeCard.id)}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-[#9E4B4B] font-medium hover:text-[#7F3434] transition-all duration-150 active:scale-95 active:opacity-70 whitespace-nowrap"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}

                </div>
              ) : readOnlyRecipient ? null : (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#7B7167]">
                  <>
                    <button
                      type="button"
                      onClick={handleShuffle}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 hover:text-[#2E2925] transition-colors whitespace-nowrap"
                    >
                      <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Shuffle</span>
                    </button>
                    <span aria-hidden="true" className="text-[#C7BEB3]">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 hover:text-[#2E2925] transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Restart deck</span>
                    </button>
                    {deck.kind === 'challenges' && (
                      <>
                        <span aria-hidden="true" className="text-[#C7BEB3]">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowChallengeIndex((prev) => !prev)}
                          aria-expanded={showChallengeIndex}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-[#4B6E48] hover:text-[#2E472D] font-medium transition-colors whitespace-nowrap tabular-nums"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            All challenges ({completedChallengeCount}/{totalCards})
                          </span>
                        </button>
                      </>
                    )}
                  </>
                </div>
              )}

              {/* Preview-Mode Challenge Revisit Tray (Friendship Challenges) */}
              <AnimatePresence>
                {!isEditMode && deck.kind === 'challenges' && showChallengeIndex && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.2 }}
                    className="w-full max-w-[430px] mt-5 paper-card rounded-2xl p-4"
                  >
                    <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[#2E2925]/8">
                      <span className="text-xs font-medium text-[#5C534B] tabular-nums">
                        Revisit challenges · {completedChallengeCount} of {totalCards} completed
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowChallengeIndex(false)}
                        className="text-xs text-[#7B7167] hover:text-[#2E2925] min-h-[32px] px-2"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                      {displayCards.map((card, idx) => {
                        const done = completedChallengeSet.has(card.id);
                        const isCurrent = idx === safeIndex;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => {
                              handleJumpToCard(idx, true);
                              setShowChallengeIndex(false);
                            }}
                            className={`w-full min-h-[44px] text-left rounded-xl px-3 py-2 border flex items-center gap-2.5 transition-colors ${
                              isCurrent
                                ? 'bg-[#F5EFE4] border-[#2E2925]/20'
                                : 'bg-[#FFFDF8] border-[#2E2925]/8 hover:bg-[#F7F1E7]'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2
                                className="w-4 h-4 text-[#4B6E48] shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Circle
                                className="w-4 h-4 text-[#B5AAA0] shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="text-xs sm:text-sm text-[#2E2925] truncate flex-1">
                              {card.question}
                            </span>
                            <span className="text-[11px] text-[#8C8278] shrink-0">
                              {card.challengeCategory ?? card.frontLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          ) : (
            /* COMPLETED STATE: compact summary or dedicated comparison view */
            showComparison ? (
              (() => {
                const safeCompareIdx = Math.min(compareIndex, Math.max(totalCards - 1, 0));
                const compareCard = displayCards[safeCompareIdx] ?? displayCards[0];
                const comparePercent =
                  totalCards > 0
                    ? Math.round(((safeCompareIdx + 1) / totalCards) * 100)
                    : 0;
                const comparePalette = getWhiskerPalette(compareCard?.tone ?? 'lavender');

                return (
                  <motion.section
                    key="deck-comparison"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full max-w-lg mx-auto my-auto flex flex-col items-center pb-0"
                  >
                    {/* Header with arrow-only back button to return to completion screen */}
                    <div className="w-full flex items-center justify-between mb-3">
                      <button
                        type="button"
                        onClick={() => setShowComparison(false)}
                        aria-label="Back to completion"
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 rounded-full bg-[#FFFDF8] border border-[#2E2925]/10 text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors shadow-2xs shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <div className="text-center min-w-0 px-2 flex-1">
                        <EditableText
                          id="deck-compare-heading"
                          as="h2"
                          label="Comparison heading"
                          maxLength={80}
                          value={deckState.compareHeading || 'Compare Choices'}
                          onChange={(next) =>
                            persistDeck(
                              (prev) => ({ ...prev, compareHeading: next }),
                              'deck-cmp-head'
                            )
                          }
                          className="text-xl sm:text-2xl font-medium text-[#2E2925] truncate text-center"
                          style={{ fontFamily: 'var(--font-serif-story)' }}
                        />
                        <div className="text-[11px] text-[#7B7167] tabular-nums flex items-center justify-center gap-1 flex-wrap">
                          <EditableText
                            id="deck-compare-desc"
                            as="span"
                            label="Comparison description"
                            maxLength={120}
                            value={deckState.compareDescription || deckState.title}
                            onChange={(next) =>
                              persistDeck(
                                (prev) => ({ ...prev, compareDescription: next }),
                                'deck-cmp-desc'
                              )
                            }
                            className="text-[11px] text-[#7B7167]"
                          />
                          <span aria-hidden="true">·</span>
                          <span>
                            Card {safeCompareIdx + 1} of {totalCards}
                          </span>
                        </div>
                      </div>

                      <div className="w-11 shrink-0" aria-hidden="true" />
                    </div>

                    {/* Matching Deck Progress Indicator */}
                    <div className="w-full max-w-[390px] sm:max-w-[430px] mb-5">
                      <div className="flex items-center justify-between text-xs text-[#645B53] tabular-nums mb-1.5">
                        <span>
                          {String(safeCompareIdx + 1).padStart(2, '0')} /{' '}
                          {String(totalCards).padStart(2, '0')}
                        </span>
                        <span>{comparePercent}%</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuenow={safeCompareIdx + 1}
                        aria-valuemin={1}
                        aria-valuemax={totalCards}
                        aria-label={`Comparison card ${safeCompareIdx + 1} of ${totalCards}`}
                        className="w-full h-1.5 rounded-full bg-[#E8E0D3] overflow-hidden"
                      >
                        <motion.div
                          className="h-full rounded-full"
                          style={{ backgroundColor: comparePalette.accent }}
                          initial={false}
                          animate={{ width: `${comparePercent}%` }}
                          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        />
                      </div>
                    </div>

                    {/* Tactile Stacked Deck Comparison Card */}
                    {compareCard && (
                      <div className="relative w-full max-w-[390px] sm:max-w-[430px] h-[440px] sm:h-[465px] flex items-center justify-center my-2">
                        {safeCompareIdx + 2 < totalCards && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-x-6 top-5 bottom-0 rounded-2xl bg-[#EFE9DD] border border-[#3A322C]/10 rotate-[3.5deg] pointer-events-none"
                          />
                        )}
                        {safeCompareIdx + 1 < totalCards && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-x-3 top-2.5 bottom-0.5 rounded-2xl bg-[#F6EFE4] border border-[#3A322C]/12 -rotate-[2.2deg] pointer-events-none"
                          />
                        )}

                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={compareCard.id}
                            initial={{
                              opacity: 0,
                              x: compareDirection * 32,
                              rotate: compareDirection * 1.5,
                            }}
                            animate={{ opacity: 1, x: 0, rotate: 0 }}
                            exit={{
                              opacity: 0,
                              x: compareDirection * -32,
                              rotate: compareDirection * -1.5,
                            }}
                            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                            className="relative z-10 w-full h-full"
                          >
                            <DeckComparisonCardFace
                              kind={deck.kind}
                              card={compareCard}
                              index={safeCompareIdx}
                              total={totalCards}
                              participants={deckState.participants}
                              playProgress={playProgress}
                              creatorAnswers={deckState.creatorAnswers}
                            />
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    )}

                    {/* Previous & Next Deck Navigation */}
                    <div className="w-full max-w-[430px] mt-6 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (safeCompareIdx <= 0) return;
                          setCompareDirection(-1);
                          setCompareIndex((prev) => Math.max(prev - 1, 0));
                        }}
                        disabled={safeCompareIdx === 0}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                        <span>Previous</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (safeCompareIdx + 1 >= totalCards) {
                            setShowComparison(false);
                            return;
                          }
                          setCompareDirection(1);
                          setCompareIndex((prev) =>
                            Math.min(prev + 1, Math.max(totalCards - 1, 0))
                          );
                        }}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>
                          {safeCompareIdx + 1 === totalCards ? 'Done' : 'Next'}
                        </span>
                        {safeCompareIdx + 1 === totalCards ? (
                          <Check className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <p className="mt-5 text-[11px] text-[#8C8278] text-center max-w-sm leading-relaxed">
                      Your data stays private.
                    </p>

                    <WhiskerPageEnding className="mt-16 sm:mt-20 w-full" />
                  </motion.section>
                );
              })()
            ) : (
              <motion.section
                key="deck-complete"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-lg mx-auto my-auto pb-0"
              >
                <div className="paper-card rounded-2xl px-7 py-10 sm:px-10 sm:py-12 text-center relative">
                  <span
                    className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 rounded-[2px]"
                    style={{ backgroundColor: 'rgba(217, 155, 155, 0.55)' }}
                    aria-hidden="true"
                  />

                  <div className="flex justify-center mb-5">
                    <MochiCharacter mood="celebrating" size={108} />
                  </div>

                  <p className="text-xs text-[#8C8278] tabular-nums">
                    <span>{deckState.title}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{completionStatText}</span>
                  </p>

                  <div className="mt-3">
                    <EditableText
                      id="deck-complete-heading"
                      as="h2"
                      label="Completion heading"
                      maxLength={120}
                      value={deckState.completionHeading}
                      onChange={(next) =>
                        persistDeck(
                          (prev) => ({ ...prev, completionHeading: next }),
                          'complete-heading'
                        )
                      }
                      className="text-2xl sm:text-3xl font-medium text-[#2E2925] text-center"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    />
                  </div>

                  <div className="mt-3 max-w-md mx-auto">
                    <EditableText
                      id="deck-complete-message"
                      as="p"
                      multiline
                      label="Completion note"
                      maxLength={280}
                      value={deckState.completionMessage}
                      onChange={(next) =>
                        persistDeck(
                          (prev) => ({ ...prev, completionMessage: next }),
                          'complete-message'
                        )
                      }
                      className="text-sm sm:text-base text-[#5C534B] leading-relaxed text-center"
                    />
                  </div>

                  {(deckState.recipientNote || isEditMode) && (
                    <div className="mt-5 max-w-xs mx-auto">
                      <EditableText
                        id="deck-complete-recipient-note"
                        as="p"
                        label="Dedication"
                        placeholder="Add dedication"
                        maxLength={90}
                        value={deckState.recipientNote}
                        onChange={(next) =>
                          persistDeck(
                            (prev) => ({ ...prev, recipientNote: next }),
                            'deck-dedication'
                          )
                        }
                        className="text-2xl text-[#B56E6E] text-center"
                        style={{ fontFamily: 'var(--font-handwritten)' }}
                      />
                    </div>
                  )}

                  <p className="mt-6 text-xs sm:text-sm text-[#7B7167] leading-relaxed max-w-sm mx-auto">
                    See where your answers lined up—or start a fresh copy of this deck to
                    make your own version.
                  </p>

                  <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCompareIndex(0);
                        setCompareDirection(1);
                        setShowComparison(true);
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                    >
                      Compare Choices
                    </button>
                    <button
                      type="button"
                      onClick={handleMakeOwnCopy}
                      className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 rounded-full border border-[#2E2925]/18 bg-[#FFFDF8] text-[#2E2925] text-sm font-medium hover:bg-[#F4EFE4] transition-colors whitespace-nowrap shrink-0"
                    >
                      Make One for Yourself
                    </button>
                  </div>
                </div>

                <WhiskerPageEnding className="mt-16 sm:mt-20" />
              </motion.section>
            )
          )}
        </AnimatePresence>
      </main>

      <DeckReorderSheet
        open={isEditMode && isReorderOpen}
        deckTitle={deckState.title}
        deckKind={deck.kind}
        cards={deckState.cards}
        activeCardId={activeCard?.id}
        onCancel={() => setIsReorderOpen(false)}
        onDone={handleConfirmReorder}
      />
    </div>
  );
};

export const DeckExperience: React.FC<DeckExperienceProps> = (props) => {
  const [editorMode, setEditorMode] = useState<EditorMode>('preview');
  const effectiveMode: EditorMode = props.readOnlyRecipient ? 'preview' : editorMode;
  const storageDeckId = props.storageDeckId ?? props.deck.id;
  return (
    <InlineEditorProvider mode={effectiveMode}>
      <DeckExperienceInner
        {...props}
        storageDeckId={storageDeckId}
        editorMode={effectiveMode}
        onChangeEditorMode={(next) => {
          if (props.readOnlyRecipient) return;
          setEditorMode(next);
        }}
      />
    </InlineEditorProvider>
  );
};
