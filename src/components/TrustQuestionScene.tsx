import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MochiCharacter, MochiMood } from './Characters';
import {
  ExperienceConfig,
  INITIAL_NO_REACTIONS,
  FURTHER_NO_REACTIONS,
  NoReaction,
  TextAlignment,
} from '../data/experienceContent';
import { EditableButton, EditableText } from './InlineEditable';
import { useInlineEditor } from './InlineEditorContext';

interface TrustQuestionSceneProps {
  config: ExperienceConfig;
  onPatchConfig?: (patch: Partial<ExperienceConfig>) => void;
  onYes: () => void;
}

export const TrustQuestionScene: React.FC<TrustQuestionSceneProps> = ({
  config,
  onPatchConfig,
  onYes,
}) => {
  const { isEditMode } = useInlineEditor();
  const [noCount, setNoCount] = useState(0);
  const [currentReaction, setCurrentReaction] = useState<NoReaction | null>(null);
  const lastRandomIndex = useRef<number>(-1);

  const trustIntroLine =
    config.trustIntroLine ??
    'Okay... before I show it to you, I need to ask you something.';
  const trustQuestion =
    config.trustQuestion ?? 'Do you trust me as your best friend?';
  const trustYesLabel = config.trustYesLabel ?? 'YES';
  const trustNoLabel = config.trustNoLabel ?? 'NO';

  const setAlignment = (key: string, align: TextAlignment) => {
    onPatchConfig?.({
      textAlignOverrides: {
        ...(config.textAlignOverrides ?? {}),
        [key]: align,
      },
    });
  };

  const handleNo = () => {
    const nextCount = noCount + 1;
    setNoCount(nextCount);

    if (nextCount <= INITIAL_NO_REACTIONS.length) {
      setCurrentReaction(INITIAL_NO_REACTIONS[nextCount - 1]);
      return;
    }

    // Pick a different playful response each time from FURTHER_NO_REACTIONS
    let nextIdx = Math.floor(Math.random() * FURTHER_NO_REACTIONS.length);
    if (nextIdx === lastRandomIndex.current) {
      nextIdx = (nextIdx + 1) % FURTHER_NO_REACTIONS.length;
    }
    lastRandomIndex.current = nextIdx;
    setCurrentReaction(FURTHER_NO_REACTIONS[nextIdx]);
  };

  const characterMood: MochiMood = currentReaction ? currentReaction.mood : 'curious';
  const characterOffset = currentReaction?.characterOffset ?? 'center';

  const offsetAnimate =
    characterOffset === 'peek-left'
      ? { x: -46, y: 4, rotate: 9 }
      : characterOffset === 'peek-right'
        ? { x: 46, y: 4, rotate: -9 }
        : characterOffset === 'low'
          ? { x: 0, y: 10, rotate: 0 }
          : { x: 0, y: 0, rotate: 0 };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 min-h-[100dvh] w-full flex flex-col items-center justify-center px-6 py-16"
    >
      <div className="w-full max-w-xl mx-auto flex flex-col items-center text-center">
        {/* Mochi's stage — shifts playfully with each No */}
        <div className="relative h-36 w-full flex items-center justify-center mb-4">
          <motion.div
            animate={offsetAnimate}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          >
            <MochiCharacter mood={characterMood} size={126} />
          </motion.div>
        </div>

        {/* Dynamic reaction bubble for the Please Loop */}
        <div className="min-h-[56px] w-full flex items-center justify-center mb-4 px-2">
          <AnimatePresence mode="wait">
            {currentReaction ? (
              <motion.div
                key={`no-${noCount}`}
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="inline-block rounded-2xl paper-card px-5 py-2.5 text-[#3B342E]"
              >
                <p className="text-base sm:text-lg font-medium leading-snug">
                  {currentReaction.message}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="intro-line"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.4 }}
                className="w-full max-w-md"
              >
                <EditableText
                  id="trust-intro"
                  as="p"
                  label="Lead-in line"
                  value={trustIntroLine}
                  maxLength={180}
                  alignment={config.textAlignOverrides?.['trust-intro'] ?? 'center'}
                  onAlignmentChange={(align) => setAlignment('trust-intro', align)}
                  onChange={(next) => onPatchConfig?.({ trustIntroLine: next })}
                  className="text-base sm:text-lg text-[#6B6158] leading-relaxed"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* The focal question */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: isEditMode ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-lg"
        >
          <EditableText
            id="trust-question"
            as="h2"
            multiline
            label="Question"
            value={trustQuestion}
            maxLength={160}
            alignment={config.textAlignOverrides?.['trust-question'] ?? 'center'}
            onAlignmentChange={(align) => setAlignment('trust-question', align)}
            onChange={(next) => onPatchConfig?.({ trustQuestion: next })}
            className="text-3xl sm:text-4xl md:text-[2.65rem] font-medium tracking-tight text-[#2E2925] leading-[1.2]"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          />
        </motion.div>

        {/* Two comfortable, always-usable buttons (directly editable in Edit mode) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: isEditMode ? 0 : 0.35 }}
          className="mt-10 flex items-center justify-center gap-4 w-full max-w-xs"
        >
          <div className="flex-1 flex justify-center">
            <EditableButton
              id="trust-yes-btn"
              label={trustYesLabel}
              fieldLabel="Yes button label"
              maxLength={24}
              onLabelChange={(next) => onPatchConfig?.({ trustYesLabel: next })}
              onAction={onYes}
              className="w-full min-h-[52px] px-7 py-3 rounded-full bg-[#B56E6E] text-[#FFFDF8] text-base font-medium shadow-sm hover:bg-[#9E5B5B] transition-colors whitespace-nowrap shrink-0"
            />
          </div>

          <div className="flex-1 flex justify-center">
            <EditableButton
              id="trust-no-btn"
              label={trustNoLabel}
              fieldLabel="No button label"
              maxLength={24}
              onLabelChange={(next) => onPatchConfig?.({ trustNoLabel: next })}
              onAction={handleNo}
              className="w-full min-h-[52px] px-7 py-3 rounded-full bg-[#FFFDF8] text-[#4C443D] text-base font-medium border border-[#2E2925]/15 hover:border-[#2E2925]/30 hover:bg-[#F7F2E8] transition-colors whitespace-nowrap shrink-0"
            />
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
};
