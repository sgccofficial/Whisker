import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowDown, Check, MailOpen, Mail } from 'lucide-react';
import { ExperienceConfig, TapeTone, TextAlignment } from '../data/experienceContent';
import { PAGE_LIMITS } from '../services/pageService';
import { MochiCharacter, PipCharacter } from './Characters';
import {
  EditableButton,
  EditableText,
  TapeTonePicker,
  getToneMeta,
} from './InlineEditable';
import { useInlineEditor } from './InlineEditorContext';

const SEAL_SYMBOLS = ['♡', '✦', '✿', '★'];

interface EnvelopeSceneProps {
  config: ExperienceConfig;
  isScrapbookRevealed: boolean;
  onPatchConfig?: (patch: Partial<ExperienceConfig>) => void;
  onRevealScrapbook: () => void;
}

export const EnvelopeScene: React.FC<EnvelopeSceneProps> = ({
  config,
  isScrapbookRevealed,
  onPatchConfig,
  onRevealScrapbook,
}) => {
  const { isEditMode, selectedId, selectElement, clearSelection } = useInlineEditor();
  const [opened, setOpened] = useState(isScrapbookRevealed);

  useEffect(() => {
    if (isScrapbookRevealed) {
      setOpened(true);
    }
  }, [isScrapbookRevealed]);

  const sealTone: TapeTone = config.envelopeSealTone ?? 'rose';
  const sealSymbol = config.envelopeSealSymbol ?? '♡';
  const envelopeCtaLabel = config.envelopeCtaLabel ?? 'Keep going';
  const toneMeta = getToneMeta(sealTone);

  const isSealSelected = isEditMode && selectedId === 'envelope-seal';
  const isLetterTapeSelected = isEditMode && selectedId === 'letter-washi-tape';

  const setAlignment = (key: string, align: TextAlignment) => {
    onPatchConfig?.({
      textAlignOverrides: {
        ...(config.textAlignOverrides ?? {}),
        [key]: align,
      },
    });
  };

  const renderLetterParagraphs = (raw: string) => {
    const paragraphs = raw
      .split('\n\n')
      .map((p) => p.trim())
      .filter(Boolean);

    return (
      <div className="space-y-4">
        {paragraphs.map((text, idx) => (
          <motion.p
            key={idx}
            initial={isEditMode ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: isEditMode ? 0 : 0.2 + idx * 0.25 }}
            className={
              idx === 0
                ? 'text-2xl sm:text-[1.7rem] leading-snug text-[#2E2925] font-normal'
                : 'text-base sm:text-lg leading-relaxed text-[#584F47]'
            }
            style={
              idx === 0 ? { fontFamily: 'var(--font-serif-story)' } : undefined
            }
          >
            {text}
          </motion.p>
        ))}
      </div>
    );
  };

  return (
    <section className="relative z-10 min-h-[92dvh] w-full flex flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.div
              key="closed-envelope"
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.96 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center"
            >
              {/* Tactile handmade envelope */}
              <div className="relative pt-10">
                {/* Pip perched curiously on top-right corner of the envelope */}
                <div className="absolute -top-1 right-6 z-20 pointer-events-none">
                  <PipCharacter mode="perched" size={56} />
                </div>

                {/* In Preview mode the entire envelope opens on click; in Edit mode its seal & label are directly editable */}
                <motion.div
                  role={isEditMode ? undefined : 'button'}
                  tabIndex={isEditMode ? undefined : 0}
                  onClick={() => {
                    if (!isEditMode) setOpened(true);
                  }}
                  onKeyDown={(e) => {
                    if (!isEditMode && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      setOpened(true);
                    }
                  }}
                  whileHover={isEditMode ? undefined : { y: -4, rotate: -0.6 }}
                  whileTap={isEditMode ? undefined : { scale: 0.98 }}
                  aria-label={isEditMode ? undefined : 'Tap to open the envelope'}
                  className={`group relative w-[300px] sm:w-[370px] h-[206px] sm:h-[240px] rounded-2xl bg-[#F6EDE0] border border-[#3A322C]/15 shadow-[0_18px_40px_-16px_rgba(62,50,38,0.18)] flex flex-col items-center justify-center text-center transition-shadow ${
                    isEditMode
                      ? ''
                      : 'cursor-pointer hover:shadow-[0_22px_48px_-14px_rgba(62,50,38,0.22)]'
                  }`}
                >
                  {/* Envelope flap lines */}
                  <svg
                    viewBox="0 0 370 240"
                    fill="none"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none rounded-2xl overflow-hidden"
                    aria-hidden="true"
                  >
                    {/* Bottom fold triangles */}
                    <path
                      d="M0 240L185 118L370 240"
                      fill="#EFE3D2"
                      fillOpacity="0.65"
                      stroke="#3A322C"
                      strokeOpacity="0.11"
                      strokeWidth="1.2"
                    />
                    {/* Top flap */}
                    <path
                      d="M0 0L185 126L370 0"
                      fill="#FBF5EB"
                      stroke="#3A322C"
                      strokeOpacity="0.14"
                      strokeWidth="1.3"
                    />
                  </svg>

                  {/* Decorative wax seal — customizable in Edit mode */}
                  <div data-inline-editable="true" className="relative z-20 mt-2 mb-3">
                    {isEditMode ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          selectElement(isSealSelected ? null : 'envelope-seal');
                        }}
                        aria-label="Customize wax seal"
                        className={`w-12 h-12 rounded-full border-2 shadow-sm flex items-center justify-center text-[#FFFDF8] text-lg transition-transform hover:scale-105 ${
                          isSealSelected
                            ? 'ring-2 ring-[#B56E6E] ring-offset-2 ring-offset-[#F6EDE0]'
                            : 'outline-1 outline-dashed outline-[#B56E6E]/45 outline-offset-3'
                        }`}
                        style={{
                          backgroundColor: toneMeta.sealHex,
                          borderColor: `${toneMeta.sealBorder}99`,
                        }}
                      >
                        {sealSymbol}
                      </button>
                    ) : (
                      <div
                        className="w-12 h-12 rounded-full border-2 shadow-sm flex items-center justify-center text-[#FFFDF8] text-lg transition-transform duration-200 group-hover:scale-105"
                        style={{
                          backgroundColor: toneMeta.sealHex,
                          borderColor: `${toneMeta.sealBorder}99`,
                        }}
                      >
                        {sealSymbol}
                      </div>
                    )}

                    {/* Contextual popover for wax seal decorative customization */}
                    <AnimatePresence>
                      {isSealSelected && (
                        <motion.div
                          data-inline-toolbar="true"
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.96 }}
                          transition={{ duration: 0.16 }}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-50 w-60 rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-xl p-3.5 space-y-3 text-left"
                        >
                          <TapeTonePicker
                            label="Seal color"
                            value={sealTone}
                            onChange={(tone) => onPatchConfig?.({ envelopeSealTone: tone })}
                          />

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[#7B7167]">Stamp</span>
                            <div className="flex items-center gap-1.5">
                              {SEAL_SYMBOLS.map((sym) => {
                                const active = sealSymbol === sym;
                                return (
                                  <button
                                    key={sym}
                                    type="button"
                                    onClick={() => onPatchConfig?.({ envelopeSealSymbol: sym })}
                                    aria-label={`Set seal stamp to ${sym}`}
                                    aria-pressed={active}
                                    className={`w-7 h-7 rounded-full text-sm flex items-center justify-center border transition-colors ${
                                      active
                                        ? 'bg-[#2E2925] text-[#FFFDF8] border-[#2E2925]'
                                        : 'bg-[#FBF8F1] text-[#2E2925] border-[#2E2925]/15 hover:bg-[#EFE9DD]'
                                    }`}
                                  >
                                    {sym}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex justify-end pt-0.5">
                            <button
                              type="button"
                              onClick={clearSelection}
                              className="inline-flex items-center gap-1 min-h-[32px] px-3 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34] transition-colors"
                            >
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>Done</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Handwritten envelope label — directly editable inline */}
                  <div className="relative z-10 px-6 max-w-[260px] w-full">
                    <EditableText
                      id="envelope-label"
                      as="span"
                      label="Envelope label"
                      value={config.envelopeLabel}
                      maxLength={PAGE_LIMITS.envelopeLabel}
                      onChange={(next) => onPatchConfig?.({ envelopeLabel: next })}
                      className="block text-center text-[#3A322C] text-3xl sm:text-4xl"
                      style={{ fontFamily: 'var(--font-handwritten)' }}
                    />
                  </div>
                </motion.div>
              </div>

              {isEditMode ? (
                <div className="mt-7 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearSelection();
                      setOpened(true);
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap"
                  >
                    <MailOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Open envelope to edit letter &amp; scrapbook</span>
                  </button>
                  <p className="text-xs text-[#8C8278]">
                    Tap the wax seal or handwritten label above to customize the outside.
                  </p>
                </div>
              ) : (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.45, duration: 0.5 }}
                  className="mt-7 text-sm text-[#7B7167]"
                >
                  Tap the envelope to open it
                </motion.p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="unfolded-letter"
              initial={{ opacity: 0, y: 26, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-xl"
            >
              {/* Unfolded cream letter card with subtle paper crease */}
              <div className="relative paper-card rounded-2xl px-7 py-10 sm:px-12 sm:py-12">
                {/* Decorative pastel tape at top center — customizable in Edit mode */}
                <div data-inline-editable="true" className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
                  {isEditMode ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectElement(isLetterTapeSelected ? null : 'letter-washi-tape');
                      }}
                      aria-label="Customize letter washi tape color"
                      className={`washi-tape block w-24 h-6 rounded-sm -rotate-1 transition-transform hover:scale-105 ${
                        isLetterTapeSelected ? 'ring-2 ring-[#B56E6E] ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: toneMeta.tapeRgba }}
                    />
                  ) : (
                    <div
                      className="washi-tape w-24 h-6 rounded-sm -rotate-1"
                      style={{ backgroundColor: toneMeta.tapeRgba }}
                      aria-hidden="true"
                    />
                  )}

                  <AnimatePresence>
                    {isLetterTapeSelected && (
                      <motion.div
                        data-inline-toolbar="true"
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.96 }}
                        transition={{ duration: 0.16 }}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-50 w-56 rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-xl p-3 space-y-2.5"
                      >
                        <TapeTonePicker
                          label="Tape color"
                          value={sealTone}
                          onChange={(tone) => onPatchConfig?.({ envelopeSealTone: tone })}
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={clearSelection}
                            className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium"
                          >
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>Done</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* In Edit mode: quiet corner toggle to fold back and customize envelope exterior */}
                {isEditMode && (
                  <button
                    type="button"
                    onClick={() => {
                      clearSelection();
                      setOpened(false);
                    }}
                    className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-[#F4EFE4] text-xs font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#EAE2D3] transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit envelope</span>
                  </button>
                )}

                {/* Handwritten small greeting */}
                <div className="mb-5 max-w-xs">
                  <EditableText
                    id="letter-greeting"
                    as="p"
                    label="Letter greeting"
                    value={config.envelopeLabel}
                    maxLength={PAGE_LIMITS.envelopeLabel}
                    onChange={(next) => onPatchConfig?.({ envelopeLabel: next })}
                    className="text-2xl text-[#A86A6A]"
                    style={{ fontFamily: 'var(--font-handwritten)' }}
                  />
                </div>

                {/* Opening letter prose */}
                <EditableText
                  id="opening-letter"
                  multiline
                  label="Opening letter"
                  value={config.openingLetter}
                  maxLength={PAGE_LIMITS.openingLetter}
                  alignment={config.textAlignOverrides?.['opening-letter'] ?? 'left'}
                  onAlignmentChange={(align) => setAlignment('opening-letter', align)}
                  onChange={(next) => onPatchConfig?.({ openingLetter: next })}
                  renderDisplay={renderLetterParagraphs}
                  className="text-lg leading-relaxed text-[#2E2925]"
                  style={{ fontFamily: 'var(--font-serif-story)' }}
                />

                {/* Mochi sitting quietly beside the letter */}
                <div className="mt-8 flex items-end justify-between gap-4 pt-4 border-t border-[#2E2925]/8">
                  <div className="flex items-center gap-3">
                    <MochiCharacter mood="reading" size={76} />
                    <span
                      className="text-lg text-[#8C8278] hidden sm:inline"
                      style={{ fontFamily: 'var(--font-handwritten)' }}
                    >
                      take your time reading...
                    </span>
                  </div>

                  {!isScrapbookRevealed && (
                    <EditableButton
                      id="envelope-cta"
                      label={envelopeCtaLabel}
                      fieldLabel="Button label"
                      onLabelChange={(next) => onPatchConfig?.({ envelopeCtaLabel: next })}
                      onAction={onRevealScrapbook}
                      className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[#2E2925] text-[#FBF8F1] text-sm sm:text-base font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
                    >
                      <ArrowDown className="w-4 h-4" aria-hidden="true" />
                    </EditableButton>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
