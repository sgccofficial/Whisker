import React, { useState, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { ExperienceFormatId, ExperienceTemplate, OccasionId } from '../data/catalogue';
import { DEFAULT_EXPERIENCE } from '../data/experienceContent';

const TONE_SURFACES: Record<
  ExperienceTemplate['accentTone'],
  { bg: string; tape: string; accent: string; soft: string }
> = {
  rose: {
    bg: '#F7ECE8',
    tape: 'rgba(217, 155, 155, 0.55)',
    accent: '#B56E6E',
    soft: '#EED6D2',
  },
  lavender: {
    bg: '#EFEBF6',
    tape: 'rgba(201, 191, 220, 0.65)',
    accent: '#7A6B9E',
    soft: '#E1D9F0',
  },
  sage: {
    bg: '#EBF2EA',
    tape: 'rgba(168, 188, 165, 0.6)',
    accent: '#5F7C5D',
    soft: '#D9E6D7',
  },
  peach: {
    bg: '#F8EFE6',
    tape: 'rgba(234, 197, 175, 0.65)',
    accent: '#A96E4B',
    soft: '#F0DEC9',
  },
  blue: {
    bg: '#EBF1F7',
    tape: 'rgba(184, 204, 224, 0.65)',
    accent: '#567596',
    soft: '#D6E4F0',
  },
};

const SafePhoto: React.FC<{ src: string; alt: string; className?: string }> = ({
  src,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-[#EFE8DC] text-[#8C8278] ${className}`}
      >
        <ImageIcon className="w-5 h-5 opacity-60" aria-hidden="true" />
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

/**
 * Handcrafted scrapbook-style visual vignette for each of the 6 format categories.
 */
export const FormatIllustration: React.FC<{ format: ExperienceFormatId }> = ({ format }) => {
  switch (format) {
    case 'cards':
      return (
        <div className="relative w-full h-28 flex items-center justify-center overflow-hidden">
          <div className="relative w-32 h-20 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 shadow-xs -rotate-2 flex flex-col items-center justify-center overflow-hidden">
            <svg
              viewBox="0 0 128 80"
              fill="none"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <path
                d="M0 0L64 44L128 0"
                fill="#F7EFE4"
                stroke="#3A322C"
                strokeOpacity="0.18"
                strokeWidth="1.2"
              />
              <path
                d="M0 80L64 38L128 80"
                fill="#F3E8D8"
                fillOpacity="0.6"
                stroke="#3A322C"
                strokeOpacity="0.12"
                strokeWidth="1"
              />
            </svg>
            <span className="relative z-10 w-6 h-6 rounded-full bg-[#D18B8B] text-[#FFFDF8] text-[11px] flex items-center justify-center shadow-xs">
              ♡
            </span>
          </div>
          <div className="absolute right-6 bottom-3 w-7 h-7 rounded-full bg-[#FFFDF8] border border-[#3A322C]/15 flex items-center justify-center text-xs text-[#B56E6E] rotate-12">
            ✦
          </div>
        </div>
      );

    case 'decks':
      return (
        <div className="relative w-full h-28 flex items-center justify-center overflow-hidden">
          <div className="relative w-24 h-20 flex items-center justify-center">
            <div className="absolute w-16 h-20 rounded-lg bg-[#E4DCF2] border border-[#3A322C]/15 -rotate-12 -translate-x-5 translate-y-1" />
            <div className="absolute w-16 h-20 rounded-lg bg-[#F5ECE2] border border-[#3A322C]/15 rotate-12 translate-x-5 translate-y-1" />
            <div className="relative z-10 w-18 h-22 rounded-lg bg-[#FFFDF8] border border-[#3A322C]/18 shadow-xs flex flex-col items-center justify-center px-2 text-center">
              <span className="w-5 h-1 rounded-full bg-[#C9BFDC] mb-1.5" />
              <span
                className="text-lg leading-none text-[#5E527B]"
                style={{ fontFamily: 'var(--font-handwritten)' }}
              >
                ask me
              </span>
              <span className="mt-1.5 text-[10px] text-[#8C8278]">01 / 10</span>
            </div>
          </div>
        </div>
      );

    case 'quizzes':
      return (
        <div className="relative w-full h-28 flex items-center justify-center overflow-hidden">
          <div className="w-32 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 shadow-xs p-2.5 rotate-1 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#A8BCA5] text-[#FFFDF8] text-[9px] flex items-center justify-center">
                ✓
              </span>
              <span className="h-1.5 flex-1 rounded-full bg-[#2E2925]/18" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full border border-[#3A322C]/25" />
              <span className="h-1.5 w-16 rounded-full bg-[#2E2925]/10" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full border border-[#3A322C]/25" />
              <span className="h-1.5 w-20 rounded-full bg-[#2E2925]/10" />
            </div>
          </div>
        </div>
      );

    case 'letters':
      return (
        <div className="relative w-full h-28 flex items-center justify-center overflow-hidden">
          <div className="relative w-30 h-22">
            <div className="absolute inset-x-1 top-3 h-16 rounded-lg bg-[#F5E8D8] border border-[#3A322C]/15 -rotate-3" />
            <div className="relative z-10 w-full h-18 mt-1 rounded-lg bg-[#FFFDF8] border border-[#3A322C]/16 shadow-xs px-3 py-2 flex flex-col justify-between rotate-1">
              <span
                className="text-base leading-none text-[#A96E4B]"
                style={{ fontFamily: 'var(--font-handwritten)' }}
              >
                Open when...
              </span>
              <div className="space-y-1">
                <div className="h-1 w-full rounded-full bg-[#2E2925]/12" />
                <div className="h-1 w-4/5 rounded-full bg-[#2E2925]/10" />
              </div>
            </div>
          </div>
        </div>
      );

    case 'scrapbooks':
      return (
        <div className="relative w-full h-28 flex items-center justify-center overflow-hidden">
          <div className="relative flex items-center justify-center">
            <div className="w-16 h-20 bg-[#FFFDF8] p-1.5 pb-4 rounded-[3px] border border-[#3A322C]/15 shadow-xs -rotate-6 -mr-3">
              <div className="w-full h-full rounded-[2px] bg-[#D6E4F0]" />
            </div>
            <div className="relative z-10 w-18 h-21 bg-[#FFFDF8] p-1.5 pb-5 rounded-[3px] border border-[#3A322C]/16 shadow-xs rotate-3">
              <span
                className="absolute -top-2 left-1/2 -translate-x-1/2 w-8 h-2.5 rounded-[1px]"
                style={{ backgroundColor: 'rgba(217, 155, 155, 0.55)' }}
              />
              <div className="w-full h-full rounded-[2px] bg-[#EFE3D2] flex items-center justify-center text-[#8C8278] text-xs">
                ✿
              </div>
            </div>
          </div>
        </div>
      );

    case 'surprises':
      return (
        <div className="relative w-full h-28 flex items-center justify-center overflow-hidden">
          <svg viewBox="0 0 96 84" fill="none" className="w-24 h-20" aria-hidden="true">
            <rect
              x="20"
              y="32"
              width="56"
              height="40"
              rx="6"
              fill="#FFFDF8"
              stroke="#3A322C"
              strokeWidth="1.6"
            />
            <rect
              x="16"
              y="22"
              width="64"
              height="13"
              rx="4"
              fill="#F6E5DA"
              stroke="#3A322C"
              strokeWidth="1.6"
            />
            <path d="M48 22V72" stroke="#D18B8B" strokeWidth="5" />
            <path
              d="M48 22C42 12 31 12 32 18C33 22 43 22 48 22Z"
              fill="#EAC5AF"
              stroke="#3A322C"
              strokeWidth="1.5"
            />
            <path
              d="M48 22C54 12 65 12 64 18C63 22 53 22 48 22Z"
              fill="#EAC5AF"
              stroke="#3A322C"
              strokeWidth="1.5"
            />
            <circle cx="80" cy="18" r="2.2" fill="#D99B9B" />
            <circle cx="14" cy="48" r="2" fill="#A8BCA5" />
          </svg>
        </div>
      );
  }
};

/**
 * Hand-drawn small keepsake emblem for each of the 6 occasion cards.
 */
export const OccasionEmblem: React.FC<{ occasion: OccasionId }> = ({ occasion }) => {
  switch (occasion) {
    case 'friendship':
      return (
        <svg viewBox="0 0 40 40" fill="none" className="w-9 h-9" aria-hidden="true">
          <path
            d="M14 23C10.5 20.4 8 18 8 14.8C8 12.4 9.8 10.7 12 10.7C13.4 10.7 14.7 11.4 15.5 12.6C16.3 11.4 17.6 10.7 19 10.7C21.2 10.7 23 12.4 23 14.8C23 18 20.5 20.4 17 23L15.5 24.3L14 23Z"
            fill="#E8B7B7"
            stroke="#3A322C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M27.5 16L28.7 19.6L32.3 20.8L28.7 22L27.5 25.6L26.3 22L22.7 20.8L26.3 19.6L27.5 16Z"
            fill="#F3D6A4"
            stroke="#3A322C"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'birthday':
      return (
        <svg viewBox="0 0 40 40" fill="none" className="w-9 h-9" aria-hidden="true">
          <rect
            x="10"
            y="20"
            width="20"
            height="12"
            rx="3"
            fill="#F5DFC4"
            stroke="#3A322C"
            strokeWidth="1.5"
          />
          <path
            d="M10 25C12.5 27 15 27 17.5 25C20 23 22.5 23 25 25C27 26.6 28.5 26.6 30 25"
            stroke="#B56E6E"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path d="M20 14V20" stroke="#3A322C" strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M20 8C22 10.5 22 12.5 20 13.8C18 12.5 18 10.5 20 8Z"
            fill="#EAC58A"
            stroke="#3A322C"
            strokeWidth="1.3"
          />
        </svg>
      );

    case 'love':
      return (
        <svg viewBox="0 0 40 40" fill="none" className="w-9 h-9" aria-hidden="true">
          <rect
            x="7"
            y="12"
            width="26"
            height="18"
            rx="3.5"
            fill="#FFFDF8"
            stroke="#3A322C"
            strokeWidth="1.5"
          />
          <path d="M8 13L20 22L32 13" stroke="#3A322C" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="20" cy="21" r="3.4" fill="#D18B8B" stroke="#3A322C" strokeWidth="1.2" />
        </svg>
      );

    case 'anniversary':
      return (
        <svg viewBox="0 0 40 40" fill="none" className="w-9 h-9" aria-hidden="true">
          <circle cx="16.5" cy="21" r="7" stroke="#3A322C" strokeWidth="1.6" fill="#E6DFF2" fillOpacity="0.65" />
          <circle cx="23.5" cy="21" r="7" stroke="#3A322C" strokeWidth="1.6" fill="#F6DFDD" fillOpacity="0.55" />
          <path
            d="M20 9.5L21 12.2L23.7 13.2L21 14.2L20 16.9L19 14.2L16.3 13.2L19 12.2L20 9.5Z"
            fill="#EAC58A"
          />
        </svg>
      );

    case 'just-because':
      return (
        <svg viewBox="0 0 40 40" fill="none" className="w-9 h-9" aria-hidden="true">
          <path d="M20 21V33" stroke="#5F7C5D" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M20 28C16.5 26.8 14 28 14.5 30.2C16.5 30.8 18.8 29.8 20 28Z"
            fill="#A8BCA5"
            stroke="#3A322C"
            strokeWidth="1.2"
          />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="20"
              cy="12.5"
              rx="2.6"
              ry="4.5"
              transform={`rotate(${deg} 20 17)`}
              fill="#FFFDF8"
              stroke="#3A322C"
              strokeWidth="1.2"
            />
          ))}
          <circle cx="20" cy="17" r="3" fill="#EAC58A" stroke="#3A322C" strokeWidth="1.3" />
        </svg>
      );

    case 'long-distance':
      return (
        <svg viewBox="0 0 40 40" fill="none" className="w-9 h-9" aria-hidden="true">
          <path
            d="M8 21L31 11L24 29L19 22.5L8 21Z"
            fill="#DDEAF6"
            stroke="#3A322C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M31 11L19 22.5" stroke="#3A322C" strokeWidth="1.3" />
          <path
            d="M9 29C12 28 14 29.5 16.5 27.5"
            stroke="#567596"
            strokeWidth="1.4"
            strokeDasharray="2.5 2.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

const OCCASION_VIGNETTE_ACCENTS: Record<
  OccasionId,
  { tape: string; dot: string; tilt: string; backCard: string }
> = {
  friendship: {
    tape: 'rgba(217, 155, 155, 0.52)',
    dot: '#D99B9B',
    tilt: '-rotate-2',
    backCard: '#F3E5DE',
  },
  birthday: {
    tape: 'rgba(234, 197, 175, 0.62)',
    dot: '#EAC58A',
    tilt: 'rotate-2',
    backCard: '#F4E5D2',
  },
  love: {
    tape: 'rgba(217, 155, 155, 0.55)',
    dot: '#D18B8B',
    tilt: '-rotate-1',
    backCard: '#F2DCDB',
  },
  anniversary: {
    tape: 'rgba(201, 191, 220, 0.62)',
    dot: '#B5A6D1',
    tilt: 'rotate-1',
    backCard: '#E5DEF2',
  },
  'just-because': {
    tape: 'rgba(168, 188, 165, 0.58)',
    dot: '#A8BCA5',
    tilt: '-rotate-2',
    backCard: '#DFEAE0',
  },
  'long-distance': {
    tape: 'rgba(184, 204, 224, 0.62)',
    dot: '#98B4D2',
    tilt: 'rotate-2',
    backCard: '#DCE7F3',
  },
};

/**
 * Handcrafted scrapbook-style visual vignette for each of the 6 occasion cards,
 * matching FormatIllustration's exact h-28 panel geometry and paper-craft feel.
 */
export const OccasionIllustration: React.FC<{ occasion: OccasionId }> = ({ occasion }) => {
  const accent = OCCASION_VIGNETTE_ACCENTS[occasion];
  return (
    <div className="relative w-full h-28 flex items-center justify-center overflow-hidden">
      <div className="relative flex items-center justify-center">
        {/* Soft offset backing paper slip */}
        <div
          aria-hidden="true"
          className="absolute w-24 h-18 rounded-xl border border-[#3A322C]/12 rotate-6 translate-x-2 translate-y-1"
          style={{ backgroundColor: accent.backCard }}
        />

        {/* Crisp cream keepsake card framing the occasion emblem */}
        <div
          className={`relative z-10 w-26 h-19 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 shadow-xs flex items-center justify-center ${accent.tilt}`}
        >
          <span
            aria-hidden="true"
            className="washi-tape absolute -top-2 left-1/2 -translate-x-1/2 w-10 h-3 rounded-[2px]"
            style={{ backgroundColor: accent.tape }}
          />
          <div className="scale-110 flex items-center justify-center">
            <OccasionEmblem occasion={occasion} />
          </div>
        </div>
      </div>

      {/* Subtle corner craft dots matching FormatIllustration's light accents */}
      <span
        aria-hidden="true"
        className="absolute right-7 bottom-4 w-2 h-2 rounded-full opacity-75"
        style={{ backgroundColor: accent.dot }}
      />
      <span
        aria-hidden="true"
        className="absolute left-7 top-4 w-1.5 h-1.5 rounded-full opacity-55"
        style={{ backgroundColor: accent.dot }}
      />
    </div>
  );
};

/**
 * Distinct tactile scrapbook/paper miniature preview for each of the 12 templates.
 */
export const TemplatePreview: React.FC<{
  template: ExperienceTemplate;
  compact?: boolean;
}> = ({ template, compact = false }) => {
  const surface = TONE_SURFACES[template.accentTone];
  const heightClass = compact ? 'h-44 sm:h-48' : 'h-48 sm:h-52';
  const coverPhoto = DEFAULT_EXPERIENCE.photos[0];
  const secondPhoto = DEFAULT_EXPERIENCE.photos[1];

  return (
    <div
      className={`relative w-full ${heightClass} rounded-xl overflow-hidden flex items-center justify-center p-4`}
      style={{ backgroundColor: surface.bg }}
    >
      {/* Subtle tactile dot grain */}
      <div className="absolute inset-0 paper-grain opacity-75 pointer-events-none" aria-hidden="true" />

      {template.previewKind === 'best-friend-card' && (
        <div className="relative flex items-center justify-center w-full h-full">
          {secondPhoto && (
            <div className="absolute right-4 sm:right-6 top-4 w-24 sm:w-28 bg-[#FFFDF8] p-1.5 pb-4 rounded-[3px] border border-[#3A322C]/12 shadow-sm rotate-[6deg]">
              <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-[#EFE8DC]">
                <SafePhoto src={secondPhoto.src} alt={secondPhoto.alt} />
              </div>
            </div>
          )}
          <div className="relative z-10 -translate-x-4 w-36 sm:w-40 bg-[#FFFDF8] p-2 pb-6 rounded-[4px] border border-[#3A322C]/14 polaroid-shadow -rotate-[3deg]">
            <span
              className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-4 rounded-[2px] -rotate-2"
              style={{ backgroundColor: surface.tape }}
              aria-hidden="true"
            />
            <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-[#EFE8DC]">
              {coverPhoto ? (
                <SafePhoto src={coverPhoto.src} alt={coverPhoto.alt} />
              ) : (
                <div className="w-full h-full bg-[#EFE8DC]" />
              )}
            </div>
            <p
              className="mt-1.5 text-base leading-none text-[#3A322C] truncate"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              For you ♡
            </p>
          </div>
        </div>
      )}

      {template.previewKind === 'birthday-card' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-4 flex flex-col items-center text-center -rotate-1">
          <span
            className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-3.5 rounded-[2px]"
            style={{ backgroundColor: surface.tape }}
            aria-hidden="true"
          />
          <svg viewBox="0 0 64 56" fill="none" className="w-12 h-11" aria-hidden="true">
            <rect x="14" y="30" width="36" height="20" rx="5" fill="#F8EFE6" stroke="#3A322C" strokeWidth="1.5" />
            <path d="M14 38 C22 43, 28 34, 36 38 C42 42, 46 37, 50 38" stroke="#A96E4B" strokeWidth="1.6" />
            <rect x="29" y="16" width="6" height="14" rx="2" fill="#F0DEC9" stroke="#3A322C" strokeWidth="1.3" />
            <path d="M32 6 C36 11, 35 15, 32 16 C29 15, 28 11, 32 6 Z" fill="#F3C16E" stroke="#3A322C" strokeWidth="1.2" />
          </svg>
          <p className="mt-1 text-lg text-[#A96E4B]" style={{ fontFamily: 'var(--font-handwritten)' }}>
            make a wish
          </p>
        </div>
      )}

      {template.previewKind === 'appreciation-card' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-3.5 rotate-1 space-y-2">
          <p className="text-lg leading-none text-[#5F7C5D]" style={{ fontFamily: 'var(--font-handwritten)' }}>
            thank you for...
          </p>
          <div className="space-y-1.5 text-[11px] text-[#5C534B]">
            <div className="rounded-md bg-[#EBF2EA] px-2.5 py-1">Listening so gently</div>
            <div className="rounded-md bg-[#EBF2EA]/60 px-2.5 py-1">Always showing up</div>
          </div>
        </div>
      )}

      {template.previewKind === 'anniversary-card' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-4 text-center -rotate-2">
          <span
            className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-3.5 rounded-[2px]"
            style={{ backgroundColor: surface.tape }}
            aria-hidden="true"
          />
          <p className="text-[10px] uppercase tracking-[0.12em] text-[#7A6B9E]">Chapter by chapter</p>
          <p className="mt-1.5 text-2xl font-medium text-[#2E2925] tabular-nums" style={{ fontFamily: 'var(--font-serif-story)' }}>
            365+
          </p>
          <p className="text-[11px] text-[#7B7167]">days & counting</p>
        </div>
      )}

      {template.previewKind === 'just-because-card' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-4 rotate-1 text-center">
          <p className="text-lg text-[#B56E6E]" style={{ fontFamily: 'var(--font-handwritten)' }}>
            pocket reminder
          </p>
          <div className="mt-2 rounded-lg border border-dashed border-[#D99B9B] px-3 py-2 text-[11px] text-[#5C534B]">
            Just thinking of you today ♡
          </div>
        </div>
      )}

      {template.previewKind === 'long-distance-friendship-card' && (
        <div className="relative w-46 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-4 -rotate-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#567596]">
            <span>City A</span>
            <span className="tracking-widest">- - ✈ - -</span>
            <span>City B</span>
          </div>
          <p className="mt-3 text-center text-sm text-[#2E2925]" style={{ fontFamily: 'var(--font-serif-story)' }}>
            Same sky, different clocks
          </p>
        </div>
      )}

      {template.previewKind === 'personalised-friendship-card' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-4 text-center rotate-2">
          <p className="text-[10px] uppercase tracking-[0.12em] text-[#A96E4B]">Dedicated to</p>
          <p className="mt-1 text-xl text-[#2E2925]" style={{ fontFamily: 'var(--font-handwritten)' }}>
            your nickname ♡
          </p>
          <p className="mt-1 text-[10px] text-[#7B7167]">inside jokes inside</p>
        </div>
      )}

      {template.previewKind === 'best-friend-questions' && (
        <div className="relative flex items-center justify-center w-full h-full">
          <div className="absolute w-32 h-36 rounded-xl bg-[#E4DCF2] border border-[#3A322C]/14 -rotate-[9deg] -translate-x-7 translate-y-1" />
          <div className="absolute w-32 h-36 rounded-xl bg-[#F5EAE1] border border-[#3A322C]/14 rotate-[8deg] translate-x-7 translate-y-1.5" />
          <div className="relative z-10 w-36 h-38 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/16 polaroid-shadow p-3.5 flex flex-col justify-between text-center -rotate-1">
            <span
              className="washi-tape absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3.5 rounded-[2px]"
              style={{ backgroundColor: surface.tape }}
              aria-hidden="true"
            />
            <span className="text-[10px] text-[#8C8278] tabular-nums">Card 01 · Tap to flip</span>
            <p
              className="text-sm leading-snug text-[#2E2925]"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            >
              What was your honest first impression of me?
            </p>
            <span
              className="text-sm text-[#7A6B9E]"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              24 starter cards
            </span>
          </div>
        </div>
      )}

      {template.previewKind === 'this-or-that' && (
        <div className="relative flex items-center justify-center gap-3">
          <div className="w-24 h-28 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 shadow-xs p-3 flex flex-col justify-between -rotate-4">
            <span className="text-[10px] text-[#A96E4B]">This</span>
            <p
              className="text-sm text-[#2E2925] leading-snug"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            >
              Late night drive
            </p>
            <span className="text-xs text-[#8C8278]">✦</span>
          </div>
          <span
            className="text-xl text-[#8C8278]"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            or
          </span>
          <div className="w-24 h-28 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 shadow-xs p-3 flex flex-col justify-between rotate-4">
            <span className="text-[10px] text-[#7A6B9E]">That</span>
            <p
              className="text-sm text-[#2E2925] leading-snug"
              style={{ fontFamily: 'var(--font-serif-story)' }}
            >
              Cosy movie marathon
            </p>
            <span className="text-xs text-[#8C8278]">♡</span>
          </div>
        </div>
      )}

      {template.previewKind === 'who-is-more-likely' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-4 text-center rotate-1">
          <span
            className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 rounded-[2px] rotate-1"
            style={{ backgroundColor: surface.tape }}
            aria-hidden="true"
          />
          <p className="text-[10px] text-[#5F7C5D]">Superlative deck</p>
          <p
            className="mt-2 text-sm text-[#2E2925] leading-snug"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            Who is more likely to adopt three stray cats?
          </p>
          <div className="mt-3 flex items-center justify-center gap-4 text-xs text-[#645B53]">
            <span>Definitely you</span>
            <span aria-hidden="true">·</span>
            <span>Me</span>
          </div>
        </div>
      )}

      {template.previewKind === 'friendship-challenges' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-3.5 -rotate-1 space-y-2">
          <p
            className="text-lg leading-none text-[#567596]"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            mini dares
          </p>
          <div className="space-y-1.5 text-xs text-[#5C534B]">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-[4px] bg-[#D6E4F0] text-[#3A322C] text-[9px] flex items-center justify-center">
                ✓
              </span>
              <span>Send a 20-sec voice note</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-[4px] border border-[#3A322C]/25" />
              <span>Recreate an old photo</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-[4px] border border-[#3A322C]/25" />
              <span>Pick each other&apos;s snack</span>
            </div>
          </div>
        </div>
      )}

      {template.previewKind === 'how-well-know-me' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-3.5 rotate-1">
          <p className="text-[10px] text-[#5F7C5D]">Question 2 of 8</p>
          <p
            className="mt-1 text-sm text-[#2E2925]"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            My go-to comfort order?
          </p>
          <div className="mt-2.5 space-y-1.5">
            <div className="rounded-lg bg-[#EBF2EA] px-2.5 py-1 text-[11px] text-[#2E2925] flex items-center justify-between">
              <span>Iced oat latte</span>
              <span>✓</span>
            </div>
            <div className="rounded-lg bg-[#FBF8F1] border border-[#3A322C]/10 px-2.5 py-1 text-[11px] text-[#7B7167]">
              <span>Extra spicy noodles</span>
            </div>
          </div>
        </div>
      )}

      {template.previewKind === 'best-friend-trivia' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-3.5 -rotate-2">
          <div className="flex items-center justify-between text-[10px] text-[#8C8278]">
            <span>Trivia round</span>
            <span className="tabular-nums text-[#A96E4B]">5 / 5</span>
          </div>
          <p
            className="mt-2 text-sm text-[#2E2925] leading-snug"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            Where did we laugh so hard we forgot to order?
          </p>
          <p
            className="mt-2 text-base text-[#A96E4B]"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            certified best friend!
          </p>
        </div>
      )}

      {template.previewKind === 'open-when' && (
        <div className="relative w-48 h-32 flex items-center justify-center">
          <div className="absolute -translate-y-4 -rotate-3 w-40 h-20 rounded-xl bg-[#F3E5D8] border border-[#3A322C]/15 px-3 py-2">
            <span
              className="text-sm text-[#7B7167]"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              Open when you can&apos;t sleep
            </span>
          </div>
          <div className="relative z-10 translate-y-3 rotate-2 w-42 h-22 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/16 polaroid-shadow px-3.5 py-3 flex flex-col justify-between">
            <span
              className="text-lg leading-none text-[#B56E6E]"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              Open when you miss me
            </span>
            <div className="flex items-center justify-between text-[10px] text-[#8C8278]">
              <span>Sealed letter</span>
              <span className="w-5 h-5 rounded-full bg-[#D18B8B] text-[#FFFDF8] flex items-center justify-center text-[10px]">
                ♡
              </span>
            </div>
          </div>
        </div>
      )}

      {template.previewKind === 'letter-for-you' && (
        <div className="relative w-44 rounded-xl bg-[#FFFDF8] border border-[#3A322C]/15 polaroid-shadow p-4 -rotate-1">
          <span
            className="washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-4 rounded-[2px]"
            style={{ backgroundColor: surface.tape }}
            aria-hidden="true"
          />
          <p
            className="text-lg text-[#A96E4B]"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            Dear you,
          </p>
          <div className="mt-2 space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-[#2E2925]/15" />
            <div className="h-1.5 w-11/12 rounded-full bg-[#2E2925]/12" />
            <div className="h-1.5 w-3/4 rounded-full bg-[#2E2925]/10" />
          </div>
          <p
            className="mt-3 text-right text-base text-[#645B53]"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            always, me ♡
          </p>
        </div>
      )}

      {template.previewKind === 'our-memories' && (
        <div className="relative flex items-center justify-center">
          <div className="w-24 h-28 bg-[#FFFDF8] p-1.5 pb-5 rounded-[3px] border border-[#3A322C]/14 shadow-xs -rotate-6 -mr-4">
            <div className="w-full h-full rounded-[2px] bg-[#D6E4F0] flex items-center justify-center text-[#567596] text-xs">
              sunsets
            </div>
          </div>
          <div className="relative z-10 w-26 h-30 bg-[#FFFDF8] p-2 pb-6 rounded-[3px] border border-[#3A322C]/16 polaroid-shadow rotate-4">
            <span
              className="washi-tape absolute -top-2 left-1/2 -translate-x-1/2 w-10 h-3 rounded-[1px]"
              style={{ backgroundColor: surface.tape }}
              aria-hidden="true"
            />
            <div className="w-full h-full rounded-[2px] bg-[#EFE3D2] flex items-center justify-center text-[#7B7167] text-xs">
              6 frames
            </div>
            <p
              className="mt-1 text-sm text-[#3A322C] text-center"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              good days
            </p>
          </div>
        </div>
      )}

      {template.previewKind === 'reasons-special' && (
        <div className="relative flex flex-col items-center justify-center">
          <svg viewBox="0 0 110 100" fill="none" className="w-28 h-26" aria-hidden="true">
            <rect
              x="25"
              y="26"
              width="60"
              height="62"
              rx="14"
              fill="#FFFDF8"
              fillOpacity="0.9"
              stroke="#3A322C"
              strokeWidth="1.6"
            />
            <rect
              x="33"
              y="14"
              width="44"
              height="12"
              rx="4"
              fill="#EED6D2"
              stroke="#3A322C"
              strokeWidth="1.6"
            />
            <rect x="34" y="58" width="24" height="12" rx="3" transform="rotate(-12 34 58)" fill="#F3D6D6" stroke="#3A322C" strokeWidth="1.1" />
            <rect x="52" y="46" width="24" height="12" rx="3" transform="rotate(11 52 46)" fill="#E4DCF2" stroke="#3A322C" strokeWidth="1.1" />
            <rect x="44" y="66" width="26" height="12" rx="3" transform="rotate(5 44 66)" fill="#F5E5CC" stroke="#3A322C" strokeWidth="1.1" />
          </svg>
          <span
            className="text-sm text-[#B56E6E] -mt-1"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            little folded reasons
          </span>
        </div>
      )}

      {template.previewKind === 'mystery-gift-box' && (
        <div className="relative flex flex-col items-center justify-center">
          <svg viewBox="0 0 120 100" fill="none" className="w-28 h-24" aria-hidden="true">
            <rect
              x="26"
              y="38"
              width="68"
              height="48"
              rx="8"
              fill="#FFFDF8"
              stroke="#3A322C"
              strokeWidth="1.6"
            />
            <rect
              x="20"
              y="25"
              width="80"
              height="16"
              rx="5"
              fill="#E1D9F0"
              stroke="#3A322C"
              strokeWidth="1.6"
            />
            <path d="M60 25V86" stroke="#9C8EC2" strokeWidth="6" />
            <path
              d="M60 25C52 12 38 12 40 20C42 25 54 25 60 25Z"
              fill="#F3D6D6"
              stroke="#3A322C"
              strokeWidth="1.5"
            />
            <path
              d="M60 25C68 12 82 12 80 20C78 25 66 25 60 25Z"
              fill="#F3D6D6"
              stroke="#3A322C"
              strokeWidth="1.5"
            />
            <circle cx="96" cy="20" r="2.5" fill="#D99B9B" />
            <circle cx="20" cy="56" r="2" fill="#A8BCA5" />
          </svg>
          <span
            className="text-sm text-[#7A6B9E] -mt-1"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            tap to unwrap
          </span>
        </div>
      )}
    </div>
  );
};
