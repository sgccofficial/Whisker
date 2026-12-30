import React from 'react';
import { Check, Circle, CheckCircle2, Minus } from 'lucide-react';
import { DeckCardItem, DeckKind } from '../data/decks';
import {
  DeckCreatorAnswers,
  DeckPlayProgress,
  ThisOrThatSelection,
} from '../data/deckStorage';
import { TapeTone } from '../data/experienceContent';
import { WHISKER_PALETTES, getWhiskerPalette } from '../data/palettes';
import { EditableText } from './InlineEditable';

export const DECK_CARD_ACCENT: Record<TapeTone, string> = WHISKER_PALETTES.reduce(
  (acc, palette) => {
    acc[palette.tone] = palette.accent;
    return acc;
  },
  {} as Record<TapeTone, string>
);

interface DeckBackContentProps {
  kind: DeckKind;
  card: DeckCardItem;
  participants: [string, string];
  isEditMode: boolean;
  // Recipient answers (Preview mode)
  questionAnswer?: string;
  thisOrThatSelection?: ThisOrThatSelection;
  moreLikelyVote?: 'A' | 'B';
  isChallengeDone: boolean;
  // Creator answers (Edit mode)
  creatorQuestionAnswer?: string;
  creatorThisOrThatSelection?: ThisOrThatSelection;
  creatorMoreLikelyVote?: 'A' | 'B';
  isCreatorChallengeDone: boolean;
  // Card & participant text updates
  onUpdateCard: (patch: Partial<DeckCardItem>) => void;
  onUpdateParticipant: (index: 0 | 1, name: string) => void;
  // Recipient answer handlers
  onChangeQuestionAnswer: (answer: string) => void;
  onSelectThisOrThat: (choice: 'A' | 'B') => void;
  onChangeThisOrThatReason: (reason: string) => void;
  onVoteMoreLikely: (vote: 'A' | 'B') => void;
  onToggleChallengeDone: () => void;
  // Creator answer handlers
  onChangeCreatorQuestionAnswer: (answer: string) => void;
  onSelectCreatorThisOrThat: (choice: 'A' | 'B') => void;
  onChangeCreatorThisOrThatReason: (reason: string) => void;
  onVoteCreatorMoreLikely: (vote: 'A' | 'B') => void;
  onToggleCreatorChallengeDone: () => void;
}

/**
 * Renders the type-specific back face content for each of the four deck kinds
 * while sharing the same warm paper card shell and inline editing infrastructure.
 * Creator answers are collected exclusively in Edit mode and kept separate from recipient answers.
 */
