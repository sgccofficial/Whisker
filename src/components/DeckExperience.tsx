import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Shuffle,
  Plus,
  Trash2,
  Check,
  Home,
  Pencil,
  Eye,
} from 'lucide-react';
import { DeckCardItem, DeckTemplateContent } from '../data/decks';
import { TapeTone } from '../data/experienceContent';
import { MochiCharacter } from './Characters';
import {
  EditableText,
  TapeTonePicker,
  getToneMeta,
} from './InlineEditable';
import {
  EditorMode,
  InlineEditorProvider,
  useInlineEditor,
} from './InlineEditorContext';

interface DeckExperienceProps {
  deck: DeckTemplateContent;
  onBackToCatalogue: () => void;
  onBackHome: () => void;
}

interface SavedDeckState {
  title: string;
  recipientNote: string;
  completionHeading: string;
  completionMessage: string;
  cards: DeckCardItem[];
}

const CARD_SOFT_BG: Record<TapeTone, string> = {
  rose: '#FBF2F0',
  lavender: '#F6F3FA',
  sage: '#F3F8F2',
  peach: '#FBF5EE',
  blue: '#F2F6FA',
};

const CARD_ACCENT: Record<TapeTone, string> = {
  rose: '#B56E6E',
  lavender: '#7A6B9E',
  sage: '#5B7859',
  peach: '#A96E4B',
  blue: '#567596',
};

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadDeckState(deck: DeckTemplateContent): SavedDeckState {
  try {
    const raw = window.localStorage.getItem(`whisker_deck_${deck.id}_v1`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedDeckState>;
      if (Array.isArray(parsed.cards) && parsed.cards.length > 0) {
        return {
          title: typeof parsed.title === 'string' ? parsed.title : deck.title,
          recipientNote:
            typeof parsed.recipientNote === 'string' ? parsed.recipientNote : '',
          completionHeading:
            typeof parsed.completionHeading === 'string'
              ? parsed.completionHeading
              : deck.completionHeading,
          completionMessage:
            typeof parsed.completionMessage === 'string'
              ? parsed.completionMessage
              : deck.completionMessage,
          cards: parsed.cards,
        };
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return {
    title: deck.title,
    recipientNote: '',
    completionHeading: deck.completionHeading,
    completionMessage: deck.completionMessage,
    cards: deck.cards,
  };
}

interface DeckInnerProps {
  deck: DeckTemplateContent;
  editorMode: EditorMode;
  onChangeEditorMode: (mode: EditorMode) => void;
  onBackToCatalogue: () => void;
  onBackHome: () => void;
}

const DeckExperienceInner: React.FC<DeckInnerProps> = ({
  deck,
  editorMode,
  onChangeEditorMode,
  onBackToCatalogue,
  onBackHome,
}) => {
  const { isEditMode, selectedId, selectElement, clearSelection } = useInlineEditor();

  const [deckState, setDeckState] = useState<SavedDeckState>(() => loadDeckState(deck));
  const [completed, setCompleted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [saveNotice, setSaveNotice] = useState<'idle' | 'saved'>('idle');

  useEffect(() => {
    setDeckState(loadDeckState(deck));
    setCompleted(false);
    setCurrentIndex(0);
    setIsFlipped(false);
    setRevealedIds([]);
  }, [deck]);

  const persistDeck = useCallback(
    (next: SavedDeckState) => {
      setDeckState(next);
      try {
        window.localStorage.setItem(`whisker_deck_${deck.id}_v1`, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      setSaveNotice('saved');
    },
    [deck.id]
  );

  useEffect(() => {
    if (saveNotice !== 'saved') return;
    const t = window.setTimeout(() => setSaveNotice('idle'), 1600);
    return () => window.clearTimeout(t);
  }, [saveNotice]);

  const cards = deckState.cards;
  const safeIndex = Math.min(currentIndex, Math.max(cards.length - 1, 0));
  const activeCard = cards[safeIndex] ?? cards[0];
  const totalCards = cards.length;
  const progressPercent = totalCards > 0 ? Math.round(((safeIndex + 1) / totalCards) * 100) : 0;

  const updateActiveCard = (patch: Partial<DeckCardItem>) => {
    if (!activeCard) return;
    persistDeck({
      ...deckState,
      cards: cards.map((card) =>
        card.id === activeCard.id ? { ...card, ...patch } : card
      ),
    });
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

  const handleNext = useCallback(() => {
    clearSelection();
    if (safeIndex + 1 >= totalCards) {
      setCompleted(true);
      setIsFlipped(false);
      return;
    }
    setDirection(1);
    setIsFlipped(false);
    setCurrentIndex(Math.min(safeIndex + 1, totalCards - 1));
  }, [safeIndex, totalCards, clearSelection]);

  const handlePrev = useCallback(() => {
    if (safeIndex <= 0) return;
    clearSelection();
    setDirection(-1);
    setIsFlipped(false);
    setCurrentIndex(Math.max(safeIndex - 1, 0));
  }, [safeIndex, clearSelection]);

  const handleRestart = useCallback(() => {
    clearSelection();
    setDirection(-1);
    setCurrentIndex(0);
    setIsFlipped(false);
    setRevealedIds([]);
    setCompleted(false);
  }, [clearSelection]);

  const handleShuffle = () => {
    clearSelection();
    persistDeck({
      ...deckState,
      cards: shuffleArray(cards),
    });
    setCurrentIndex(0);
    setIsFlipped(false);
    setCompleted(false);
  };

  const handleAddCard = () => {
    clearSelection();
    const tones: TapeTone[] = ['rose', 'lavender', 'sage', 'peach', 'blue'];
    const newCard: DeckCardItem = {
      id: `custom-${Date.now()}`,
      frontLabel: 'New prompt',
      frontTeaser: 'Tap to flip and read...',
      question: 'Write your own question right here.',
      followUp: 'Add a playful follow-up note.',
      tone: tones[cards.length % tones.length],
    };
    const nextCards = [...cards, newCard];
    persistDeck({ ...deckState, cards: nextCards });
    setCompleted(false);
    setDirection(1);
    setCurrentIndex(nextCards.length - 1);
    setIsFlipped(true);
  };

  const handleRemoveCurrentCard = () => {
    if (cards.length <= 1 || !activeCard) return;
    clearSelection();
    const nextCards = cards.filter((c) => c.id !== activeCard.id);
    persistDeck({ ...deckState, cards: nextCards });
    setCurrentIndex(Math.min(safeIndex, nextCards.length - 1));
    setIsFlipped(false);
  };

  // Keyboard shortcuts during Preview mode
  useEffect(() => {
    if (completed || isEditMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        handleToggleFlip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [completed, isEditMode, handleNext, handlePrev, handleToggleFlip]);

  const handleCardDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (isEditMode) return;
    if (info.offset.x < -70) {
      handleNext();
    } else if (info.offset.x > 70 && safeIndex > 0) {
      handlePrev();
    }
  };

  const tapeId = activeCard ? `deck-tape-${activeCard.id}` : 'deck-tape';
  const isTapeSelected = isEditMode && selectedId === tapeId;
  const activeTone: TapeTone = activeCard?.tone ?? 'lavender';
  const toneMeta = getToneMeta(activeTone);

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
      <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

      {/* Compact single-row top navigation with Edit | Preview toggle */}
      <header className="sticky top-0 z-30 bg-[#FBF8F1]/92 backdrop-blur-sm border-b border-[#2E2925]/8">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCatalogue}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 -ml-2 text-sm font-medium text-[#5C534B] hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Catalogue</span>
          </button>

          {/* Edit / Preview Segmented Switch */}
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Deck editor mode"
              className="inline-flex items-center p-1 rounded-full bg-[#EFE9DD] border border-[#2E2925]/10"
            >
              <button
                type="button"
                aria-pressed={editorMode === 'edit'}
                onClick={() => onChangeEditorMode('edit')}
                className={`inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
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
                className={`inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  editorMode === 'preview'
                    ? 'bg-[#2E2925] text-[#FFFDF8] shadow-xs'
                    : 'text-[#5C534B] hover:text-[#2E2925]'
                }`}
              >
                <Eye className="w-3 h-3" aria-hidden="true" />
                <span>Preview</span>
              </button>
            </div>

            {saveNotice === 'saved' && isEditMode && (
              <span className="hidden sm:inline text-xs text-[#6E856B] whitespace-nowrap">
                Saved
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onBackHome}
            aria-label="Go to Whisker home"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-sm font-medium text-[#5C534B] hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Home</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-5 sm:px-8 py-8 sm:py-12 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {!completed && activeCard ? (
            <motion.section
              key="deck-play"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-lg mx-auto flex flex-col items-center"
            >
              {/* Deck Header (Title & Optional Dedication directly editable in Edit mode) */}
              <div className="w-full text-center mb-6 space-y-1">
                <EditableText
                  id="deck-title"
                  as="h1"
                  label="Deck title"
                  maxLength={80}
                  value={deckState.title}
                  onChange={(next) => persistDeck({ ...deckState, title: next })}
                  className="text-2xl sm:text-3xl font-medium text-[#2E2925] text-center"
                  style={{ fontFamily: 'var(--font-serif-story)' }}
                />

                {(deckState.recipientNote || isEditMode) && (
                  <div className="max-w-xs mx-auto">
                    <EditableText
                      id="deck-dedication"
                      as="p"
                      label="Dedication"
                      placeholder="Add dedication (e.g. For Maya ♡)"
                      maxLength={80}
                      value={deckState.recipientNote}
                      onChange={(next) =>
                        persistDeck({ ...deckState, recipientNote: next })
                      }
                      className="text-lg text-[#B56E6E] text-center"
                      style={{ fontFamily: 'var(--font-handwritten)' }}
                    />
                  </div>
                )}

                <div className="pt-3 flex items-center justify-between text-xs text-[#645B53] tabular-nums">
                  <span>
                    Card {safeIndex + 1} of {totalCards}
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
              <div className="relative w-full max-w-[380px] sm:max-w-[420px] min-h-[350px] sm:min-h-[380px] flex items-center justify-center my-2">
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
                    className="relative z-10 w-full h-[350px] sm:h-[380px] deck-perspective"
                  >
                    <motion.div
                      animate={{ rotateY: isFlipped ? 180 : 0 }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="relative w-full h-full deck-preserve-3d"
                    >
                      {/* FRONT FACE */}
                      <div
                        role={isEditMode ? undefined : 'button'}
                        tabIndex={isEditMode ? undefined : 0}
                        onClick={() => {
                          if (!isEditMode) handleToggleFlip();
                        }}
                        onKeyDown={(e) => {
                          if (!isEditMode && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            handleToggleFlip();
                          }
                        }}
                        aria-label={
                          isEditMode
                            ? undefined
                            : `Card ${safeIndex + 1}: ${activeCard.frontLabel}. Tap to reveal question.`
                        }
                        className={`absolute inset-0 deck-backface-hidden rounded-2xl paper-card p-6 sm:p-8 flex flex-col justify-between ${
                          isEditMode ? '' : 'cursor-pointer'
                        }`}
                        style={{ backgroundColor: CARD_SOFT_BG[activeTone] }}
                      >
                        {/* Washi tape — customizable color in Edit mode */}
                        <div
                          data-inline-editable="true"
                          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
                        >
                          {isEditMode ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectElement(isTapeSelected ? null : tapeId);
                              }}
                              aria-label="Customize card color"
                              className={`washi-tape block w-20 h-5 rounded-[2px] -rotate-1 hover:scale-105 transition-transform ${
                                isTapeSelected ? 'ring-2 ring-[#B56E6E] ring-offset-2' : ''
                              }`}
                              style={{ backgroundColor: toneMeta.tapeRgba }}
                            />
                          ) : (
                            <span
                              className="washi-tape block w-20 h-5 rounded-[2px] -rotate-1"
                              style={{ backgroundColor: toneMeta.tapeRgba }}
                              aria-hidden="true"
                            />
                          )}

                          <AnimatePresence>
                            {isTapeSelected && !isFlipped && (
                              <motion.div
                                data-inline-toolbar="true"
                                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                                transition={{ duration: 0.16 }}
                                onClick={(e) => e.stopPropagation()}
                                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-50 w-56 rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-xl p-3 space-y-2.5"
                              >
                                <TapeTonePicker
                                  label="Card tone"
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
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs text-[#7B7167] tabular-nums">
                          <div className="min-w-0 flex-1">
                            <EditableText
                              id={`deck-front-label-${activeCard.id}`}
                              as="span"
                              label="Card label"
                              maxLength={40}
                              value={activeCard.frontLabel}
                              onChange={(next) => updateActiveCard({ frontLabel: next })}
                              className="text-xs text-[#7B7167]"
                            />
                          </div>
                          <span className="shrink-0">
                            {String(safeIndex + 1).padStart(2, '0')} /{' '}
                            {String(totalCards).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="my-auto py-4 text-center space-y-3">
                          <span
                            className="inline-block text-2xl"
                            style={{ color: CARD_ACCENT[activeTone] }}
                            aria-hidden="true"
                          >
                            ✦
                          </span>
                          <EditableText
                            id={`deck-front-teaser-${activeCard.id}`}
                            as="p"
                            multiline
                            label="Front teaser"
                            maxLength={120}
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
                            className="font-medium text-[#2E2925] hover:underline"
                          >
                            {isEditMode ? 'Flip to question →' : 'Reveal →'}
                          </button>
                        </div>
                      </div>

                      {/* BACK FACE (Question & Follow-up) */}
                      <div
                        role={isEditMode ? undefined : 'button'}
                        tabIndex={isEditMode ? undefined : 0}
                        onClick={() => {
                          if (!isEditMode) handleToggleFlip();
                        }}
                        onKeyDown={(e) => {
                          if (!isEditMode && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            handleToggleFlip();
                          }
                        }}
                        aria-label={
                          isEditMode
                            ? undefined
                            : `Question: ${activeCard.question}. Tap to flip card back.`
                        }
                        className={`absolute inset-0 deck-backface-hidden deck-rotate-y-180 rounded-2xl paper-card p-6 sm:p-8 flex flex-col justify-between bg-[#FFFDF8] ${
                          isEditMode ? '' : 'cursor-pointer'
                        }`}
                      >
                        <span
                          className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 rounded-[2px] rotate-1 pointer-events-none"
                          style={{ backgroundColor: toneMeta.tapeRgba }}
                          aria-hidden="true"
                        />

                        <div className="flex items-center justify-between text-xs text-[#8C8278] tabular-nums">
                          <span style={{ color: CARD_ACCENT[activeTone] }}>
                            {activeCard.frontLabel}
                          </span>
                          <span>
                            {String(safeIndex + 1).padStart(2, '0')} /{' '}
                            {String(totalCards).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="my-auto py-3 text-center space-y-4">
                          <EditableText
                            id={`deck-question-${activeCard.id}`}
                            as="p"
                            multiline
                            label="Question"
                            maxLength={220}
                            value={activeCard.question}
                            onChange={(next) => updateActiveCard({ question: next })}
                            className="text-xl sm:text-2xl leading-snug text-[#2E2925] text-center"
                            style={{ fontFamily: 'var(--font-serif-story)' }}
                          />

                          {(activeCard.followUp || isEditMode) && (
                            <EditableText
                              id={`deck-followup-${activeCard.id}`}
                              as="p"
                              label="Follow-up note"
                              placeholder="Add handwritten follow-up..."
                              maxLength={120}
                              value={activeCard.followUp ?? ''}
                              onChange={(next) => updateActiveCard({ followUp: next })}
                              className="text-xl sm:text-2xl text-[#8A756B] leading-snug text-center"
                              style={{ fontFamily: 'var(--font-handwritten)' }}
                            />
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#2E2925]/8 text-xs text-[#8C8278]">
                          <span>{isEditMode ? 'Tap question to edit' : 'Take your time'}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFlip();
                            }}
                            className="text-[#5C534B] hover:text-[#2E2925]"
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
              <div className="w-full max-w-[420px] mt-7 flex items-center justify-between gap-3">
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

              {/* Contextual Edit Controls vs Preview Deck Utilities */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#7B7167]">
                {isEditMode ? (
                  <>
                    <button
                      type="button"
                      onClick={handleAddCard}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-[#2E2925] font-medium hover:bg-[#F4EFE4] transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add card</span>
                    </button>

                    {cards.length > 1 && (
                      <button
                        type="button"
                        onClick={handleRemoveCurrentCard}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full text-[#9E4B4B] hover:bg-[#F7EAE8] transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove card</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleShuffle}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full hover:text-[#2E2925] hover:bg-[#EFE9DD] transition-colors whitespace-nowrap"
                    >
                      <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Shuffle</span>
                    </button>
                  </>
                ) : (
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
                  </>
                )}
              </div>
            </motion.section>
          ) : (
            /* COMPLETED STATE */
            <motion.section
              key="deck-complete"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg mx-auto"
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
                  <span>
                    {Math.max(revealedIds.length, totalCards)} of {totalCards} cards completed
                  </span>
                </p>

                <div className="mt-3">
                  <EditableText
                    id="deck-complete-heading"
                    as="h2"
                    label="Completion heading"
                    maxLength={120}
                    value={deckState.completionHeading}
                    onChange={(next) =>
                      persistDeck({ ...deckState, completionHeading: next })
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
                      persistDeck({ ...deckState, completionMessage: next })
                    }
                    className="text-sm sm:text-base text-[#5C534B] leading-relaxed text-center"
                  />
                </div>

                {deckState.recipientNote && (
                  <p
                    className="mt-5 text-2xl text-[#B56E6E]"
                    style={{ fontFamily: 'var(--font-handwritten)' }}
                  >
                    {deckState.recipientNote}
                  </p>
                )}

                <div className="mt-8 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Restart deck</span>
                  </button>
                </div>

                <div className="mt-6 pt-5 border-t border-[#2E2925]/8 flex items-center justify-center gap-4 text-sm text-[#7B7167]">
                  <button
                    type="button"
                    onClick={onBackToCatalogue}
                    className="min-h-[44px] px-2 hover:text-[#2E2925] transition-colors whitespace-nowrap"
                  >
                    Browse catalogue
                  </button>
                  <span aria-hidden="true" className="text-[#C7BEB3]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="min-h-[44px] px-2 hover:text-[#2E2925] transition-colors whitespace-nowrap"
                  >
                    Whisker home
                  </button>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export const DeckExperience: React.FC<DeckExperienceProps> = (props) => {
  const [editorMode, setEditorMode] = useState<EditorMode>('preview');
  return (
    <InlineEditorProvider mode={editorMode}>
      <DeckExperienceInner
        {...props}
        editorMode={editorMode}
        onChangeEditorMode={setEditorMode}
      />
    </InlineEditorProvider>
  );
};
