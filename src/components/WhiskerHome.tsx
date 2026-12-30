import React from 'react';
import { ArrowRight, ArrowUpRight, UserRound } from 'lucide-react';
import {
  EXPERIENCE_TEMPLATES,
  ExperienceFormatId,
  ExperienceTemplate,
  FORMAT_CATEGORIES,
  OCCASION_CATEGORIES,
  OccasionId,
  getFeaturedTemplates,
  getFormatById,
  getTemplatesByFormat,
  getTemplatesByOccasion,
} from '../data/catalogue';
import {
  FormatIllustration,
  OccasionIllustration,
  TemplatePreview,
} from './ExperiencePreviews';
import { WhiskerPageEnding } from './WhiskerPageEnding';

interface CategoryBrowseCardProps {
  title: string;
  description: string;
  accentBg: string;
  illustration: React.ReactNode;
  countLabel: string;
  statusLabel?: string;
  statusHighlight?: boolean;
  onClick: () => void;
}

const CategoryBrowseCard: React.FC<CategoryBrowseCardProps> = ({
  title,
  description,
  accentBg,
  illustration,
  countLabel,
  statusLabel,
  statusHighlight = false,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group text-left paper-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2"
  >
    <div>
      <div
        className="w-full rounded-xl overflow-hidden"
        style={{ backgroundColor: accentBg }}
      >
        {illustration}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-3">
        <h3
          className="text-xl font-medium text-[#2E2925] group-hover:text-[#B56E6E] transition-colors"
          style={{ fontFamily: 'var(--font-serif-story)' }}
        >
          {title}
        </h3>
        <ArrowUpRight
          className="w-4 h-4 text-[#8C8278] group-hover:text-[#2E2925] transition-colors shrink-0"
          aria-hidden="true"
        />
      </div>

      <p className="mt-1.5 text-sm text-[#645B53] leading-relaxed">
        {description}
      </p>
    </div>

    <p className="mt-4 pt-3 border-t border-[#2E2925]/8 text-xs text-[#8C8278] tabular-nums">
      <span>{countLabel}</span>
      {statusLabel && (
        <>
          <span aria-hidden="true"> · </span>
          <span className={statusHighlight ? 'text-[#4E6B53] font-medium' : ''}>
            {statusLabel}
          </span>
        </>
      )}
    </p>
  </button>
);

interface WhiskerHomeProps {
  onSelectFormat: (format: ExperienceFormatId) => void;
  onSelectOccasion: (occasion: OccasionId) => void;
  onOpenCatalogue: () => void;
  onOpenAccount: () => void;
  onLaunchTemplate: (template: ExperienceTemplate) => void;
}

export const WhiskerHome: React.FC<WhiskerHomeProps> = ({
  onSelectFormat,
  onSelectOccasion,
  onOpenCatalogue,
  onOpenAccount,
  onLaunchTemplate,
}) => {
  const featuredTemplates = getFeaturedTemplates();

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
      {/* Subtle warm paper grain */}
      <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

      {/* Minimal top-right account control (no bar, border, or nav chrome) */}
      <div className="relative z-20 w-full flex justify-end pt-[max(1rem,env(safe-area-inset-top))] px-5 sm:px-8">
        <button
          type="button"
          onClick={onOpenAccount}
          aria-label="Your account"
          title="Your space"
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF8] border border-[#2E2925]/14 text-[#2E2925] hover:bg-[#F2ECE1] hover:border-[#2E2925]/25 transition-colors shadow-2xs shrink-0"
        >
          <UserRound className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <main id="top" className="relative z-10 flex-1 w-full">
        {/* Focused, Balanced Editorial Hero with prominent muted wordmark */}
        <section className="max-w-4xl mx-auto px-5 sm:px-8 pt-6 pb-14 sm:pt-10 sm:pb-20 text-center">
          <h1
            className="text-[clamp(3.75rem,13vw,6.75rem)] font-semibold tracking-[-0.035em] leading-[0.95] text-[#2E2925]/22 select-none"
            style={{ fontFamily: 'var(--font-brand)' }}
          >
            whisker.
          </h1>

          <p
            className="mt-5 sm:mt-6 text-3xl sm:text-[2.1rem] text-[#B56E6E] leading-snug"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            little digital keepsakes
          </p>

          <p className="mt-4 text-base sm:text-lg text-[#645B53] leading-relaxed max-w-xl mx-auto">
            Whisker is a warm corner for crafting interactive cards, question decks, folded
            letters, and small surprises for the people who matter most.
          </p>

          <div className="mt-8 flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenCatalogue}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm sm:text-base font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore experiences</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Section 1: Featured Experiences */}
        <section
          id="featured"
          aria-label="Featured experiences"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16 border-t border-[#2E2925]/8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2
                className="text-2xl sm:text-3xl font-medium text-[#2E2925]"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                Featured experiences
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#645B53]">
                Ready to open, personalize, and enjoy right now.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenCatalogue}
              className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-medium text-[#5C534B] hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>View all {EXPERIENCE_TEMPLATES.length} templates</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {featuredTemplates.map((template) => {
              const formatInfo = getFormatById(template.format);
              return (
                <article
                  key={template.id}
                  className="paper-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onLaunchTemplate(template)}
                      className="block w-full text-left rounded-xl focus-visible:outline-2"
                    >
                      <TemplatePreview template={template} />
                    </button>

                    <p className="mt-4 text-xs text-[#8C8278]">
                      <span>{formatInfo.name}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{template.primaryOccasionLabel}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="text-[#4E6B53] font-medium">Available now</span>
                    </p>

                    <h3
                      className="mt-1.5 text-2xl font-medium text-[#2E2925]"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      {template.name}
                    </h3>

                    <p className="mt-2 text-sm sm:text-base text-[#645B53] leading-relaxed">
                      {template.shortDescription}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#2E2925]/8 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onLaunchTemplate(template)}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Create</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectFormat(template.format)}
                      className="inline-flex items-center gap-1 min-h-[44px] px-2 text-sm text-[#645B53] hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>More in {formatInfo.name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 2: Browse by Format (6 Categories) */}
        <section
          id="formats"
          aria-label="Browse by format"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16 border-t border-[#2E2925]/8"
        >
          <div className="mb-8">
            <h2
              className="text-2xl sm:text-3xl font-medium text-[#2E2925]"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            >
              Browse by format
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#645B53]">
              Choose how you want your gift to unfold—from folded cards to flippable decks.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {FORMAT_CATEGORIES.map((format) => {
              const items = getTemplatesByFormat(format.id);
              const availableCount = items.filter((t) => t.availability === 'available').length;
              return (
                <CategoryBrowseCard
                  key={format.id}
                  title={format.name}
                  description={format.description}
                  accentBg={format.accentBg}
                  illustration={<FormatIllustration format={format.id} />}
                  countLabel={`${items.length} ${items.length === 1 ? 'template' : 'templates'}`}
                  statusLabel={availableCount > 0 ? `${availableCount} ready` : 'Coming soon'}
                  statusHighlight={availableCount > 0}
                  onClick={() => onSelectFormat(format.id)}
                />
              );
            })}
          </div>
        </section>

        {/* Section 3: Browse by Occasion (6 Occasions) */}
        <section
          id="occasions"
          aria-label="Browse by occasion"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16 border-t border-[#2E2925]/8"
        >
          <div className="mb-8">
            <h2
              className="text-2xl sm:text-3xl font-medium text-[#2E2925]"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            >
              Browse by occasion
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#645B53]">
              Start from the moment you&apos;re celebrating—big milestones or quiet ordinary days.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {OCCASION_CATEGORIES.map((occasion) => {
              const matching = getTemplatesByOccasion(occasion.id);
              const readyCount = matching.filter((t) => t.availability === 'available').length;
              return (
                <CategoryBrowseCard
                  key={occasion.id}
                  title={occasion.name}
                  description={occasion.description}
                  accentBg={occasion.accentBg}
                  illustration={<OccasionIllustration occasion={occasion.id} />}
                  countLabel={`${matching.length} ${matching.length === 1 ? 'idea' : 'ideas'}`}
                  statusLabel={readyCount > 0 ? `${readyCount} ready` : 'Coming soon'}
                  statusHighlight={readyCount > 0}
                  onClick={() => onSelectOccasion(occasion.id)}
                />
              );
            })}
          </div>
        </section>
      </main>

      <WhiskerPageEnding className="max-w-6xl mx-auto px-5 sm:px-8 mt-4 sm:mt-6" />
    </div>
  );
};
