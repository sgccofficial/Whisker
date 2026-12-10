import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  ArrowUpRight,
  SlidersHorizontal,
  Trash2,
  LogIn,
  LogOut,
  Loader2,
  Image as ImageIcon,
  Link2,
  Check,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  FEATURED_PAGE_ID,
  PAGE_LIMITS,
  WhiskerPageRecord,
  buildShareablePageUrl,
} from '../services/pageService';

interface HomePageProps {
  pages: WhiskerPageRecord[];
  authUser: User | null;
  authReady: boolean;
  loadingPages: boolean;
  authBusy: boolean;
  statusMessage: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenPage: (page: WhiskerPageRecord, openEditor?: boolean) => void;
  onCreatePage: (title: string, greeting: string) => Promise<void>;
  onDeletePage: (page: WhiskerPageRecord) => Promise<void>;
}

function formatShortDate(ms: number): string {
  if (!ms) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

interface CoverImageProps {
  src: string;
  alt: string;
  className?: string;
}

const CoverImage: React.FC<CoverImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F4EDE2] to-[#E8DDD0] text-[#8C8278] ${className}`}
      >
        <ImageIcon className="w-6 h-6 opacity-60" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};

export const HomePage: React.FC<HomePageProps> = ({
  pages,
  authUser,
  authReady,
  loadingPages,
  authBusy,
  statusMessage,
  onSignIn,
  onSignOut,
  onOpenPage,
  onCreatePage,
  onDeletePage,
}) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newGreeting, setNewGreeting] = useState('Hey, you.');
  const [creating, setCreating] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const featuredPage = pages.find((p) => p.id === FEATURED_PAGE_ID) ?? pages[0];
  const coverPrimary = featuredPage?.config.photos[0];
  const coverSecondary = featuredPage?.config.photos[1];

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !creating) {
        setCreateOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, creating]);

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      await onCreatePage(newTitle.trim() || 'Untitled page', newGreeting.trim() || 'Hey, you.');
      setCreateOpen(false);
      setNewTitle('');
      setNewGreeting('Hey, you.');
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmDelete = async (page: WhiskerPageRecord) => {
    setDeletingId(page.id);
    try {
      await onDeletePage(page);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const handleCopyLink = async (page: WhiskerPageRecord) => {
    try {
      await navigator.clipboard.writeText(buildShareablePageUrl(page.id));
      setCopiedId(page.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === page.id ? null : prev));
      }, 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const firstName =
    authUser?.displayName?.split(' ')[0] ||
    authUser?.email?.split('@')[0] ||
    'Account';

  return (
    <div className="min-h-[100dvh] w-full bg-[#FBF8F1] text-[#2E2925] flex flex-col">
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
              href="#your-pages"
              className="hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
            >
              Your pages
            </a>
            <a
              href="#featured"
              className="hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
            >
              Featured
            </a>
          </nav>

          {/* Zone 3: Single auth action */}
          <div className="flex items-center gap-3 shrink-0">
            {!authReady ? (
              <span className="text-xs text-[#8C8278] whitespace-nowrap">Loading...</span>
            ) : authUser ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-sm text-[#645B53] max-w-[160px] truncate">
                  {firstName}
                </span>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] hover:bg-[#F4EFE4] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {authBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                {authBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 w-full">
        {/* Editorial Hero Split */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-14 sm:pt-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left column: editorial copy & primary action */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm text-[#7B7167]">Personal interactive experiences</p>

              <h1
                className="mt-3 text-[clamp(2.25rem,4.4vw,3.5rem)] leading-[1.08] tracking-[-0.02em] font-medium text-[#2E2925] max-w-xl"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                Small moments, kept in pages worth opening.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#645B53] leading-relaxed max-w-lg">
                Create thoughtful, interactive digital experiences filled with letters, Polaroid
                snapshots, and quiet hidden notes—or reopen any page you&apos;ve already made.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Create a new page</span>
                </button>

                {featuredPage && (
                  <button
                    type="button"
                    onClick={() => onOpenPage(featuredPage)}
                    className="inline-flex items-center gap-1.5 min-h-[46px] px-3 py-2 text-sm font-medium text-[#5C534B] hover:text-[#2E2925] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Open featured page</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {!authUser && authReady && (
                <p className="mt-6 text-sm text-[#7B7167]">
                  Working locally on this device.{' '}
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={authBusy}
                    className="text-[#2E2925] underline underline-offset-4 decoration-[#2E2925]/30 hover:decoration-[#2E2925] transition-colors"
                  >
                    Sign in with Google
                  </button>{' '}
                  to sync your pages across browsers.
                </p>
              )}

              {statusMessage && (
                <p
                  role="status"
                  className="mt-4 text-sm text-[#8F4D4D]"
                >
                  {statusMessage}
                </p>
              )}
            </div>

            {/* Right column: tactile Polaroid showcase opening the featured page */}
            <div id="featured" className="lg:col-span-5 flex">
              {featuredPage && (
                <button
                  type="button"
                  onClick={() => onOpenPage(featuredPage)}
                  className="group relative w-full text-left paper-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2"
                >
                  <div className="flex items-center justify-between text-xs text-[#8C8278]">
                    <span>Featured page</span>
                    <span className="inline-flex items-center gap-1 text-[#5C534B] group-hover:text-[#2E2925] transition-colors">
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>

                  {/* Layered Polaroid visual anchor */}
                  <div className="relative my-6 h-56 sm:h-64 flex items-center justify-center">
                    {coverSecondary && (
                      <div className="absolute right-3 sm:right-6 top-3 w-36 sm:w-40 bg-[#FFFDF8] p-2 pb-6 rounded-[4px] border border-[#3A322C]/10 polaroid-shadow rotate-[5deg] transition-transform duration-300 group-hover:rotate-[7deg]">
                        <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#EFE9DD]">
                          <CoverImage src={coverSecondary.src} alt={coverSecondary.alt} />
                        </div>
                      </div>
                    )}
                    {coverPrimary && (
                      <div className="relative z-10 -translate-x-5 sm:-translate-x-7 w-44 sm:w-48 bg-[#FFFDF8] p-2.5 pb-7 rounded-[4px] border border-[#3A322C]/10 polaroid-shadow -rotate-[3deg] transition-transform duration-300 group-hover:-rotate-[1deg]">
                        <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#EFE9DD]">
                          <CoverImage src={coverPrimary.src} alt={coverPrimary.alt} />
                        </div>
                        <p
                          className="mt-2 text-lg text-[#3D352E] truncate"
                          style={{ fontFamily: 'var(--font-handwritten)' }}
                        >
                          {featuredPage.title}
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <h2
                      className="text-xl font-medium text-[#2E2925]"
                      style={{ fontFamily: 'var(--font-serif-story)' }}
                    >
                      {featuredPage.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#645B53] line-clamp-2 leading-relaxed">
                      {featuredPage.config.openingLetter}
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Existing Pages Library */}
        <section
          id="your-pages"
          aria-label="Your Whisker pages"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16 border-t border-[#2E2925]/8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2
                className="text-2xl sm:text-3xl font-medium text-[#2E2925]"
                style={{ fontFamily: 'var(--font-serif-story)' }}
              >
                Your pages
              </h2>
              <p className="mt-1.5 text-sm text-[#7B7167] tabular-nums">
                {pages.length} {pages.length === 1 ? 'page' : 'pages'}
                <span aria-hidden="true"> · </span>
                {authUser ? `Signed in as ${authUser.email}` : 'Saved on this device'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full border border-[#2E2925]/15 bg-[#FFFDF8] text-sm font-medium text-[#2E2925] hover:bg-[#F4EFE4] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New page</span>
            </button>
          </div>

          {loadingPages ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className="paper-card rounded-2xl p-4 animate-pulse space-y-4"
                >
                  <div className="aspect-[4/3] w-full rounded-xl bg-[#EFE9DD]" />
                  <div className="h-5 w-1/2 rounded bg-[#EFE9DD]" />
                  <div className="h-4 w-5/6 rounded bg-[#F4EFE4]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {pages.map((page) => {
                const isFeatured = page.id === FEATURED_PAGE_ID;
                const cover = page.config.photos[0];
                const dateLabel = formatShortDate(page.updatedAtMs);
                const sourceLabel =
                  page.source === 'featured'
                    ? 'Featured'
                    : page.source === 'cloud'
                      ? 'Synced'
                      : 'Local draft';
                const isConfirmingDelete = confirmDeleteId === page.id;

                return (
                  <article
                    key={page.id}
                    className="group paper-card rounded-2xl p-4 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div>
                      {/* Clickable thumbnail + title area to open the page */}
                      <button
                        type="button"
                        onClick={() => onOpenPage(page)}
                        className="block w-full text-left focus-visible:outline-2 rounded-xl"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#EFE9DD]">
                          <CoverImage
                            src={cover?.src ?? ''}
                            alt={cover?.alt ?? page.title}
                            className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        </div>

                        <h3
                          className="mt-4 text-xl font-medium text-[#2E2925] truncate"
                          style={{ fontFamily: 'var(--font-serif-story)' }}
                        >
                          {page.title}
                        </h3>

                        <p className="mt-1.5 text-sm text-[#645B53] leading-relaxed line-clamp-2 min-h-[2.6rem]">
                          {page.config.openingLetter}
                        </p>
                      </button>

                      {/* Quiet unboxed metadata line (zero pills) */}
                      <p className="mt-3 text-xs text-[#8C8278] tabular-nums">
                        <span>{page.config.photos.length} photos</span>
                        <span aria-hidden="true"> · </span>
                        <span>{sourceLabel}</span>
                        {dateLabel && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>Updated {dateLabel}</span>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Card actions */}
                    <div className="mt-4 pt-3.5 border-t border-[#2E2925]/8 flex items-center justify-between gap-2">
                      {isConfirmingDelete ? (
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="text-xs text-[#8F4D4D]">Delete this page?</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={deletingId === page.id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-2.5 text-xs font-medium text-[#645B53] hover:text-[#2E2925] transition-colors whitespace-nowrap"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === page.id}
                              onClick={() => handleConfirmDelete(page)}
                              className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-full bg-[#9E4B4B] text-[#FFFDF8] text-xs font-medium hover:bg-[#843C3C] disabled:opacity-50 transition-colors whitespace-nowrap"
                            >
                              {deletingId === page.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                              ) : null}
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenPage(page)}
                            className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#2E2925] hover:text-[#B56E6E] transition-colors whitespace-nowrap shrink-0"
                          >
                            <span>Open page</span>
                            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onOpenPage(page, true)}
                              aria-label={`Edit ${page.title}`}
                              title="Edit photos and notes"
                              className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#645B53] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors"
                            >
                              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                            </button>

                            {page.source === 'cloud' && (
                              <button
                                type="button"
                                onClick={() => handleCopyLink(page)}
                                aria-label={`Copy share link for ${page.title}`}
                                title={copiedId === page.id ? 'Link copied' : 'Copy share link'}
                                className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#645B53] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors"
                              >
                                {copiedId === page.id ? (
                                  <Check className="w-4 h-4 text-[#4E6B53]" aria-hidden="true" />
                                ) : (
                                  <Link2 className="w-4 h-4" aria-hidden="true" />
                                )}
                              </button>
                            )}

                            {!isFeatured && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(page.id)}
                                aria-label={`Delete ${page.title}`}
                                title="Delete page"
                                className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#7B7167] hover:text-[#9E4B4B] hover:bg-[#F7EAE8] transition-colors"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}

              {/* Quiet creation tile inside the grid */}
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="rounded-2xl border border-dashed border-[#2E2925]/20 bg-[#FFFDF8]/50 hover:bg-[#FFFDF8] hover:border-[#2E2925]/35 p-6 min-h-[300px] flex flex-col items-center justify-center text-center transition-colors"
              >
                <span className="w-11 h-11 rounded-full bg-[#F4EFE4] text-[#2E2925] flex items-center justify-center mb-3">
                  <Plus className="w-5 h-5" aria-hidden="true" />
                </span>
                <span
                  className="text-lg font-medium text-[#2E2925]"
                  style={{ fontFamily: 'var(--font-serif-story)' }}
                >
                  Create a new page
                </span>
                <span className="mt-1 text-xs text-[#7B7167] max-w-[200px] leading-relaxed">
                  Start with a fresh letter, 6 photo slots, and hidden notes.
                </span>
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Quiet editorial footer */}
      <footer className="max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 border-t border-[#2E2925]/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-[#8C8278]">
        <span
          className="font-semibold text-[#5C534B] tracking-[-0.02em]"
          style={{ fontFamily: 'var(--font-brand)' }}
        >
          whisker.
        </span>
        <span>Thoughtful interactive experiences, made to keep.</span>
      </footer>

      {/* Create New Page Modal */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              if (!creating) setCreateOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Create a new Whisker page"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#241F1B]/45 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/12 shadow-2xl p-6 sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    className="text-2xl font-medium text-[#2E2925]"
                    style={{ fontFamily: 'var(--font-serif-story)' }}
                  >
                    Create a new page
                  </h2>
                  <p className="mt-1 text-sm text-[#645B53]">
                    Give your page a title and greeting—you can customize every note and photo once it opens.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setCreateOpen(false)}
                  aria-label="Close create page dialog"
                  className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#645B53] hover:bg-[#F4EFE4] transition-colors shrink-0"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSubmitCreate} className="mt-6 space-y-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#5C534B]">Page title</span>
                  <input
                    type="text"
                    autoFocus
                    maxLength={PAGE_LIMITS.title}
                    placeholder="e.g. For Maya, Birthday card, Sunday notes"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl bg-[#FBF8F1] border border-[#2E2925]/15 px-3.5 py-2.5 text-sm text-[#2E2925]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C534B]">Opening greeting</span>
                  <input
                    type="text"
                    maxLength={PAGE_LIMITS.friendLabel}
                    placeholder="Hey, you."
                    value={newGreeting}
                    onChange={(e) => setNewGreeting(e.target.value)}
                    className="mt-1.5 w-full rounded-xl bg-[#FBF8F1] border border-[#2E2925]/15 px-3.5 py-2.5 text-sm text-[#2E2925]"
                  />
                </label>

                <div className="pt-3 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => setCreateOpen(false)}
                    className="min-h-[44px] px-4 py-2 rounded-full text-sm font-medium text-[#645B53] hover:text-[#2E2925] hover:bg-[#F4EFE4] transition-colors whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {creating && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>Create page</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
