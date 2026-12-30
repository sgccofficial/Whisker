import React from 'react';
import { motion } from 'motion/react';
import { RotateCcw, ArrowLeft } from 'lucide-react';
import { ExperienceConfig, TextAlignment } from '../data/experienceContent';
import { PAGE_LIMITS } from '../services/pageService';
import { MochiCharacter } from './Characters';
import { EditableText } from './InlineEditable';
import { WhiskerPageEnding } from './WhiskerPageEnding';

interface EndingSceneProps {
  config: ExperienceConfig;
  onPatchConfig?: (patch: Partial<ExperienceConfig>) => void;
  onReplay: () => void;
  onBackHome?: () => void;
}

export const EndingScene: React.FC<EndingSceneProps> = ({
  config,
  onPatchConfig,
  onReplay,
  onBackHome,
}) => {
  const endingJoined = config.endingLines.join('\n');

  const setAlignment = (key: string, align: TextAlignment) => {
    onPatchConfig?.({
      textAlignOverrides: {
        ...(config.textAlignOverrides ?? {}),
        [key]: align,
      },
    });
  };

  const renderEndingLines = (raw: string) => {
    const lines = raw.split('\n');
    return (
      <div className="space-y-4">
        {lines.map((line, idx) => (
          <p
            key={idx}
            className={
              idx === 0
                ? 'text-xl text-[#8C8278] italic'
                : idx === 1
                  ? 'text-2xl sm:text-[1.75rem] text-[#2E2925] leading-snug pt-1'
                  : 'text-base sm:text-lg text-[#5B524A] leading-relaxed'
            }
            style={
              idx === 0 || idx === 1
                ? { fontFamily: 'var(--font-serif-story)' }
                : undefined
            }
          >
            {line}
          </p>
        ))}
      </div>
    );
  };

  return (
    <section
      aria-label="Closing message"
      className="relative z-10 w-full max-w-2xl mx-auto px-6 pt-12 pb-0 sm:pt-20 sm:pb-0"
    >
      {/* Subtle hairline divider marking the calmer, quieter chapter */}
      <div className="w-16 h-px bg-[#2E2925]/15 mx-auto mb-16 sm:mb-20" aria-hidden="true" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="paper-card rounded-2xl px-7 py-10 sm:px-12 sm:py-14 text-center"
      >
        <div className="max-w-md mx-auto">
          <EditableText
            id="ending-lines"
            multiline
            label="Closing message"
            maxLength={PAGE_LIMITS.endingText}
            value={endingJoined}
            alignment={config.textAlignOverrides?.['ending-lines'] ?? 'center'}
            onAlignmentChange={(align) => setAlignment('ending-lines', align)}
            onChange={(next) =>
              onPatchConfig?.({ endingLines: next.split('\n') })
            }
            renderDisplay={renderEndingLines}
            className="text-lg text-[#2E2925] leading-relaxed"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          />
        </div>

        {/* Handwritten sign-off + gently waving Mochi */}
        <div className="mt-10 pt-8 border-t border-[#2E2925]/8 flex flex-col items-center gap-4">
          <div className="w-full max-w-md">
            <EditableText
              id="ending-signoff"
              as="p"
              label="Handwritten sign-off"
              maxLength={PAGE_LIMITS.endingSignOff}
              value={config.endingSignOff}
              alignment={config.textAlignOverrides?.['ending-signoff'] ?? 'center'}
              onAlignmentChange={(align) => setAlignment('ending-signoff', align)}
              onChange={(next) => onPatchConfig?.({ endingSignOff: next })}
              className="text-2xl sm:text-3xl text-[#A86A6A]"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            />
          </div>

          <MochiCharacter mood="gentle-wave" size={96} />
        </div>
      </motion.div>

      {/* Quiet, understated footer links */}
      <div className="mt-12 flex flex-col items-center gap-2 text-sm text-[#7B7167]">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Start from the beginning</span>
          </button>

          {onBackHome && (
            <>
              <span aria-hidden="true" className="text-[#C7BEB3]">
                ·
              </span>

              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Whisker home</span>
              </button>
            </>
          )}
        </div>
      </div>

      <WhiskerPageEnding className="mt-16 sm:mt-20" />
    </section>
  );
};