export const DeckBackContent: React.FC<DeckBackContentProps> = ({
  kind,
  card,
  participants,
  isEditMode,
  questionAnswer,
  thisOrThatSelection,
  moreLikelyVote,
  isChallengeDone,
  creatorQuestionAnswer,
  creatorThisOrThatSelection,
  creatorMoreLikelyVote,
  isCreatorChallengeDone,
  onUpdateCard,
  onUpdateParticipant,
  onChangeQuestionAnswer,
  onSelectThisOrThat,
  onChangeThisOrThatReason,
  onVoteMoreLikely,
  onToggleChallengeDone,
  onChangeCreatorQuestionAnswer,
  onSelectCreatorThisOrThat,
  onChangeCreatorThisOrThatReason,
  onVoteCreatorMoreLikely,
  onToggleCreatorChallengeDone,
}) => {
  const palette = getWhiskerPalette(card.tone);
  const accentColor = palette.accent;

  // 1. Best Friend Questions (conversation prompt + separate creator/recipient answers)
  if (kind === 'questions') {
    const activeAnswer = isEditMode ? creatorQuestionAnswer ?? '' : questionAnswer ?? '';
    return (
      <div className="my-auto py-2 text-center space-y-3.5">
        <EditableText
          id={`deck-question-${card.id}`}
          as="p"
          multiline
          label="Question"
          maxLength={240}
          value={card.question}
          onChange={(next) => onUpdateCard({ question: next })}
          className="text-xl sm:text-2xl leading-snug text-[#2E2925] text-center"
          style={{ fontFamily: 'var(--font-serif-story)' }}
        />

        {(card.followUp || isEditMode) && (
          <EditableText
            id={`deck-followup-${card.id}`}
            as="p"
            label="Follow-up note"
            placeholder="Add handwritten follow-up..."
            maxLength={140}
            value={card.followUp ?? ''}
            onChange={(next) => onUpdateCard({ followUp: next })}
            className="text-lg sm:text-xl text-[#8A756B] leading-snug text-center"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          />
        )}

        <div onClick={(e) => e.stopPropagation()} className="pt-1.5 text-left">
          <label className="block">
            <span className="block text-[11px] font-medium text-[#7B7167] mb-1">
              {isEditMode ? 'Your answer (optional)' : 'Your answer'}
            </span>
            <textarea
              rows={2}
              maxLength={400}
              value={activeAnswer}
              onChange={(e) =>
                isEditMode
                  ? onChangeCreatorQuestionAnswer(e.target.value)
                  : onChangeQuestionAnswer(e.target.value)
              }
              placeholder={
                isEditMode
                  ? 'Add your own answer to compare later...'
                  : 'Write your answer...'
              }
              className="w-full resize-none rounded-xl bg-[#FBF8F1] border border-[#2E2925]/14 px-3.5 py-2 text-xs sm:text-sm text-[#2E2925] placeholder:text-[#968B80] focus:outline-none focus:border-[#2E2925]/40 leading-relaxed"
            />
          </label>
        </div>
      </div>
    );
  }

  // 2. This or That (two contrasting options + separate creator/recipient selection)
  if (kind === 'this-or-that') {
    const optionA = card.optionA ?? 'First option';
    const optionB = card.optionB ?? 'Second option';
    const picked = thisOrThatSelection?.choice;
    const creatorPicked = creatorThisOrThatSelection?.choice;

    return (
      <div className="my-auto py-1.5 flex flex-col justify-center space-y-2.5">
        <div className="text-center">
          <EditableText
            id={`deck-question-${card.id}`}
            as="p"
            label="Prompt heading"
            maxLength={120}
            value={card.question}
            onChange={(next) => onUpdateCard({ question: next })}
            className="text-base sm:text-lg leading-snug text-[#5C534B] text-center"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          />
        </div>

        <div className="flex flex-col gap-2">
          {/* Option A */}
          {isEditMode ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="rounded-xl border border-[#2E2925]/14 bg-[#FBF8F1] px-4 py-2.5 text-center"
            >
              <span className="block text-[11px] text-[#8C8278] mb-0.5">Option A</span>
              <EditableText
                id={`deck-optA-${card.id}`}
                as="p"
                label="Option A"
                maxLength={90}
                value={optionA}
                onChange={(next) => onUpdateCard({ optionA: next })}
                className="text-base sm:text-lg text-[#2E2925] text-center font-medium"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectThisOrThat('A');
              }}
              aria-pressed={picked === 'A'}
              className={`w-full min-h-[54px] rounded-xl px-4 py-3 text-left flex items-center justify-between gap-3 border transition-all ${
                picked === 'A'
                  ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925] shadow-xs'
                  : picked === 'B'
                    ? 'bg-[#FBF8F1]/80 text-[#6B6158] border-[#2E2925]/10 opacity-75 hover:opacity-100 hover:bg-[#F5EFE4]'
                    : 'bg-[#FBF8F1] text-[#2E2925] border-[#2E2925]/14 hover:border-[#2E2925]/35 hover:bg-[#F5EFE4]'
              }`}
            >
              <span
                className="text-base sm:text-lg leading-snug"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                {optionA}
              </span>
              {picked === 'A' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#EFE6DA] shrink-0">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Chosen</span>
                </span>
              ) : (
                <span
                  className="w-5 h-5 rounded-full border border-current/30 shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>
          )}

          <div className="flex items-center justify-center" aria-hidden="true">
            <span
              className="text-lg leading-none text-[#9B8F84]"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              or
            </span>
          </div>

          {/* Option B */}
          {isEditMode ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="rounded-xl border border-[#2E2925]/14 bg-[#FBF8F1] px-4 py-2.5 text-center"
            >
              <span className="block text-[11px] text-[#8C8278] mb-0.5">Option B</span>
              <EditableText
                id={`deck-optB-${card.id}`}
                as="p"
                label="Option B"
                maxLength={90}
                value={optionB}
                onChange={(next) => onUpdateCard({ optionB: next })}
                className="text-base sm:text-lg text-[#2E2925] text-center font-medium"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectThisOrThat('B');
              }}
              aria-pressed={picked === 'B'}
              className={`w-full min-h-[54px] rounded-xl px-4 py-3 text-left flex items-center justify-between gap-3 border transition-all ${
                picked === 'B'
                  ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925] shadow-xs'
                  : picked === 'A'
                    ? 'bg-[#FBF8F1]/80 text-[#6B6158] border-[#2E2925]/10 opacity-75 hover:opacity-100 hover:bg-[#F5EFE4]'
                    : 'bg-[#FBF8F1] text-[#2E2925] border-[#2E2925]/14 hover:border-[#2E2925]/35 hover:bg-[#F5EFE4]'
              }`}
            >
              <span
                className="text-base sm:text-lg leading-snug"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                {optionB}
              </span>
              {picked === 'B' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#EFE6DA] shrink-0">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Chosen</span>
                </span>
              ) : (
                <span
                  className="w-5 h-5 rounded-full border border-current/30 shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>
          )}
        </div>

        {/* Creator's own answer selector inside Edit mode */}
        {isEditMode && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="pt-2 border-t border-[#2E2925]/8 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#7B7167]">
              <span className="font-medium">Your answer (to compare at the end)</span>
              {creatorPicked && (
                <span className="text-[#5B7859] font-medium">Saved</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSelectCreatorThisOrThat('A')}
                aria-pressed={creatorPicked === 'A'}
                className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-medium border flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                  creatorPicked === 'A'
                    ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925]'
                    : 'bg-[#FBF8F1] text-[#5C534B] border-[#2E2925]/14 hover:border-[#2E2925]/35 hover:text-[#2E2925]'
                }`}
              >
                {creatorPicked === 'A' && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                <span className="truncate">{optionA}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectCreatorThisOrThat('B')}
                aria-pressed={creatorPicked === 'B'}
                className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-medium border flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                  creatorPicked === 'B'
                    ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925]'
                    : 'bg-[#FBF8F1] text-[#5C534B] border-[#2E2925]/14 hover:border-[#2E2925]/35 hover:text-[#2E2925]'
                }`}
              >
                {creatorPicked === 'B' && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                <span className="truncate">{optionB}</span>
              </button>
            </div>
            {creatorPicked && (
              <label className="block">
                <span className="sr-only">Optional reason for your answer</span>
                <input
                  type="text"
                  maxLength={160}
                  value={creatorThisOrThatSelection?.reason ?? ''}
                  onChange={(e) => onChangeCreatorThisOrThatReason(e.target.value)}
                  placeholder="Why you picked this (optional)"
                  className="w-full min-h-[38px] rounded-lg bg-[#FBF8F1] border border-[#2E2925]/14 px-3 py-1.5 text-xs text-[#2E2925] placeholder:text-[#968B80] focus:outline-none focus:border-[#2E2925]/40"
                />
              </label>
            )}
          </div>
        )}

        {/* Optional explanation in Preview mode once a choice is selected */}
        {!isEditMode && picked && (
          <div onClick={(e) => e.stopPropagation()} className="pt-1">
            <label className="block">
              <span className="sr-only">Optional reason for your choice</span>
              <input
                type="text"
                maxLength={160}
                value={thisOrThatSelection?.reason ?? ''}
                onChange={(e) => onChangeThisOrThatReason(e.target.value)}
                placeholder="Want to say why? (optional)"
                className="w-full min-h-[40px] rounded-xl bg-[#FBF8F1] border border-[#2E2925]/14 px-3.5 py-2 text-xs sm:text-sm text-[#2E2925] placeholder:text-[#968B80] focus:outline-none focus:border-[#2E2925]/40"
              />
            </label>
          </div>
        )}

        {/* Handwritten follow-up cue */}
        {(!isEditMode && !picked && card.followUp) && (
          <div className="pt-0.5 text-center">
            <p
              className="text-lg sm:text-xl text-[#8A756B] leading-snug text-center"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              {card.followUp}
            </p>
          </div>
        )}
      </div>
    );
  }

  // 3. Who Is More Likely To? (playful scenario + separate creator/recipient votes)
  if (kind === 'more-likely') {
    const [personA, personB] = participants;
    const chosenName =
      moreLikelyVote === 'A' ? personA : moreLikelyVote === 'B' ? personB : null;

    return (
      <div className="my-auto py-2 flex flex-col justify-center space-y-3.5 text-center">
        <EditableText
          id={`deck-question-${card.id}`}
          as="p"
          multiline
          label="Scenario"
          maxLength={220}
          value={card.question}
          onChange={(next) => onUpdateCard({ question: next })}
          className="text-xl sm:text-[1.4rem] leading-snug text-[#2E2925] text-center"
          style={{ fontFamily: 'var(--font-serif-story)' }}
        />

        {/* Participant Selection / Editing */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="grid grid-cols-2 gap-2.5 pt-1"
        >
          {isEditMode ? (
            <>
              <div className="rounded-xl border border-[#2E2925]/14 bg-[#FBF8F1] px-3 py-2">
                <span className="block text-[10px] text-[#8C8278] mb-0.5">Person 1</span>
                <EditableText
                  id={`deck-participant-0-${card.id}`}
                  as="span"
                  label="First name"
                  maxLength={28}
                  value={personA}
                  onChange={(next) => onUpdateParticipant(0, next)}
                  className="block text-sm sm:text-base font-medium text-[#2E2925] text-center"
                />
              </div>
              <div className="rounded-xl border border-[#2E2925]/14 bg-[#FBF8F1] px-3 py-2">
                <span className="block text-[10px] text-[#8C8278] mb-0.5">Person 2</span>
                <EditableText
                  id={`deck-participant-1-${card.id}`}
                  as="span"
                  label="Second name"
                  maxLength={28}
                  value={personB}
                  onChange={(next) => onUpdateParticipant(1, next)}
                  className="block text-sm sm:text-base font-medium text-[#2E2925] text-center"
                />
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onVoteMoreLikely('A')}
                aria-pressed={moreLikelyVote === 'A'}
                className={`min-h-[48px] rounded-xl px-3 py-2.5 text-sm sm:text-base font-medium border flex items-center justify-center gap-1.5 transition-all ${
                  moreLikelyVote === 'A'
                    ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925] shadow-xs'
                    : 'bg-[#FBF8F1] text-[#2E2925] border-[#2E2925]/15 hover:bg-[#F3ECE0] hover:border-[#2E2925]/35'
                }`}
              >
                {moreLikelyVote === 'A' && (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{personA}</span>
              </button>

              <button
                type="button"
                onClick={() => onVoteMoreLikely('B')}
                aria-pressed={moreLikelyVote === 'B'}
                className={`min-h-[48px] rounded-xl px-3 py-2.5 text-sm sm:text-base font-medium border flex items-center justify-center gap-1.5 transition-all ${
                  moreLikelyVote === 'B'
                    ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925] shadow-xs'
                    : 'bg-[#FBF8F1] text-[#2E2925] border-[#2E2925]/15 hover:bg-[#F3ECE0] hover:border-[#2E2925]/35'
                }`}
              >
                {moreLikelyVote === 'B' && (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{personB}</span>
              </button>
            </>
          )}
        </div>

        {/* Creator vote selector inside Edit mode */}
        {isEditMode && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="pt-2 border-t border-[#2E2925]/8 space-y-2 text-left"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#7B7167]">
              <span className="font-medium">Your vote (to compare at the end)</span>
              {creatorMoreLikelyVote && (
                <span className="text-[#5B7859] font-medium">Saved</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onVoteCreatorMoreLikely('A')}
                aria-pressed={creatorMoreLikelyVote === 'A'}
                className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-medium border flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                  creatorMoreLikelyVote === 'A'
                    ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925]'
                    : 'bg-[#FBF8F1] text-[#5C534B] border-[#2E2925]/14 hover:border-[#2E2925]/35 hover:text-[#2E2925]'
                }`}
              >
                {creatorMoreLikelyVote === 'A' && (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{personA}</span>
              </button>
              <button
                type="button"
                onClick={() => onVoteCreatorMoreLikely('B')}
                aria-pressed={creatorMoreLikelyVote === 'B'}
                className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-medium border flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                  creatorMoreLikelyVote === 'B'
                    ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925]'
                    : 'bg-[#FBF8F1] text-[#5C534B] border-[#2E2925]/14 hover:border-[#2E2925]/35 hover:text-[#2E2925]'
                }`}
              >
                {creatorMoreLikelyVote === 'B' && (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{personB}</span>
              </button>
            </div>
          </div>
        )}

        {!isEditMode && chosenName && (
          <p className="text-xs font-medium text-[#5B7859]">
            Voted: {chosenName}
          </p>
        )}

        {(card.followUp || isEditMode) && (
          <EditableText
            id={`deck-followup-${card.id}`}
            as="p"
            label="Follow-up note"
            placeholder="Add handwritten follow-up..."
            maxLength={140}
            value={card.followUp ?? ''}
            onChange={(next) => onUpdateCard({ followUp: next })}
            className="text-lg sm:text-xl text-[#8A756B] leading-snug text-center"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          />
        )}
      </div>
    );
  }

  // 4. Friendship Challenges (mini activity + separate creator/recipient completion toggle)
  return (
    <div className="my-auto py-1.5 flex flex-col justify-center space-y-3.5 text-center">
      {(card.challengeCategory || isEditMode) && (
        <div className="flex justify-center">
          <EditableText
            id={`deck-category-${card.id}`}
            as="span"
            label="Challenge category"
            placeholder="Category (e.g. Photo)"
            maxLength={30}
            value={card.challengeCategory ?? ''}
            onChange={(next) => onUpdateCard({ challengeCategory: next })}
            className="text-xs font-medium tracking-wide"
            style={{ color: accentColor }}
          />
        </div>
      )}

      <EditableText
        id={`deck-question-${card.id}`}
        as="p"
        multiline
        label="Challenge"
        maxLength={240}
        value={card.question}
        onChange={(next) => onUpdateCard({ question: next })}
        className="text-lg sm:text-xl leading-snug text-[#2E2925] text-center"
        style={{ fontFamily: 'var(--font-serif-story)' }}
      />

      {(card.followUp || isEditMode) && (
        <EditableText
          id={`deck-followup-${card.id}`}
          as="p"
          label="Tip or bonus note"
          placeholder="Add a playful bonus tip..."
          maxLength={140}
          value={card.followUp ?? ''}
          onChange={(next) => onUpdateCard({ followUp: next })}
          className="text-lg sm:text-xl text-[#8A756B] leading-snug text-center"
          style={{ fontFamily: 'var(--font-handwritten)' }}
        />
      )}

      <div onClick={(e) => e.stopPropagation()} className="pt-1 flex flex-col items-center gap-1.5">
        {isEditMode && (
          <span className="text-[11px] font-medium text-[#7B7167]">
            Your progress (to compare at the end)
          </span>
        )}
        <button
          type="button"
          onClick={isEditMode ? onToggleCreatorChallengeDone : onToggleChallengeDone}
          aria-pressed={isEditMode ? isCreatorChallengeDone : isChallengeDone}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full text-sm font-medium border transition-colors whitespace-nowrap ${
            (isEditMode ? isCreatorChallengeDone : isChallengeDone)
              ? 'bg-[#E5EFE3] border-[#6C8E68]/35 text-[#2E472D] hover:bg-[#DAE8D7]'
              : 'bg-[#FBF8F1] border-[#2E2925]/18 text-[#2E2925] hover:bg-[#F3ECE0]'
          }`}
        >
          {(isEditMode ? isCreatorChallengeDone : isChallengeDone) ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#4B6E48]" aria-hidden="true" />
              <span>{isEditMode ? 'You completed this' : 'Challenge completed'}</span>
            </>
          ) : (
            <>
              <Circle className="w-4 h-4 text-[#8C8278]" aria-hidden="true" />
              <span>{isEditMode ? 'Mark your progress' : 'Mark as completed'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

interface ComparisonRow {
  id: string;
  label: string;
  prompt: string;
  theirText: string | null;
  theirSubtext?: string;
  yourText: string | null;
  yourSubtext?: string;
  outcome: 'match' | 'different' | 'waiting';
  outcomeLabel: string;
}

interface DeckCompletionComparisonProps {
  kind: DeckKind;
  cards: DeckCardItem[];
  participants: [string, string];
  playProgress: DeckPlayProgress;
  creatorAnswers: DeckCreatorAnswers;
}

/**
 * Two-participant comparison on the deck completion screen.
 * Strictly separates recipient answers (Their answer) from creator answers (Your answer),
 * highlights agreements vs differences with both text and tone, and displays unanswered
 * entries honestly without fabricating any data.
 */
export const DeckCompletionComparison: React.FC<DeckCompletionComparisonProps> = ({
  kind,
  cards,
  participants,
  playProgress,
  creatorAnswers,
}) => {
  const creatorChallengeSet = new Set(creatorAnswers.completedChallengeIds);
  const recipientChallengeSet = new Set(playProgress.completedChallengeIds);

  const rows: ComparisonRow[] = cards.map((card) => {
    const label =
      kind === 'challenges' && card.challengeCategory
        ? card.challengeCategory
        : card.frontLabel;

    if (kind === 'this-or-that') {
      const theirPick = playProgress.thisOrThat[card.id];
      const yourPick = creatorAnswers.thisOrThat[card.id];
      const optionLabel = (choice: 'A' | 'B') =>
        choice === 'A' ? card.optionA ?? 'Option A' : card.optionB ?? 'Option B';

      const bothAnswered = Boolean(theirPick && yourPick);
      const isMatch = bothAnswered && theirPick!.choice === yourPick!.choice;

      return {
        id: card.id,
        label,
        prompt: card.question || `${card.optionA ?? 'Option A'} or ${card.optionB ?? 'Option B'}`,
        theirText: theirPick ? optionLabel(theirPick.choice) : null,
        theirSubtext: theirPick?.reason?.trim() || undefined,
        yourText: yourPick ? optionLabel(yourPick.choice) : null,
        yourSubtext: yourPick?.reason?.trim() || undefined,
        outcome: bothAnswered ? (isMatch ? 'match' : 'different') : 'waiting',
        outcomeLabel: bothAnswered
          ? isMatch
            ? 'Same pick'
            : 'Different'
          : 'Waiting',
      };
    }

    if (kind === 'more-likely') {
      const theirVote = playProgress.moreLikely[card.id];
      const yourVote = creatorAnswers.moreLikely[card.id];
      const nameFor = (v: 'A' | 'B') => (v === 'A' ? participants[0] : participants[1]);

      const bothAnswered = Boolean(theirVote && yourVote);
      const isMatch = bothAnswered && theirVote === yourVote;

      return {
        id: card.id,
        label,
        prompt: card.question,
        theirText: theirVote ? nameFor(theirVote) : null,
        yourText: yourVote ? nameFor(yourVote) : null,
        outcome: bothAnswered ? (isMatch ? 'match' : 'different') : 'waiting',
        outcomeLabel: bothAnswered
          ? isMatch
            ? 'Agreed'
            : 'Different'
          : 'Waiting',
      };
    }

    if (kind === 'challenges') {
      const theirDone = recipientChallengeSet.has(card.id);
      const yourDone = creatorChallengeSet.has(card.id);
      const anyDone = theirDone || yourDone;
      const bothDone = theirDone && yourDone;

      return {
        id: card.id,
        label,
        prompt: card.question,
        theirText: theirDone ? 'Completed' : null,
        yourText: yourDone ? 'Completed' : null,
        outcome: bothDone ? 'match' : anyDone ? 'different' : 'waiting',
        outcomeLabel: bothDone
          ? 'Both done'
          : anyDone
            ? 'One done'
            : 'Not yet',
      };
    }

    // questions
    const theirAnswer = playProgress.questions[card.id]?.trim() || null;
    const yourAnswer = creatorAnswers.questions[card.id]?.trim() || null;
    const bothAnswered = Boolean(theirAnswer && yourAnswer);

    return {
      id: card.id,
      label,
      prompt: card.question,
      theirText: theirAnswer,
      yourText: yourAnswer,
      outcome: bothAnswered ? 'match' : 'waiting',
      outcomeLabel: bothAnswered ? 'Both answered' : 'Waiting',
    };
  });

  const agreedCount = rows.filter((r) => r.outcome === 'match').length;
  const differentCount = rows.filter((r) => r.outcome === 'different').length;
  const theirAnsweredCount = rows.filter((r) => r.theirText !== null).length;
  const yourAnsweredCount = rows.filter((r) => r.yourText !== null).length;

  return (
    <div className="mt-8 pt-7 border-t border-[#2E2925]/10 text-left">
      <div className="text-center mb-5 space-y-1.5">
        <h3
          className="text-lg sm:text-xl font-medium text-[#2E2925]"
          style={{ fontFamily: 'var(--font-serif-story)' }}
        >
          Side by side
        </h3>
        <p className="text-xs text-[#645B53] tabular-nums">
          <span>Their answers: {theirAnsweredCount}/{rows.length}</span>
          <span aria-hidden="true"> · </span>
          <span>Your answers: {yourAnsweredCount}/{rows.length}</span>
          {agreedCount > 0 && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="text-[#4E6B53] font-medium">
                {kind === 'questions'
                  ? `${agreedCount} shared`
                  : `${agreedCount} matched`}
              </span>
            </>
          )}
          {differentCount > 0 && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="text-[#9E5A4B] font-medium">
                {differentCount} {kind === 'challenges' ? 'partial' : 'different'}
              </span>
            </>
          )}
        </p>
      </div>

      {/* Honest local-storage notice when creator hasn't filled answers or responses are local */}
      <p className="mb-5 text-[11px] sm:text-xs text-[#8C8278] text-center leading-relaxed max-w-md mx-auto">
        {yourAnsweredCount === 0
          ? 'No creator answers were added yet. Switch to Edit mode to save yours on this device. Responses stay local to this browser and do not sync across devices.'
          : 'Comparison reflects answers saved on this device. Deck responses are stored locally and do not sync across devices.'}
      </p>

      <div className="space-y-4">
        {rows.map((row) => (
          <div
            key={row.id}
            className="pt-4 first:pt-0 border-t first:border-t-0 border-[#2E2925]/8"
          >
            {/* Question / Category header + outcome text */}
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <div className="min-w-0">
                <p className="text-[11px] text-[#8C8278]">{row.label}</p>
                <p
                  className="text-sm sm:text-[0.95rem] text-[#2E2925] leading-snug mt-0.5"
                  style={{ fontFamily: 'var(--font-serif-story)' }}
                >
                  {row.prompt}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 mt-0.5 whitespace-nowrap ${
                  row.outcome === 'match'
                    ? 'text-[#4E6B53]'
                    : row.outcome === 'different'
                      ? 'text-[#9E5A4B]'
                      : 'text-[#8C8278]'
                }`}
              >
                {row.outcome === 'match' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : row.outcome === 'different' ? (
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                ) : null}
                <span>{row.outcomeLabel}</span>
              </span>
            </div>

            {/* Paired two-participant answers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div
                className={`rounded-xl px-3.5 py-2.5 border ${
                  row.outcome === 'match'
                    ? 'bg-[#F1F6F0] border-[#6C8E68]/22'
                    : row.outcome === 'different' && row.theirText
                      ? 'bg-[#FBF3F0] border-[#B56E6E]/20'
                      : 'bg-[#FBF8F1] border-[#2E2925]/8'
                }`}
              >
                <span className="block text-[10px] font-medium text-[#7B7167]">
                  Their answer
                </span>
                {row.theirText ? (
                  <>
                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#2E2925] leading-snug break-words">
                      {row.theirText}
                    </p>
                    {row.theirSubtext && (
                      <p className="mt-1 text-xs text-[#645B53] italic break-words">
                        “{row.theirSubtext}”
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-0.5 text-xs text-[#9B9186] italic">
                    Not answered yet
                  </p>
                )}
              </div>

              <div
                className={`rounded-xl px-3.5 py-2.5 border ${
                  row.outcome === 'match'
                    ? 'bg-[#F1F6F0] border-[#6C8E68]/22'
                    : row.outcome === 'different' && row.yourText
                      ? 'bg-[#FBF3F0] border-[#B56E6E]/20'
                      : 'bg-[#FBF8F1] border-[#2E2925]/8'
                }`}
              >
                <span className="block text-[10px] font-medium text-[#7B7167]">
                  Your answer
                </span>
                {row.yourText ? (
                  <>
                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#2E2925] leading-snug break-words">
                      {row.yourText}
                    </p>
                    {row.yourSubtext && (
                      <p className="mt-1 text-xs text-[#645B53] italic break-words">
                        “{row.yourSubtext}”
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-0.5 text-xs text-[#9B9186] italic">
                    Not answered yet
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export function buildComparisonRow(
  kind: DeckKind,
  card: DeckCardItem,
  participants: [string, string],
  playProgress: DeckPlayProgress,
  creatorAnswers: DeckCreatorAnswers
): ComparisonRow {
  const label =
    kind === 'challenges' && card.challengeCategory
      ? card.challengeCategory
      : card.frontLabel;

  if (kind === 'this-or-that') {
    const theirPick = playProgress.thisOrThat[card.id];
    const yourPick = creatorAnswers.thisOrThat[card.id];
    const optionLabel = (choice: 'A' | 'B') =>
      choice === 'A' ? card.optionA ?? 'Option A' : card.optionB ?? 'Option B';

    const bothAnswered = Boolean(theirPick && yourPick);
    const isMatch = bothAnswered && theirPick!.choice === yourPick!.choice;

    return {
      id: card.id,
      label,
      prompt: card.question || `${card.optionA ?? 'Option A'} or ${card.optionB ?? 'Option B'}`,
      theirText: theirPick ? optionLabel(theirPick.choice) : null,
      theirSubtext: theirPick?.reason?.trim() || undefined,
      yourText: yourPick ? optionLabel(yourPick.choice) : null,
      yourSubtext: yourPick?.reason?.trim() || undefined,
      outcome: bothAnswered ? (isMatch ? 'match' : 'different') : 'waiting',
      outcomeLabel: bothAnswered ? (isMatch ? 'Same pick' : 'Different') : 'Waiting',
    };
  }

  if (kind === 'more-likely') {
    const theirVote = playProgress.moreLikely[card.id];
    const yourVote = creatorAnswers.moreLikely[card.id];
    const nameFor = (v: 'A' | 'B') => (v === 'A' ? participants[0] : participants[1]);

    const bothAnswered = Boolean(theirVote && yourVote);
    const isMatch = bothAnswered && theirVote === yourVote;

    return {
      id: card.id,
      label,
      prompt: card.question,
      theirText: theirVote ? nameFor(theirVote) : null,
      yourText: yourVote ? nameFor(yourVote) : null,
      outcome: bothAnswered ? (isMatch ? 'match' : 'different') : 'waiting',
      outcomeLabel: bothAnswered ? (isMatch ? 'Agreed' : 'Different') : 'Waiting',
    };
  }

  if (kind === 'challenges') {
    const theirDone = playProgress.completedChallengeIds.includes(card.id);
    const yourDone = creatorAnswers.completedChallengeIds.includes(card.id);
    const anyDone = theirDone || yourDone;
    const bothDone = theirDone && yourDone;

    return {
      id: card.id,
      label,
      prompt: card.question,
      theirText: theirDone ? 'Completed' : null,
      yourText: yourDone ? 'Completed' : null,
      outcome: bothDone ? 'match' : anyDone ? 'different' : 'waiting',
      outcomeLabel: bothDone ? 'Both done' : anyDone ? 'One done' : 'Not yet',
    };
  }

  // questions
  const theirAnswer = playProgress.questions[card.id]?.trim() || null;
  const yourAnswer = creatorAnswers.questions[card.id]?.trim() || null;
  const bothAnswered = Boolean(theirAnswer && yourAnswer);

  return {
    id: card.id,
    label,
    prompt: card.question,
    theirText: theirAnswer,
    yourText: yourAnswer,
    outcome: bothAnswered ? 'match' : 'waiting',
    outcomeLabel: bothAnswered ? 'Both answered' : 'Waiting',
  };
}

interface DeckComparisonCardFaceProps {
  kind: DeckKind;
  card: DeckCardItem;
  index: number;
  total: number;
  participants: [string, string];
  playProgress: DeckPlayProgress;
  creatorAnswers: DeckCreatorAnswers;
}

/**
 * Single comparison card rendered in the original deck format (paper surface,
 * washi tape, coordinated palette, Fraunces/DM Sans typography, card numbering).
 */
export const DeckComparisonCardFace: React.FC<DeckComparisonCardFaceProps> = ({
  kind,
  card,
  index,
  total,
  participants,
  playProgress,
  creatorAnswers,
}) => {
  const palette = getWhiskerPalette(card.tone);
  const row = buildComparisonRow(kind, card, participants, playProgress, creatorAnswers);

  return (
    <div
      className="relative w-full h-full rounded-2xl paper-card p-6 sm:p-8 flex flex-col justify-between"
      style={{
        backgroundColor: palette.cardBg,
        borderColor: palette.border,
        color: palette.text,
      }}
    >
      {/* Matching top washi tape */}
      <span
        aria-hidden="true"
        className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 rounded-[2px] -rotate-1 pointer-events-none"
        style={{ backgroundColor: palette.tapeRgba }}
      />

      {/* Top row: Category / Label + Card Number */}
      <div
        className="flex items-center justify-between gap-2 text-xs tabular-nums shrink-0"
        style={{ color: palette.mutedText }}
      >
        <span
          className="font-medium tracking-wider uppercase truncate"
          style={{ color: palette.accent }}
        >
          {row.label}
        </span>
        <span className="shrink-0">
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>

      {/* Original Question + Both Answers */}
      <div className="my-auto py-4 flex flex-col justify-center space-y-5 overflow-y-auto px-0.5">
        <p
          className="text-xl sm:text-[1.45rem] leading-snug text-center"
          style={{ fontFamily: 'var(--font-serif-story)', color: palette.text }}
        >
          {row.prompt}
        </p>

        <div className="space-y-3 text-left">
          {/* Their Answer */}
          <div
            className="rounded-xl px-4 py-3 border"
            style={{
              backgroundColor: palette.cardBackBg,
              borderColor:
                row.outcome === 'match'
                  ? 'rgba(79, 108, 77, 0.32)'
                  : palette.border,
            }}
          >
            <span
              className="block text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: palette.mutedText }}
            >
              Their answer
            </span>
            {row.theirText ? (
              <>
                <p
                  className="mt-1 text-base sm:text-lg font-medium leading-snug break-words"
                  style={{ fontFamily: 'var(--font-serif-story)', color: palette.text }}
                >
                  {row.theirText}
                </p>
                {row.theirSubtext && (
                  <p
                    className="mt-1 text-xs italic break-words"
                    style={{ color: palette.mutedText }}
                  >
                    “{row.theirSubtext}”
                  </p>
                )}
              </>
            ) : (
              <p
                className="mt-1 text-sm italic"
                style={{ color: palette.mutedText }}
              >
                Not answered yet
              </p>
            )}
          </div>

          {/* Your Answer */}
          <div
            className="rounded-xl px-4 py-3 border"
            style={{
              backgroundColor: palette.insetBg,
              borderColor:
                row.outcome === 'match'
                  ? 'rgba(79, 108, 77, 0.32)'
                  : palette.border,
            }}
          >
            <span
              className="block text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: palette.mutedText }}
            >
              Your answer
            </span>
            {row.yourText ? (
              <>
                <p
                  className="mt-1 text-base sm:text-lg font-medium leading-snug break-words"
                  style={{ fontFamily: 'var(--font-serif-story)', color: palette.text }}
                >
                  {row.yourText}
                </p>
                {row.yourSubtext && (
                  <p
                    className="mt-1 text-xs italic break-words"
                    style={{ color: palette.mutedText }}
                  >
                    “{row.yourSubtext}”
                  </p>
                )}
              </>
            ) : (
              <p
                className="mt-1 text-sm italic"
                style={{ color: palette.mutedText }}
              >
                Not answered yet
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom footer: Match / Different / Waiting indicator */}
      <div
        className="flex items-center justify-center pt-3 border-t text-xs shrink-0"
        style={{ borderColor: palette.border }}
      >
        <span
          className={`inline-flex items-center gap-1.5 font-medium ${
            row.outcome === 'match'
              ? 'text-[#3F5D3D]'
              : row.outcome === 'different'
                ? 'text-[#8C4637]'
                : ''
          }`}
          style={row.outcome === 'waiting' ? { color: palette.mutedText } : undefined}
        >
          {row.outcome === 'match' ? (
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : row.outcome === 'different' ? (
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          ) : null}
          <span>{row.outcomeLabel}</span>
        </span>
      </div>
    </div>
  );
};

