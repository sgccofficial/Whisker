import React from 'react';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import {
  EXPERIENCE_TEMPLATES,
  ExperienceFormatId,
  ExperienceTemplate,
  OccasionId,
  getFormatById,
  getOccasionById,
} from '../data/catalogue';
import { TemplatePreview } from './ExperiencePreviews';
import { WhiskerPageEnding } from './WhiskerPageEnding';

interface ExperienceCatalogueProps {
  selectedFormat: ExperienceFormatId | 'all';
  selectedOccasion: OccasionId | 'all';
  onBackHome: () => void;
  onLaunchTemplate: (template: ExperienceTemplate) => void;
}

export const ExperienceCatalogue: React.FC<ExperienceCatalogueProps> = ({
  selectedFormat,
  selectedOccasion,
  onBackHome,
  onLaunchTemplate,
}) => {
  const filteredTemplates = EXPERIENCE_TEMPLATES.filter((template) => {
    const matchesFormat = selectedFormat === 'all' || template.format === selectedFormat;
    const matchesOccasion =
      selectedOccasion === 'all' || template.occasions.includes(selectedOccasion);
    return matchesFormat && matchesOccasion;
  });

  const activeFormatInfo =
    selectedFormat !== 'all' ? getFormatById(selectedFormat) : null;
  const activeOccasionInfo =
    selectedOccasion !== 'all' ? getOccasionById(selectedOccasion) : null;

  const headingTitle = activeFormatInfo
    ? activeFormatInfo.name
    : activeOccasionInfo
      ? activeOccasionInfo.name
      : 'All experiences';

  const headingDescription = activeFormatInfo
    ? activeFormatInfo.description
    : activeOccasionInfo
      ? activeOccasionInfo.description
      : 'Browse every interactive card, deck, quiz, letter, scrapbook, and surprise in the Whisker collection.';

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
      <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

      {/* Clean Top Navigation: Back to Home + Centered Brand Wordmark */}
      <header className="sticky top-0 z-30 bg-[#FBF8F1]/92 backdrop-blur-sm border-b border-[#2E2925]/8 pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Back to home"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 rounded-full text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F2ECE1] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onBackHome}
            aria-label="Go to Whisker home"
            className="text-xl font-semibold tracking-[-0.025em] text-[#2E2925] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-brand)' }}
          >
            whisker.
          </button>

          {/* Balanced spacer to keep the wordmark truly centered */}
          <div className="w-11 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {/* Category Heading & Description */}
        <div className="max-w-2xl">
          <h1
            className="text-3xl sm:text-4xl font-medium text-[#2E2925] tracking-tight"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            {headingTitle}
          </h1>

          <p className="mt-2.5 text-sm sm:text-base text-[#645B53] leading-relaxed">
            {headingDescription}
          </p>
        </div>

        {/* Catalogue Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="mt-10 paper-card rounded-2xl p-8 sm:p-10 text-center max-w-lg mx-auto">
            <h2
              className="text-xl font-medium text-[#2E2925]"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            >
              No experiences here yet
            </h2>
            <p className="mt-2 text-sm text-[#645B53] leading-relaxed">
              Head back to Home to browse another format or occasion.
            </p>
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={onBackHome}
                className="min-h-[44px] px-5 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap"
              >
                Back to home
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((template) => {
              const formatInfo = getFormatById(template.format);
              const isAvailable = template.availability === 'available';

              return (
                <article
                  key={template.id}
                  className={`paper-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-transform duration-200 ${
                    isAvailable ? 'hover:-translate-y-0.5' : 'opacity-95'
                  }`}
                >
                  <div>
                    {isAvailable ? (
                      <button
                        type="button"
                        onClick={() => onLaunchTemplate(template)}
                        className="block w-full text-left rounded-xl focus-visible:outline-2"
                      >
                        <TemplatePreview template={template} />
                      </button>
                    ) : (
                      <TemplatePreview template={template} />
                    )}

                    <p className="mt-4 text-xs text-[#8C8278]">
                      <span>{formatInfo.name}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{template.primaryOccasionLabel}</span>
                    </p>

                    <h2
                      className="mt-1.5 text-xl font-medium text-[#2E2925]"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      {template.name}
                    </h2>

                    <p className="mt-1.5 text-sm text-[#645B53] leading-relaxed">
                      {template.shortDescription}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#2E2925]/8 flex items-center justify-between gap-3">
                    {isAvailable ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onLaunchTemplate(template)}
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Create</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span className="text-xs font-medium text-[#4E6B53] whitespace-nowrap">
                          Ready now
                        </span>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-[#EFE9DD] text-[#7B7167] text-sm font-medium cursor-not-allowed whitespace-nowrap shrink-0"
                        >
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Coming soon</span>
                        </button>
                        <span className="text-xs text-[#8C8278] whitespace-nowrap">
                          In the workshop
                        </span>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <WhiskerPageEnding className="max-w-6xl mx-auto px-5 sm:px-8 mt-4 sm:mt-6" />
    </div>
  );
};
