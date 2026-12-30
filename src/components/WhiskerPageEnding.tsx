import React from 'react';

interface WhiskerPageEndingProps {
  className?: string;
}

/**
 * Universal Whisker page-ending signature shared consistently across every
 * page, catalogue, account view, and experience completion screen.
 */
export const WhiskerPageEnding: React.FC<WhiskerPageEndingProps> = ({
  className = '',
}) => {
  return (
    <footer
      aria-label="Whisker signature"
      className={`relative z-10 w-full select-none ${className}`.trim()}
    >
      <div className="w-full border-t border-[#2E2925]/10" aria-hidden="true" />

      <div className="pt-16 pb-14 sm:pt-20 sm:pb-16 text-left">
        <p
          className="text-[clamp(2.2rem,6.5vw,2.95rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#8E8479]/38"
          style={{ fontFamily: 'var(--font-brand)' }}
        >
          <span className="inline-flex items-center gap-[0.24em] whitespace-nowrap">
            <span>made with</span>
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-[0.84em] h-[0.84em] text-[#C98686]/82 translate-y-[0.04em] shrink-0"
              role="img"
              aria-label="love"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </span>
          <span className="block">by whisker.</span>
        </p>
      </div>
    </footer>
  );
};
