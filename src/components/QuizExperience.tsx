import React, { useState, useCallback, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { QuizQuestion, QuizTemplate } from '../data/quizzes';
import {
  QuizProgress,
  SavedQuizConfig,
  createFreshQuizInstance,
  loadQuizConfig,
  loadQuizProgress,
  saveQuizConfig,
  saveQuizProgress,
} from '../data/quizStorage';
import { getWhiskerPalette, TapeTone } from '../data/palettes';
import { moveItem } from '../data/instanceStorage';
import { EditorMode, InlineEditorProvider } from './InlineEditorContext';
import { TapeTonePicker } from './InlineEditable';
import { useExperienceHistory } from '../hooks/useExperienceHistory';
import { ExperienceChrome, SimplePopover } from './ExperienceChrome';
import { MochiCharacter } from './Characters';
import { WhiskerPageEnding } from './WhiskerPageEnding';

interface QuizExperienceProps {
  template: QuizTemplate;
  storageId: string;
  isFreshCopy?: boolean;
  onCreateOwnCopy: (newInstanceId: string, templateId: string) => void;
  onBackToCatalogue: () => void;
}

function getScoreMessage(score: number, total: number): { heading: string; line: string } {
  if (total === 0) return { heading: 'All done!', line: 'Thanks for stopping by.' };
  const ratio = score / total;
  if (ratio === 1) {
    return {
      heading: 'Every single one!',
      line: 'You genuinely pay attention to the smallest details. Certified best friend energy.',
    };
  }
  if (ratio >= 0.75) {
    return {
      heading: 'You know me so well',
      line: 'Almost a clean sweep — clearly we spend far too much quality time together.',
    };
  }
  if (ratio >= 0.45) {
    return {
      heading: 'Pretty solid score!',
      line: 'You nailed the good ones, and the misses just mean more stories to trade.',
    };
  }
  return {
    heading: 'Looks like we need coffee',
    line: 'Plenty of fun surprises waiting in Compare Choices below.',
  };
}

export const QuizExperience: React.FC<QuizExperienceProps> = ({
  template,
  storageId,
  isFreshCopy = false,
  onCreateOwnCopy,
  onBackToCatalogue,
}) => {
  const [mode, setMode] = useState<EditorMode>(isFreshCopy ? 'edit' : 'preview');
  const [initialConfig] = useState<SavedQuizConfig>(() => loadQuizConfig(template, storageId));
  const [progress, setProgress] = useState<QuizProgress>(() => loadQuizProgress(storageId));
  const [hasStarted, setHasStarted] = useState<boolean>(
    () => progress.completed || Object.keys(progress.answers).length > 0
  );
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const max = Math.max(0, initialConfig.questions.length - 1);
    return Math.min(progress.currentIndex, max);
  });
  const [slideDir, setSlideDir] = useState<number>(1);
  const [showCompare, setShowCompare] = useState<boolean>(false);
  const [compareIndex, setCompareIndex] = useState<number>(0);
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);

  const persistConfig = useCallback(
    (next: SavedQuizConfig) => saveQuizConfig(storageId, next),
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
  } = useExperienceHistory<SavedQuizConfig>(`quiz:${storageId}`, initialConfig, {
    enabled: true,
    onPersist: persistConfig,
  });

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, config.questions.length - 1));
  const currentQuestion = config.questions[safeActiveIndex];
  const palette = getWhiskerPalette(currentQuestion?.tone ?? config.defaultTone);

  const score = useMemo(() => {
    return config.questions.reduce((acc, q) => {
      return progress.answers[q.id] === q.correctIndex ? acc + 1 : acc;
    }, 0);
  }, [config.questions, progress.answers]);

  const answeredCount = useMemo(() => {
    return config.questions.filter((q) => typeof progress.answers[q.id] === 'number').length;
  }, [config.questions, progress.answers]);

  const updateProgress = useCallback(
    (next: QuizProgress) => {
      setProgress(next);
      saveQuizProgress(storageId, next);
    },
    [storageId]
  );

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (mode === 'edit') return;
    const nextAnswers = { ...progress.answers, [questionId]: optionIndex };
    updateProgress({
      ...progress,
      answers: nextAnswers,
      currentIndex: safeActiveIndex,
    });
  };

  const handleNext = () => {
    if (safeActiveIndex < config.questions.length - 1) {
      const nextIdx = safeActiveIndex + 1;
      setSlideDir(1);
      setActiveIndex(nextIdx);
      updateProgress({ ...progress, currentIndex: nextIdx });
    } else {
      updateProgress({ ...progress, currentIndex: safeActiveIndex, completed: true });
      setShowCompare(false);
    }
  };

  const handlePrev = () => {
    if (safeActiveIndex > 0) {
      const prevIdx = safeActiveIndex - 1;
      setSlideDir(-1);
      setActiveIndex(prevIdx);
      updateProgress({ ...progress, currentIndex: prevIdx });
    }
  };

  const handleRetake = () => {
    updateProgress({ answers: {}, currentIndex: 0, completed: false });
    setActiveIndex(0);
    setShowCompare(false);
    setHasStarted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMakeCopy = () => {
    const newId = createFreshQuizInstance(template);
    onCreateOwnCopy(newId, template.id);
  };

  // Editing actions
  const patchQuestion = (idx: number, patch: Partial<QuizQuestion>, groupKey?: string) => {
    updateConfig(
      (prev) => ({
        ...prev,
        questions: prev.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
      }),
      { groupKey }
    );
  };

  const handleAddQuestion = () => {
    const nextNum = config.questions.length + 1;
    const newQuestion: QuizQuestion = {
      id: `q-${Date.now().toString(36)}`,
      category: `QUESTION ${String(nextNum).padStart(2, '0')}`,
      prompt: 'Write your next question here',
      options: ['First option', 'Second option', 'Third option'],
      correctIndex: 0,
      note: '',
      tone: currentQuestion?.tone ?? config.defaultTone,
    };
    updateConfig((prev) => ({
      ...prev,
      questions: [...prev.questions, newQuestion],
    }));
    setSlideDir(1);
    setActiveIndex(config.questions.length);
    setHasStarted(true);
  };

  const handleRemoveQuestion = (idx: number) => {
    if (config.questions.length <= 1) return;
    updateConfig((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== idx),
    }));
    setActiveIndex((prev) => Math.max(0, Math.min(prev, config.questions.length - 2)));
  };

  const handleMoveQuestion = (fromIdx: number, delta: -1 | 1) => {
    const toIdx = fromIdx + delta;
    if (toIdx < 0 || toIdx >= config.questions.length) return;
    updateConfig((prev) => ({
      ...prev,
      questions: moveItem(prev.questions, fromIdx, toIdx),
    }));
    setActiveIndex(toIdx);
  };

  const handleModeChange = (nextMode: EditorMode) => {
    commitGroup();
    setPaletteOpen(false);
    setMode(nextMode);
    if (nextMode === 'edit') {
      setShowCompare(false);
      if (!hasStarted) setHasStarted(true);
    }
  };

  // Header back behavior inside Compare Choices stays arrow-only back to completion
  const handleTopBack = () => {
    if (showCompare) {
      setShowCompare(false);
      return;
    }
    onBackToCatalogue();
  };

  const scoreCopy = getScoreMessage(score, config.questions.length);
  const progressPct =
    config.questions.length > 0
      ? ((safeActiveIndex + 1) / config.questions.length) * 100
      : 0;

  return (
    <InlineEditorProvider mode={mode} onSelectionChange={commitGroup}>
      <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
        <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

        <ExperienceChrome
          mode={mode}
          onModeChange={handleModeChange}
          onBack={handleTopBack}
          backLabel={showCompare ? 'Back to results' : 'Back to catalogue'}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          readOnly={showCompare}
        />

        <main className="relative z-10 flex-1 w-full max-w-xl mx-auto px-5 sm:px-6 py-8 sm:py-10 flex flex-col items-center justify-center">
          {/* INTRO SCREEN (Preview before starting) */}
          {!hasStarted && !progress.completed && mode === 'preview' && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full text-center flex flex-col items-center"
            >
              <MochiCharacter mood="waving" size={112} className="mb-3" />
              <p
                className="text-xl text-[#8C8278]"
                style={{ fontFamily: 'var(--font-handwritten)' }}
              >
                {config.eyebrow}
              </p>
              <h1
                className="mt-1 text-3xl sm:text-4xl font-medium tracking-tight text-[#2E2925]"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                {config.title}
              </h1>
              <p className="mt-3 max-w-md text-sm sm:text-base text-[#645B53] leading-relaxed">
                {config.subtitle}
              </p>

              <p className="mt-4 text-xs text-[#8C8278] tabular-nums">
                {config.questions.length} {config.questions.length === 1 ? 'question' : 'questions'}
                {config.recipientNote ? ` · ${config.recipientNote}` : ''}
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full max-w-xs sm:max-w-none justify-center">
                <button
                  type="button"
                  onClick={() => setHasStarted(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors w-full sm:w-auto"
                >
                  <span>Start quiz</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-5 text-[11px] text-[#8C8278]">
                Saved in this browser only.
              </p>
            </motion.section>
          )}

          {/* DECK-STYLE COMPARE CHOICES */}
          {showCompare && mode === 'preview' && config.questions.length > 0 && (
            <section className="w-full flex flex-col items-center">
              {(() => {
                const safeCmp = Math.min(compareIndex, config.questions.length - 1);
                const q = config.questions[safeCmp];
                const cmpPalette = getWhiskerPalette(q.tone);
                const pickedIdx = progress.answers[q.id];
                const pickedText =
                  typeof pickedIdx === 'number' ? q.options[pickedIdx] : undefined;
                const correctText = q.options[q.correctIndex] ?? '';
                const matched = pickedIdx === q.correctIndex;
                const cmpPct = ((safeCmp + 1) / config.questions.length) * 100;

                return (
                  <>
                    <div className="w-full max-w-md mb-5">
                      <div className="flex items-center justify-between text-xs text-[#7B7167] mb-2">
                        <span className="font-medium tracking-wide uppercase">
                          Compare choices
                        </span>
                        <span className="tabular-nums">
                          {String(safeCmp + 1).padStart(2, '0')} /{' '}
                          {String(config.questions.length).padStart(2, '0')}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuenow={Math.round(cmpPct)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-1.5 w-full rounded-full bg-[#2E2925]/8 overflow-hidden"
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${cmpPct}%`, backgroundColor: cmpPalette.accent }}
                        />
                      </div>
                    </div>

                    <div className="relative w-full max-w-md min-h-[430px] flex items-stretch">
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-3 top-2 bottom-0 rounded-2xl border -rotate-2 opacity-65"
                        style={{
                          backgroundColor: cmpPalette.cardBackBg,
                          borderColor: cmpPalette.border,
                        }}
                      />
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.article
                          key={q.id}
                          initial={{ opacity: 0, x: slideDir * 28 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -slideDir * 28 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="relative z-10 w-full rounded-2xl border polaroid-shadow p-6 sm:p-7 flex flex-col justify-between"
                          style={{
                            backgroundColor: cmpPalette.cardBg,
                            borderColor: cmpPalette.border,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-[2px] -rotate-1"
                            style={{ backgroundColor: cmpPalette.tapeRgba }}
                          />

                          <div>
                            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.12em]">
                              <span style={{ color: cmpPalette.accent }} className="font-semibold">
                                {q.category || 'QUESTION'}
                              </span>
                              <span className="tabular-nums text-[#7B7167]">
                                {String(safeCmp + 1).padStart(2, '0')} /{' '}
                                {String(config.questions.length).padStart(2, '0')}
                              </span>
                            </div>

                            <h2
                              className="mt-4 text-xl sm:text-[22px] leading-snug font-medium"
                              style={{
                                fontFamily: 'var(--font-serif-story)',
                                color: cmpPalette.text,
                              }}
                            >
                              {q.prompt}
                            </h2>

                            <div className="mt-6 space-y-3">
                              <div
                                className="rounded-xl border p-3.5"
                                style={{
                                  backgroundColor: '#FFFDF8',
                                  borderColor: cmpPalette.border,
                                }}
                              >
                                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7B7167]">
                                  Your answer
                                </p>
                                <p className="mt-1 text-sm font-medium text-[#2E2925]">
                                  {pickedText ?? 'Not answered yet'}
                                </p>
                              </div>

                              <div
                                className="rounded-xl border p-3.5"
                                style={{
                                  backgroundColor: cmpPalette.insetBg,
                                  borderColor: cmpPalette.border,
                                }}
                              >
                                <p
                                  className="text-[10px] font-semibold uppercase tracking-[0.12em]"
                                  style={{ color: cmpPalette.accent }}
                                >
                                  Correct answer
                                </p>
                                <p className="mt-1 text-sm font-medium text-[#2E2925]">
                                  {correctText}
                                </p>
                              </div>
                            </div>

                            {q.note?.trim() && (
                              <p
                                className="mt-4 text-lg leading-snug text-[#5C534B]"
                                style={{ fontFamily: 'var(--font-handwritten)' }}
                              >
                                “{q.note}”
                              </p>
                            )}
                          </div>

                          <div
                            className="mt-6 pt-3.5 border-t flex items-center justify-between text-xs font-medium"
                            style={{ borderColor: cmpPalette.border }}
                          >
                            <span
                              className="inline-flex items-center gap-1.5"
                              style={{
                                color: !pickedText
                                  ? '#7B7167'
                                  : matched
                                    ? '#4E6F4E'
                                    : '#9E5B5B',
                              }}
                            >
                              {!pickedText ? (
                                'Waiting for your pick'
                              ) : matched ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  Matched
                                </>
                              ) : (
                                <>
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                  Different pick
                                </>
                              )}
                            </span>
                            <span className="text-[#8C8278] tabular-nums">
                              Score {score} / {config.questions.length}
                            </span>
                          </div>
                        </motion.article>
                      </AnimatePresence>
                    </div>

                    <div className="w-full max-w-md mt-6 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSlideDir(-1);
                          setCompareIndex((i) => Math.max(0, i - 1));
                        }}
                        disabled={safeCmp === 0}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] disabled:opacity-35 hover:bg-[#F4EFE4] transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                        <span>Previous</span>
                      </button>

                      {safeCmp < config.questions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSlideDir(1);
                            setCompareIndex((i) =>
                              Math.min(config.questions.length - 1, i + 1)
                            );
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowCompare(false)}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                        >
                          <span>Done</span>
                        </button>
                      )}
                    </div>
                  </>
                );
              })()}
            </section>
          )}

          {/* COMPLETION SCREEN */}
          {progress.completed && !showCompare && mode === 'preview' && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-md text-center flex flex-col items-center"
            >
              <MochiCharacter mood="celebrating" size={118} className="mb-2" />
              <p className="text-xs uppercase tracking-[0.14em] text-[#8C8278] tabular-nums">
                {score} of {config.questions.length} matched
              </p>
              <h1
                className="mt-2 text-3xl sm:text-4xl font-medium text-[#2E2925]"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                {config.completionHeading || scoreCopy.heading}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#645B53] leading-relaxed">
                {scoreCopy.line}
              </p>

              <div className="mt-8 w-full max-w-xs flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCompareIndex(0);
                    setShowCompare(true);
                  }}
                  className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                >
                  Compare Choices
                </button>
                <button
                  type="button"
                  onClick={handleMakeCopy}
                  className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-[#2E2925] text-sm font-medium hover:bg-[#F4EFE4] transition-colors"
                >
                  Make One for Yourself
                </button>
              </div>

              <button
                type="button"
                onClick={handleRetake}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#7B7167] hover:text-[#2E2925] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play again</span>
              </button>

              <p className="mt-5 text-[11px] text-[#8C8278]">
                Answers are saved locally in this browser.
              </p>
            </motion.section>
          )}

          {/* ACTIVE QUESTION CARD (Preview playing OR Edit mode) */}
          {(hasStarted || mode === 'edit') &&
            !showCompare &&
            !(progress.completed && mode === 'preview') &&
            currentQuestion && (
              <section className="w-full flex flex-col items-center">
                {/* Quiz header inputs in Edit mode */}
                {mode === 'edit' && (
                  <div className="w-full max-w-md mb-5 space-y-2.5">
                    <input
                      type="text"
                      value={config.title}
                      onChange={(e) =>
                        updateConfig((prev) => ({ ...prev, title: e.target.value }), {
                          groupKey: 'quiz-title',
                        })
                      }
                      placeholder="Quiz title"
                      aria-label="Quiz title"
                      className="w-full text-center bg-transparent text-2xl font-medium text-[#2E2925] border-b border-dashed border-[#2E2925]/20 pb-1 focus:outline-none focus:border-[#2E2925]/50"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    />
                    <input
                      type="text"
                      value={config.subtitle}
                      onChange={(e) =>
                        updateConfig((prev) => ({ ...prev, subtitle: e.target.value }), {
                          groupKey: 'quiz-subtitle',
                        })
                      }
                      placeholder="Short subtitle"
                      aria-label="Quiz subtitle"
                      className="w-full text-center bg-transparent text-xs text-[#645B53] border-b border-dashed border-[#2E2925]/15 pb-1 focus:outline-none focus:border-[#2E2925]/40"
                    />
                  </div>
                )}

                {/* Progress bar */}
                <div className="w-full max-w-md mb-4">
                  <div className="flex items-center justify-between text-xs text-[#7B7167] mb-2">
                    <span>
                      {mode === 'edit'
                        ? 'Editing question'
                        : `${answeredCount} of ${config.questions.length} answered`}
                    </span>
                    <span className="tabular-nums">
                      {String(safeActiveIndex + 1).padStart(2, '0')} /{' '}
                      {String(config.questions.length).padStart(2, '0')}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={Math.round(progressPct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-1.5 w-full rounded-full bg-[#2E2925]/8 overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${progressPct}%`, backgroundColor: palette.accent }}
                    />
                  </div>
                </div>

                {/* Stacked Card */}
                <div className="relative w-full max-w-md">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-3 top-2 bottom-0 rounded-2xl border -rotate-2 opacity-60"
                    style={{
                      backgroundColor: palette.cardBackBg,
                      borderColor: palette.border,
                    }}
                  />

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.article
                      key={currentQuestion.id}
                      initial={{ opacity: 0, x: slideDir * 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -slideDir * 24 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="relative z-10 w-full rounded-2xl border polaroid-shadow p-6 sm:p-7"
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

                      <div className="flex items-center justify-between gap-2">
                        {mode === 'edit' ? (
                          <input
                            type="text"
                            value={currentQuestion.category}
                            onChange={(e) =>
                              patchQuestion(
                                safeActiveIndex,
                                { category: e.target.value },
                                `q-cat-${currentQuestion.id}`
                              )
                            }
                            aria-label="Question category"
                            className="bg-transparent text-[11px] font-semibold uppercase tracking-[0.12em] border-b border-dashed border-[#2E2925]/20 focus:outline-none w-36"
                            style={{ color: palette.accent }}
                          />
                        ) : (
                          <span
                            className="text-[11px] font-semibold uppercase tracking-[0.12em]"
                            style={{ color: palette.accent }}
                          >
                            {currentQuestion.category || 'QUESTION'}
                          </span>
                        )}

                        {mode === 'edit' && (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setPaletteOpen((v) => !v)}
                              aria-label="Customize card palette"
                              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 text-[11px] text-[#5C534B] hover:text-[#2E2925]"
                            >
                              <Palette className="w-3 h-3" aria-hidden="true" />
                              <span>{palette.label}</span>
                            </button>
                            {paletteOpen && (
                              <SimplePopover
                                onClose={() => setPaletteOpen(false)}
                                className="right-0 top-10 w-[280px] max-w-[calc(100vw-32px)]"
                              >
                                <TapeTonePicker
                                  value={currentQuestion.tone}
                                  onChange={(tone: TapeTone) =>
                                    patchQuestion(safeActiveIndex, { tone })
                                  }
                                />
                              </SimplePopover>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Prompt */}
                      {mode === 'edit' ? (
                        <textarea
                          value={currentQuestion.prompt}
                          onChange={(e) =>
                            patchQuestion(
                              safeActiveIndex,
                              { prompt: e.target.value },
                              `q-prompt-${currentQuestion.id}`
                            )
                          }
                          rows={2}
                          aria-label="Question prompt"
                          className="mt-4 w-full bg-transparent text-xl leading-snug font-medium border-b border-dashed border-[#2E2925]/20 pb-2 focus:outline-none resize-none"
                          style={{
                            fontFamily: 'var(--font-serif-story)',
                            color: palette.text,
                          }}
                        />
                      ) : (
                        <h2
                          className="mt-4 text-xl sm:text-[22px] leading-snug font-medium"
                          style={{
                            fontFamily: 'var(--font-serif-story)',
                            color: palette.text,
                          }}
                        >
                          {currentQuestion.prompt}
                        </h2>
                      )}

                      {/* Options */}
                      <div className="mt-5 space-y-2.5">
                        {currentQuestion.options.map((opt, optIdx) => {
                          const isSelected = progress.answers[currentQuestion.id] === optIdx;
                          const isCorrect = currentQuestion.correctIndex === optIdx;

                          if (mode === 'edit') {
                            return (
                              <div
                                key={optIdx}
                                className="flex items-center gap-2 rounded-xl border p-2"
                                style={{
                                  backgroundColor: isCorrect ? palette.insetBg : '#FFFDF8',
                                  borderColor: isCorrect ? palette.accent : palette.border,
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchQuestion(safeActiveIndex, { correctIndex: optIdx })
                                  }
                                  aria-label={`Mark option ${optIdx + 1} as correct`}
                                  title="Mark as correct answer"
                                  className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center border transition-colors"
                                  style={{
                                    backgroundColor: isCorrect ? palette.accent : 'transparent',
                                    borderColor: isCorrect
                                      ? palette.accent
                                      : 'rgba(46,41,37,0.22)',
                                    color: '#FFFDF8',
                                  }}
                                >
                                  {isCorrect && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                                </button>
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => {
                                    const nextOpts = [...currentQuestion.options];
                                    nextOpts[optIdx] = e.target.value;
                                    patchQuestion(
                                      safeActiveIndex,
                                      { options: nextOpts },
                                      `q-opt-${currentQuestion.id}-${optIdx}`
                                    );
                                  }}
                                  aria-label={`Option ${optIdx + 1}`}
                                  className="flex-1 bg-transparent text-sm text-[#2E2925] focus:outline-none min-w-0"
                                />
                                {currentQuestion.options.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextOpts = currentQuestion.options.filter(
                                        (_, i) => i !== optIdx
                                      );
                                      const nextCorrect =
                                        currentQuestion.correctIndex >= nextOpts.length
                                          ? nextOpts.length - 1
                                          : currentQuestion.correctIndex > optIdx
                                            ? currentQuestion.correctIndex - 1
                                            : currentQuestion.correctIndex;
                                      patchQuestion(safeActiveIndex, {
                                        options: nextOpts,
                                        correctIndex: nextCorrect,
                                      });
                                    }}
                                    aria-label={`Remove option ${optIdx + 1}`}
                                    className="p-1 text-[#8C8278] hover:text-[#9E4B4B]"
                                  >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            );
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => handleSelectOption(currentQuestion.id, optIdx)}
                              aria-pressed={isSelected}
                              className="w-full min-h-[48px] text-left rounded-xl border px-4 py-3 text-sm font-medium transition-all flex items-center justify-between gap-3"
                              style={{
                                backgroundColor: isSelected ? palette.insetBg : '#FFFDF8',
                                borderColor: isSelected ? palette.accent : palette.border,
                                color: '#2E2925',
                              }}
                            >
                              <span>{opt}</span>
                              <span
                                className="w-5 h-5 rounded-full shrink-0 border flex items-center justify-center"
                                style={{
                                  borderColor: isSelected
                                    ? palette.accent
                                    : 'rgba(46,41,37,0.2)',
                                  backgroundColor: isSelected ? palette.accent : 'transparent',
                                  color: '#FFFDF8',
                                }}
                              >
                                {isSelected && <Check className="w-3 h-3" aria-hidden="true" />}
                              </span>
                            </button>
                          );
                        })}

                        {mode === 'edit' && currentQuestion.options.length < 4 && (
                          <button
                            type="button"
                            onClick={() =>
                              patchQuestion(safeActiveIndex, {
                                options: [
                                  ...currentQuestion.options,
                                  `Option ${currentQuestion.options.length + 1}`,
                                ],
                              })
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#645B53] hover:text-[#2E2925] pt-1"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add option</span>
                          </button>
                        )}
                      </div>

                      {/* Optional creator commentary note in Edit mode */}
                      {mode === 'edit' && (
                        <div className="mt-4 pt-3 border-t border-dashed border-[#2E2925]/15">
                          <label className="block text-[10px] uppercase tracking-[0.12em] text-[#7B7167] mb-1">
                            Reveal note (shown in Compare Choices)
                          </label>
                          <input
                            type="text"
                            value={currentQuestion.note ?? ''}
                            onChange={(e) =>
                              patchQuestion(
                                safeActiveIndex,
                                { note: e.target.value },
                                `q-note-${currentQuestion.id}`
                              )
                            }
                            placeholder="Optional cheeky comment or story..."
                            className="w-full bg-transparent text-sm text-[#5C534B] focus:outline-none"
                          />
                        </div>
                      )}
                    </motion.article>
                  </AnimatePresence>
                </div>

                {/* Edit Actions (compact, pill-free standalone actions) */}
                {mode === 'edit' && (
                  <div className="w-full max-w-md mt-5 flex flex-col items-center gap-2">
                    <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-[#5C534B]">
                      <button
                        type="button"
                        onClick={handleAddQuestion}
                        className="inline-flex items-center gap-1.5 py-1.5 hover:text-[#2E2925] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add question</span>
                      </button>
                      <button
                        type="button"
                        disabled={safeActiveIndex === 0}
                        onClick={() => handleMoveQuestion(safeActiveIndex, -1)}
                        className="inline-flex items-center gap-1 py-1.5 hover:text-[#2E2925] disabled:opacity-35 transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Move earlier</span>
                      </button>
                      <button
                        type="button"
                        disabled={safeActiveIndex >= config.questions.length - 1}
                        onClick={() => handleMoveQuestion(safeActiveIndex, 1)}
                        className="inline-flex items-center gap-1 py-1.5 hover:text-[#2E2925] disabled:opacity-35 transition-colors"
                      >
                        <span>Move later</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {config.questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(safeActiveIndex)}
                        className="inline-flex items-center gap-1.5 py-1 text-xs font-medium text-[#9E5B5B] hover:text-[#7D3E3E] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove question</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Navigation Controls */}
                <div className="w-full max-w-md mt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={safeActiveIndex === 0}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] disabled:opacity-35 hover:bg-[#F4EFE4] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  {mode === 'preview' ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors"
                    >
                      <span>
                        {safeActiveIndex < config.questions.length - 1
                          ? 'Next'
                          : 'See results'}
                      </span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((i) => Math.min(config.questions.length - 1, i + 1))
                      }
                      disabled={safeActiveIndex >= config.questions.length - 1}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] disabled:opacity-35 hover:bg-[#F4EFE4] transition-colors"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </section>
            )}
        </main>

        <WhiskerPageEnding className="max-w-3xl mx-auto px-5 sm:px-8 mt-4" />
      </div>
    </InlineEditorProvider>
  );
};
