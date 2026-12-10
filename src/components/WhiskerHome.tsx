import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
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
import { MochiCharacter } from './Characters';
import {
  FormatIllustration,
  OccasionEmblem,
  TemplatePreview,
} from './ExperiencePreviews';

interface WhiskerHomeProps {
  onSelectFormat: (format: ExperienceFormatId) => void;
  onSelectOccasion: (occasion: OccasionId) => void;
  onOpenCatalogue: () => void;
  onLaunchTemplate: (template: ExperienceTemplate) => void;
}

export const WhiskerHome: React.FC<WhiskerHomeProps> = ({
  onSelectFormat,
  onSelectOccasion,
  onOpenCatalogue,
  onLaunchTemplate,
}) => {
  const featuredTemplates = getFeaturedTemplates();
  const bestFriendCardTemplate = EXPERIENCE_TEMPLATES.find((t) => t.id === 'best-friend-card');
  const bestFriendQuestionsTemplate = EXPERIENCE_TEMPLATES.find(
    (t) => t.id === 'best-friend-questions'
  );

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
      {/* Subtle warm paper grain */}
      <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FBF8F1]/92 backdrop-blur-sm border-b border-[#2E2925]/8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#top"
            className="text-xl font-semibold tracking-[-0.025em] text-[#2E2925] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-brand)' }}
          >
            whisker.
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#645B53]"
          >
            <a
              href="#featured"
              className="hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
            >
              Featured
            </a>
            <a
              href="#formats"
              className="hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
            >
              Formats
            </a>
            <a
              href="#occasions"
              className="hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
            >
              Occasions
            </a>
            <button
              type="button"
              onClick={onOpenCatalogue}
              className="hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
            >
              Catalogue
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenCatalogue}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Browse catalogue</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1 w-full">
        {/* Scrapbook-Inspired Hero Section */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-14 sm:pt-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left column: brand headline, warm copy, and entry CTA */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p
                className="text-2xl text-[#B56E6E]"
                style={{ fontFamily: 'var(--font-handwritten)' }}
              >
                little digital keepsakes
              </p>

              <h1
                className="mt-2 text-[clamp(2.35rem,4.8vw,3.7rem)] leading-[1.07] tracking-[-0.02em] font-medium text-[#2E2925] max-w-xl"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                Make something they&apos;ll remember.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#645B53] leading-relaxed max-w-lg">
                Whisker is a warm corner for crafting interactive cards, question decks, folded
                letters, and small surprises for the people who matter most.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenCatalogue}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm sm:text-base font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore experiences</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                {bestFriendCardTemplate && (
                  <button
                    type="button"
                    onClick={() => onLaunchTemplate(bestFriendCardTemplate)}
                    className="inline-flex items-center gap-1.5 min-h-[48px] px-3 py-2 text-sm sm:text-base font-medium text-[#5C534B] hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Open Best Friend Card</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Right column: tactile scrapbook collage desk with Mochi + live experience previews */}
            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-3xl bg-[#F4EDE1] border border-[#3A322C]/10 p-6 sm:p-8 flex flex-col justify-between overflow-hidden">
                <div className="flex items-center justify-between text-xs text-[#7B7167]">
                  <span>On the craft table</span>
                  <span
                    className="text-lg text-[#A86A6A]"
                    style={{ fontFamily: 'var(--font-handwritten)' }}
                  >
                    pick one to try
                  </span>
                </div>

                {/* Layered tactile keepsakes + Mochi */}
                <div className="relative my-6 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  {bestFriendCardTemplate && (
                    <motion.button
                      type="button"
                      onClick={() => onLaunchTemplate(bestFriendCardTemplate)}
                      whileHover={{ y: -4, rotate: -1 }}
                      whileTap={{ scale: 0.98 }}
                      className="text-left rounded-2xl bg-[#FFFDF8] p-3 border border-[#3A322C]/12 polaroid-shadow -rotate-1 transition-shadow hover:shadow-md focus-visible:outline-2"
                    >
                      <TemplatePreview template={bestFriendCardTemplate} compact />
                      <div className="mt-3 px-1">
                        <p className="text-xs text-[#8C8278]">Cards · Ready</p>
                        <p
                          className="mt-0.5 text-lg font-medium text-[#2E2925]"
                          style={{ fontFamily: 'var(--font-serif-story)' }}
                        >
                          {bestFriendCardTemplate.name}
                        </p>
                      </div>
                    </motion.button>
                  )}

                  {bestFriendQuestionsTemplate && (
                    <motion.button
                      type="button"
                      onClick={() => onLaunchTemplate(bestFriendQuestionsTemplate)}
                      whileHover={{ y: -4, rotate: 1 }}
                      whileTap={{ scale: 0.98 }}
                      className="text-left rounded-2xl bg-[#FFFDF8] p-3 border border-[#3A322C]/12 polaroid-shadow rotate-1 sm:mt-6 transition-shadow hover:shadow-md focus-visible:outline-2"
                    >
                      <TemplatePreview template={bestFriendQuestionsTemplate} compact />
                      <div className="mt-3 px-1">
                        <p className="text-xs text-[#7A6B9E]">Decks · Ready</p>
                        <p
                          className="mt-0.5 text-lg font-medium text-[#2E2925]"
                          style={{ fontFamily: 'var(--font-serif-story)' }}
                        >
                          {bestFriendQuestionsTemplate.name}
                        </p>
                      </div>
                    </motion.button>
                  )}
                </div>

                {/* Mochi waving at the corner of the table */}
                <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#2E2925]/8">
                  <div className="flex items-center gap-3">
                    <MochiCharacter mood="waving" size={56} />
                    <p
                      className="text-lg sm:text-xl text-[#5C534B] leading-tight"
                      style={{ fontFamily: 'var(--font-handwritten)' }}
                    >
                      made with care, meant to be tapped &amp; flipped
                    </p>
                  </div>
                </div>
              </div>
            </div>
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
                <button
                  key={format.id}
                  type="button"
                  onClick={() => onSelectFormat(format.id)}
                  className="group text-left paper-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2"
                >
                  <div>
                    <div
                      className="w-full rounded-xl overflow-hidden"
                      style={{ backgroundColor: format.accentBg }}
                    >
                      <FormatIllustration format={format.id} />
                    </div>

                    <div className="mt-4 flex items-baseline justify-between gap-3">
                      <h3
                        className="text-xl font-medium text-[#2E2925] group-hover:text-[#B56E6E] transition-colors"
                        style={{ fontFamily: 'var(--font-serif-story)' }}
                      >
                        {format.name}
                      </h3>
                      <ArrowUpRight
                        className="w-4 h-4 text-[#8C8278] group-hover:text-[#2E2925] transition-colors shrink-0"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-1.5 text-sm text-[#645B53] leading-relaxed">
                      {format.description}
                    </p>
                  </div>

                  <p className="mt-4 pt-3 border-t border-[#2E2925]/8 text-xs text-[#8C8278] tabular-nums">
                    <span>
                      {items.length} {items.length === 1 ? 'template' : 'templates'}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className={availableCount > 0 ? 'text-[#4E6B53] font-medium' : ''}>
                      {availableCount > 0 ? `${availableCount} ready` : 'Coming soon'}
                    </span>
                  </p>
                </button>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {OCCASION_CATEGORIES.map((occasion) => {
              const matching = getTemplatesByOccasion(occasion.id);
              const readyCount = matching.filter((t) => t.availability === 'available').length;
              return (
                <button
                  key={occasion.id}
                  type="button"
                  onClick={() => onSelectOccasion(occasion.id)}
                  className="group text-left rounded-2xl border border-[#2E2925]/10 p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2"
                  style={{ backgroundColor: occasion.accentBg }}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <OccasionEmblem occasion={occasion.id} />
                      <ArrowUpRight
                        className="w-4 h-4 text-[#7B7167] group-hover:text-[#2E2925] transition-colors"
                        aria-hidden="true"
                      />
                    </div>

                    <h3
                      className="mt-4 text-xl font-medium text-[#2E2925]"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      {occasion.name}
                    </h3>

                    <p className="mt-1.5 text-sm text-[#5C534B] leading-relaxed">
                      {occasion.description}
                    </p>
                  </div>

                  <p className="mt-4 text-xs text-[#7B7167] tabular-nums">
                    <span>
                      {matching.length} {matching.length === 1 ? 'idea' : 'ideas'}
                    </span>
                    {readyCount > 0 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span style={{ color: occasion.accentInk }} className="font-medium">
                          {readyCount} ready now
                        </span>
                      </>
                    )}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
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
