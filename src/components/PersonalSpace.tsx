import React, { useState, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Trash2, UserRound } from 'lucide-react';
import { ExperienceTemplate } from '../data/catalogue';
import {
  LocalCreationItem,
  loadLocalCreations,
  removeLocalCreation,
} from '../data/localCreations';
import { MochiCharacter } from './Characters';
import { TemplatePreview } from './ExperiencePreviews';
import { WhiskerPageEnding } from './WhiskerPageEnding';

interface PersonalSpaceProps {
  onBackHome: () => void;
  onExploreCatalogue: () => void;
  onOpenTemplate: (template: ExperienceTemplate, deckStorageId?: string) => void;
}

/**
 * Local-first personal space ("Your space") accessible from the Home header account icon.
 * Displays locally saved Whisker creations without fabricating sign-in or cloud sync,
 * and is structured to connect seamlessly to user authentication in a future stage.
 */
export const PersonalSpace: React.FC<PersonalSpaceProps> = ({
  onBackHome,
  onExploreCatalogue,
  onOpenTemplate,
}) => {
  const [creations, setCreations] = useState<LocalCreationItem[]>(() =>
    loadLocalCreations()
  );
  const [confirmClearId, setConfirmClearId] = useState<string | null>(null);

  const handleResetCreation = useCallback((item: LocalCreationItem) => {
    removeLocalCreation(item);
    setConfirmClearId(null);
    setCreations(loadLocalCreations());
  }, []);

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col relative overflow-x-clip">
      <div className="fixed inset-0 pointer-events-none paper-grain z-0" aria-hidden="true" />

      {/* Clean Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#FBF8F1]/92 backdrop-blur-sm border-b border-[#2E2925]/8 pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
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

          {/* Balanced right spacer matching Back button width */}
          <div className="w-11 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {/* Heading & Local-First Account Note */}
        <section className="max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs text-[#8C8278]">
            <UserRound className="w-3.5 h-3.5 text-[#A86A6A]" aria-hidden="true" />
            <span>Saved on this device</span>
          </div>

          <h1
            className="mt-2 text-3xl sm:text-4xl font-medium text-[#2E2925] tracking-tight"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            Your space
          </h1>

          <p className="mt-2.5 text-sm sm:text-base text-[#645B53] leading-relaxed">
            Every card and deck you customize is kept right here in this browser. Account
            sign-in and cross-device sync will connect here in a future update.
          </p>
        </section>

        {/* My Creations Section */}
        <section
          aria-label="My creations"
          className="mt-10 pt-8 border-t border-[#2E2925]/8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <h2
                className="text-2xl font-medium text-[#2E2925]"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                My creations
              </h2>
              <p className="mt-1 text-sm text-[#7B7167] tabular-nums">
                {creations.length === 0
                  ? 'No saved drafts on this device yet'
                  : `${creations.length} ${creations.length === 1 ? 'creation' : 'creations'} saved locally`}
              </p>
            </div>

            {creations.length > 0 && (
              <button
                type="button"
                onClick={onExploreCatalogue}
                className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-medium text-[#5C534B] hover:text-[#2E2925] transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                <span>Create another</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {creations.length === 0 ? (
            /* Thoughtful Empty State */
            <div className="paper-card rounded-2xl px-6 py-12 sm:px-10 sm:py-14 text-center max-w-xl mx-auto">
              <div className="flex justify-center mb-4">
                <MochiCharacter mood="reading" size={96} />
              </div>

              <h3
                className="text-xl sm:text-2xl font-medium text-[#2E2925]"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                Nothing saved here yet
              </h3>

              <p className="mt-2.5 text-sm sm:text-base text-[#645B53] leading-relaxed max-w-md mx-auto">
                Open any card or question deck, make a few personal touches, and it will
                appear here automatically so you can pick up right where you left off.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onExploreCatalogue}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap"
                >
                  <span>Explore experiences</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-[#2E2925] text-sm font-medium hover:bg-[#F4EFE4] transition-colors whitespace-nowrap"
                >
                  Back to home
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {creations.map((item) => {
                const isConfirming = confirmClearId === item.id;

                return (
                  <article
                    key={item.id}
                    className="paper-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenTemplate(item.template, item.deckStorageId)}
                        className="block w-full text-left rounded-xl focus-visible:outline-2"
                      >
                        <TemplatePreview template={item.template} compact />
                      </button>

                      <p className="mt-4 text-xs text-[#8C8278] tabular-nums">
                        {item.metaLabel}
                      </p>

                      <h3
                        className="mt-1.5 text-xl font-medium text-[#2E2925] truncate"
                        style={{ fontFamily: 'var(--font-serif-story)' }}
                      >
                        {item.title}
                      </h3>

                      <p className="mt-1 text-sm text-[#645B53] line-clamp-2 leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#2E2925]/8 flex items-center justify-between gap-2">
                      {isConfirming ? (
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="text-xs text-[#8F4D4D]">Clear local edits?</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmClearId(null)}
                              className="min-h-[36px] px-2.5 text-xs font-medium text-[#645B53] hover:text-[#2E2925]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResetCreation(item)}
                              className="min-h-[36px] px-3 rounded-full bg-[#9E4B4B] text-[#FFFDF8] text-xs font-medium hover:bg-[#843C3C]"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenTemplate(item.template, item.deckStorageId)}
                            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmClearId(item.id)}
                            aria-label={`Clear local edits for ${item.title}`}
                            title="Clear local edits"
                            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#7B7167] hover:text-[#9E4B4B] hover:bg-[#F7EAE8] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <WhiskerPageEnding className="max-w-5xl mx-auto px-5 sm:px-8 mt-4 sm:mt-6" />
    </div>
  );
};
