import React from 'react';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import {
  EXPERIENCE_TEMPLATES,
  ExperienceFormatId,
  ExperienceTemplate,
  FORMAT_CATEGORIES,
  OCCASION_CATEGORIES,
  OccasionId,
  getFormatById,
  getOccasionById,
} from '../data/catalogue';
import { TemplatePreview } from './ExperiencePreviews';

interface ExperienceCatalogueProps {
  selectedFormat: ExperienceFormatId | 'all';
  selectedOccasion: OccasionId | 'all';
  onChangeFormat: (format: ExperienceFormatId | 'all') => void;
  onChangeOccasion: (occasion: OccasionId | 'all') => void;
  onBackHome: () => void;
  onLaunchTemplate: (template: ExperienceTemplate) => void;
}

export const ExperienceCatalogue: React.FC<ExperienceCatalogueProps> = ({
  selectedFormat,
  selectedOccasion,
  onChangeFormat,
  onChangeOccasion,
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
      : 'Experience catalogue';

  const headingDescription = activeFormatInfo
    ? activeFormatInfo.description
    : activeOccasionInfo
      ? activeOccasionInfo.description
      : 'Browse every interactive card, deck, quiz, letter, scrapbook, and surprise in the Whisker collection.';

  const hasActiveFilter = selectedFormat !== 'all' || selectedOccasion !== 'all';

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
      <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

      {/* Compact single-row top navigation */}
      <header className="sticky top-0 z-30 bg-[#FBF8F1]/92 backdrop-blur-sm border-b border-[#2E2925]/8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 -ml-2 text-sm font-medium text-[#5C534B] hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Home</span>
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

          <div className="flex items-center justify-end min-w-[76px] shrink-0">
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={() => {
                  onChangeFormat('all');
                  onChangeOccasion('all');
                }}
                className="min-h-[40px] px-3 rounded-full text-xs sm:text-sm font-medium text-[#645B53] hover:text-[#2E2925] hover:bg-[#EFE9DD] transition-colors whitespace-nowrap shrink-0"
              >
                Show all
              </button>
            ) : (
              <span className="text-xs text-[#8C8278] tabular-nums whitespace-nowrap">
                {EXPERIENCE_TEMPLATES.length} templates
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {/* Section Header */}
        <div className="max-w-2xl">
          <p className="text-xs text-[#8C8278] tabular-nums">
            <span>Whisker catalogue</span>
            {activeFormatInfo && activeOccasionInfo && (
              <>
                <span aria-hidden="true"> · </span>
                <span>{activeOccasionInfo.name}</span>
              </>
            )}
            <span aria-hidden="true"> · </span>
            <span>
              {filteredTemplates.length}{' '}
              {filteredTemplates.length === 1 ? 'template' : 'templates'}
            </span>
          </p>

          <h1
            className="mt-2 text-3xl sm:text-4xl font-medium text-[#2E2925] tracking-tight"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            {headingTitle}
          </h1>

          <p className="mt-2.5 text-sm sm:text-base text-[#645B53] leading-relaxed">
            {headingDescription}
          </p>
        </div>

        {/* Interactive Format & Occasion Filter Controls */}
        <div className="mt-8 space-y-4 pb-8 border-b border-[#2E2925]/8">
          {/* Format Filter Bar */}
          <div>
            <p className="text-xs font-medium text-[#7B7167] mb-2">Format</p>
            <div
              role="tablist"
              aria-label="Filter by experience format"
              className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedFormat === 'all'}
                onClick={() => onChangeFormat('all')}
                className={`min-h-[42px] px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedFormat === 'all'
                    ? 'bg-[#2E2925] text-[#FFFDF8]'
                    : 'bg-[#FFFDF8] border border-[#2E2925]/12 text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4]'
                }`}
              >
                All formats
              </button>

              {FORMAT_CATEGORIES.map((format) => {
                const isActive = selectedFormat === format.id;
                return (
                  <button
                    key={format.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onChangeFormat(format.id)}
                    className={`min-h-[42px] px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#2E2925] text-[#FFFDF8]'
                        : 'bg-[#FFFDF8] border border-[#2E2925]/12 text-[#5C534B] hover:text-[#2E2925] hover:bg-[#F4EFE4]'
                    }`}
                  >
                    {format.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Occasion Filter Bar */}
          <div>
            <p className="text-xs font-medium text-[#7B7167] mb-2">Occasion</p>
            <div
              role="tablist"
              aria-label="Filter by occasion"
              className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedOccasion === 'all'}
                onClick={() => onChangeOccasion('all')}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedOccasion === 'all'
                    ? 'bg-[#EFE7DA] text-[#2E2925] border border-[#2E2925]/20'
                    : 'text-[#645B53] hover:text-[#2E2925] hover:bg-[#F4EFE4]'
                }`}
              >
                All occasions
              </button>

              {OCCASION_CATEGORIES.map((occasion) => {
                const isActive = selectedOccasion === occasion.id;
                return (
                  <button
                    key={occasion.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onChangeOccasion(occasion.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#EFE7DA] text-[#2E2925] border border-[#2E2925]/20'
                        : 'text-[#645B53] hover:text-[#2E2925] hover:bg-[#F4EFE4]'
                    }`}
                  >
                    {occasion.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Catalogue Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="mt-12 paper-card rounded-2xl p-8 sm:p-10 text-center max-w-lg mx-auto">
            <h2
              className="text-xl font-medium text-[#2E2925]"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            >
              No templates match that combination yet
            </h2>
            <p className="mt-2 text-sm text-[#645B53] leading-relaxed">
              Try switching the occasion filter or view all templates in this format.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {selectedOccasion !== 'all' && (
                <button
                  type="button"
                  onClick={() => onChangeOccasion('all')}
                  className="min-h-[44px] px-5 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap"
                >
                  Clear occasion filter
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onChangeFormat('all');
                  onChangeOccasion('all');
                }}
                className="min-h-[44px] px-5 py-2 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-[#2E2925] text-sm font-medium hover:bg-[#F4EFE4] transition-colors whitespace-nowrap"
              >
                Show all templates
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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

                    {/* Clean unboxed metadata (format · occasion · availability) */}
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

      {/* Quiet Editorial Footer */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 border-t border-[#2E2925]/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-[#8C8278]">
        <span
          className="font-semibold text-[#5C534B] tracking-[-0.025em]"
          style={{ fontFamily: 'var(--font-brand)' }}
        >
          whisker.
        </span>
        <span>Make something they&apos;ll remember.</span>
      </footer>
    </div>
  );
};
