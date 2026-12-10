import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { ExperienceConfig, TextAlignment } from '../data/experienceContent';
import { PAGE_LIMITS } from '../services/pageService';
import { MochiCharacter } from './Characters';
import { EditableButton, EditableText } from './InlineEditable';
import { useInlineEditor } from './InlineEditorContext';

interface WelcomeSceneProps {
  config: ExperienceConfig;
  onPatchConfig?: (patch: Partial<ExperienceConfig>) => void;
  onEnter: () => void;
}

export const WelcomeScene: React.FC<WelcomeSceneProps> = ({
  config,
  onPatchConfig,
  onEnter,
}) => {
  const { isEditMode } = useInlineEditor();
  const [entering, setEntering] = useState(false);

  const welcomeSubtitle = config.welcomeSubtitle ?? "I've made something for you.";
  const welcomeBody =
    config.welcomeBody ??
    "It's a little different from the usual stuff.\nCome on, take a look.";
  const welcomeCtaLabel = config.welcomeCtaLabel ?? 'Come in';

  const setAlignment = (key: string, align: TextAlignment) => {
    onPatchConfig?.({
      textAlignOverrides: {
        ...(config.textAlignOverrides ?? {}),
        [key]: align,
      },
    });
  };

  const handleEnter = () => {
    if (entering) return;
    if (isEditMode) {
      onEnter();
      return;
    }
    setEntering(true);
    window.setTimeout(() => {
      onEnter();
    }, 340);
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 min-h-[100dvh] w-full flex flex-col items-center justify-center px-6 py-16"
    >
      <div className="w-full max-w-lg mx-auto flex flex-col items-center text-center">
        {/* Mochi gently greets */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8"
        >
          <MochiCharacter
            mood={entering ? 'celebrating' : 'waving'}
            size={124}
          />
        </motion.div>

        {/* Gradual, warm short intro lines */}
        <div className="space-y-4 w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: isEditMode ? 0 : 0.15, ease: [0.16, 1, 0.3, 1] }}
          >
            <EditableText
              id="welcome-heading"
              as="h1"
              label="Welcome heading"
              value={config.friendLabel}
              maxLength={PAGE_LIMITS.friendLabel}
              alignment={config.textAlignOverrides?.['welcome-heading'] ?? 'center'}
              onAlignmentChange={(align) => setAlignment('welcome-heading', align)}
              onChange={(next) => onPatchConfig?.({ friendLabel: next })}
              className="text-3xl sm:text-4xl font-medium tracking-tight text-[#2E2925]"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: isEditMode ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <EditableText
              id="welcome-subtitle"
              as="p"
              label="Opening line"
              value={welcomeSubtitle}
              maxLength={140}
              alignment={config.textAlignOverrides?.['welcome-subtitle'] ?? 'center'}
              onAlignmentChange={(align) => setAlignment('welcome-subtitle', align)}
              onChange={(next) => onPatchConfig?.({ welcomeSubtitle: next })}
              className="text-lg sm:text-xl text-[#4C443D] leading-relaxed"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: isEditMode ? 0 : 1.05, ease: [0.16, 1, 0.3, 1] }}
          >
            <EditableText
              id="welcome-body"
              as="p"
              multiline
              label="Intro note"
              value={welcomeBody}
              maxLength={240}
              alignment={config.textAlignOverrides?.['welcome-body'] ?? 'center'}
              onAlignmentChange={(align) => setAlignment('welcome-body', align)}
              onChange={(next) => onPatchConfig?.({ welcomeBody: next })}
              className="text-base sm:text-lg text-[#6B6158] leading-relaxed whitespace-pre-line"
            />
          </motion.div>
        </div>

        {/* Single primary CTA — directly editable in Edit mode */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: isEditMode ? 0 : 1.35, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10"
        >
          <EditableButton
            id="welcome-cta"
            label={welcomeCtaLabel}
            fieldLabel="Button label"
            onLabelChange={(next) => onPatchConfig?.({ welcomeCtaLabel: next })}
            onAction={handleEnter}
            className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-7 py-3 rounded-full bg-[#2E2925] text-[#FBF8F1] text-base font-medium shadow-sm hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </EditableButton>
        </motion.div>

        {/* Subtle quiet hint about interactive stars */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ duration: 0.8, delay: isEditMode ? 0 : 1.9 }}
          className="mt-14 text-sm text-[#8C8278]"
          style={{ fontFamily: 'var(--font-handwritten)', fontSize: '1.1rem' }}
        >
          (psst — you can tap the little stars floating around)
        </motion.p>
      </div>
    </motion.section>
  );
};
