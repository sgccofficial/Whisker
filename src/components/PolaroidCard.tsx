import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  RotateCcw,
  Maximize2,
  Check,
} from 'lucide-react';
import {
  DEFAULT_EXPERIENCE,
  ScrapbookPhoto,
  TapeTone,
} from '../data/experienceContent';
import { PAGE_LIMITS } from '../services/pageService';
import { compressImageDataUrl } from '../utils/imageCompress';
import { EditableText, TapeTonePicker, getToneMeta } from './InlineEditable';
import { useInlineEditor } from './InlineEditorContext';

const ASPECT_OPTIONS: Array<{ value: ScrapbookPhoto['aspect']; label: string }> = [
  { value: '4/3', label: '4:3' },
  { value: '1/1', label: '1:1' },
  { value: '3/4', label: '3:4' },
];

interface PolaroidCardProps {
  photo: ScrapbookPhoto;
  onSelect: (photo: ScrapbookPhoto) => void;
  onUpdatePhoto?: (id: string, patch: Partial<ScrapbookPhoto>) => void;
  className?: string;
  tapePosition?: 'center' | 'corners' | 'none';
  size?: 'default' | 'featured';
}

export const PolaroidCard: React.FC<PolaroidCardProps> = ({
  photo,
  onSelect,
  onUpdatePhoto,
  className = '',
  tapePosition = 'center',
  size = 'default',
}) => {
  const { isEditMode, selectedId, selectElement, clearSelection } = useInlineEditor();
  const [imgError, setImgError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const photoControlId = `polaroid-photo-${photo.id}`;
  const isPhotoSelected = isEditMode && selectedId === photoControlId;

  useEffect(() => {
    setImgError(false);
  }, [photo.src]);

  const aspectClass =
    photo.aspect === '3/4'
      ? 'aspect-[3/4]'
      : photo.aspect === '1/1'
        ? 'aspect-square'
        : 'aspect-[4/3]';

  const hasSrc = Boolean(photo.src && photo.src.trim().length > 0);
  const hasCaption = Boolean(photo.caption && photo.caption.trim().length > 0);
  const hasDateNote = Boolean(photo.dateNote && photo.dateNote.trim().length > 0);
  const hasFooterText = hasCaption || hasDateNote;

  const tapeColor = getToneMeta(photo.tape).tapeRgba;
  const defaultPhoto = DEFAULT_EXPERIENCE.photos.find((p) => p.id === photo.id);
  const canRestoreOriginal = Boolean(defaultPhoto && photo.src !== defaultPhoto.src);

  const handleFileChange = (file?: File) => {
    if (!file || !onUpdatePhoto) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const compressed = await compressImageDataUrl(reader.result, 960, 0.8);
        onUpdatePhoto(photo.id, { src: compressed });
      }
    };
    reader.readAsDataURL(file);
  };

  // Preview Mode: exact original recipient Polaroid button
  if (!isEditMode) {
    return (
      <motion.button
        type="button"
        onClick={() => onSelect(photo)}
        initial={{ opacity: 0, y: 20, rotate: photo.tilt }}
        whileInView={{ opacity: 1, y: 0, rotate: photo.tilt }}
        viewport={{ once: true, amount: 0.2 }}
        whileHover={{
          y: -7,
          rotate: 0,
          scale: 1.02,
          transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
        }}
        whileTap={{ scale: 0.985 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        aria-label={
          hasCaption
            ? `View photograph: ${photo.caption}`
            : `View photograph: ${photo.alt}`
        }
        className={`group relative block text-left bg-[#FFFDF8] p-3 sm:p-3.5 ${
          hasFooterText ? 'pb-5 sm:pb-6' : 'pb-4 sm:pb-5'
        } rounded-[4px] border border-[#3A322C]/10 polaroid-shadow focus-visible:outline-2 ${className}`}
      >
        {tapePosition === 'center' && (
          <span
            className="washi-tape pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-5 rounded-[2px] -rotate-2"
            style={{ backgroundColor: tapeColor }}
            aria-hidden="true"
          />
        )}
        {tapePosition === 'corners' && (
          <>
            <span
              className="washi-tape pointer-events-none absolute -top-2.5 -left-3 w-12 h-4 rounded-[2px] -rotate-[32deg]"
              style={{ backgroundColor: tapeColor }}
              aria-hidden="true"
            />
            <span
              className="washi-tape pointer-events-none absolute -bottom-2 -right-3 w-12 h-4 rounded-[2px] -rotate-[28deg]"
              style={{ backgroundColor: tapeColor }}
              aria-hidden="true"
            />
          </>
        )}

        <div className={`relative w-full ${aspectClass} overflow-hidden rounded-[2px] bg-[#EFE9DD]`}>
          {hasSrc && !imgError ? (
            <img
              src={photo.src}
              alt={photo.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#F4EDE2] to-[#E8DDD0] text-[#7A6F65]">
              <ImageIcon className="w-7 h-7 mb-2 opacity-60" aria-hidden="true" />
              <span className="text-xs leading-snug">{photo.caption || 'Memory snapshot'}</span>
            </div>
          )}
        </div>

        {hasFooterText && (
          <div className="mt-3 px-1">
            {hasCaption && (
              <p
                className={`${
                  size === 'featured' ? 'text-2xl sm:text-[1.65rem]' : 'text-xl sm:text-2xl'
                } text-[#3D352E] leading-tight`}
                style={{ fontFamily: 'var(--font-handwritten)' }}
              >
                {photo.caption}
              </p>
            )}
            {hasDateNote && (
              <p className={`${hasCaption ? 'mt-1' : ''} text-xs text-[#8C8278] tracking-normal`}>
                {photo.dateNote}
              </p>
            )}
          </div>
        )}
      </motion.button>
    );
  }

  // Edit Mode: identical Polaroid appearance with direct in-place image, tape, caption & date controls
  return (
    <motion.div
      data-inline-editable="true"
      initial={false}
      animate={{ rotate: isPhotoSelected ? 0 : photo.tilt }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={`group relative block text-left bg-[#FFFDF8] p-3 sm:p-3.5 pb-5 sm:pb-6 rounded-[4px] border polaroid-shadow transition-[box-shadow,border-color] ${
        isPhotoSelected
          ? 'border-[#B56E6E] ring-2 ring-[#B56E6E]/60 z-30'
          : 'border-[#3A322C]/10 hover:border-[#B56E6E]/55'
      } ${className}`}
    >
      {/* Hidden file input for instant photo replacement */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleFileChange(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Washi tape accents — tapping tape selects Polaroid controls to change tape color */}
      {tapePosition === 'center' && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            selectElement(isPhotoSelected ? null : photoControlId);
          }}
          aria-label="Customize washi tape and photograph"
          className="washi-tape absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-5 rounded-[2px] -rotate-2 cursor-pointer hover:scale-105 transition-transform"
          style={{ backgroundColor: tapeColor }}
        />
      )}
      {tapePosition === 'corners' && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              selectElement(isPhotoSelected ? null : photoControlId);
            }}
            aria-label="Customize washi tape and photograph"
            className="washi-tape absolute -top-2.5 -left-3 w-12 h-4 rounded-[2px] -rotate-[32deg] cursor-pointer hover:scale-105 transition-transform"
            style={{ backgroundColor: tapeColor }}
          />
          <span
            className="washi-tape pointer-events-none absolute -bottom-2 -right-3 w-12 h-4 rounded-[2px] -rotate-[28deg]"
            style={{ backgroundColor: tapeColor }}
            aria-hidden="true"
          />
        </>
      )}

      {/* Contextual Floating Popover for Selected Photograph */}
      <AnimatePresence>
        {isPhotoSelected && (
          <motion.div
            data-inline-toolbar="true"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 z-50 w-[min(92vw,310px)] rounded-2xl bg-[#FFFDF8] border border-[#2E2925]/15 shadow-2xl p-3.5 space-y-3 text-left"
          >
            {/* Image Actions: Replace / Remove / Restore */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{hasSrc ? 'Replace photo' : 'Add photo'}</span>
              </button>

              {hasSrc && (
                <button
                  type="button"
                  onClick={() => onUpdatePhoto?.(photo.id, { src: '' })}
                  aria-label="Remove photograph"
                  title="Remove photo"
                  className="inline-flex items-center justify-center gap-1 min-h-[38px] px-3 rounded-full bg-[#F7EAE8] text-[#9E4B4B] text-xs font-medium hover:bg-[#F0DCD9] transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}

              {canRestoreOriginal && (
                <button
                  type="button"
                  onClick={() =>
                    defaultPhoto && onUpdatePhoto?.(photo.id, { src: defaultPhoto.src })
                  }
                  aria-label="Restore original photograph"
                  title="Restore original"
                  className="inline-flex items-center justify-center min-w-[38px] min-h-[38px] rounded-full bg-[#F4EFE4] text-[#5C534B] hover:text-[#2E2925] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Frame shape (preserves clean Polaroid proportions) */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#7B7167]">Frame</span>
              <div className="flex items-center gap-1">
                {ASPECT_OPTIONS.map((opt) => {
                  const active = photo.aspect === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onUpdatePhoto?.(photo.id, { aspect: opt.value })}
                      aria-pressed={active}
                      className={`min-h-[30px] px-2.5 rounded-full text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-[#2E2925] text-[#FFFDF8]'
                          : 'bg-[#F4EFE4] text-[#5C534B] hover:text-[#2E2925]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Decorative washi tape color */}
            <TapeTonePicker
              label="Tape color"
              value={photo.tape}
              onChange={(tape: TapeTone) => onUpdatePhoto?.(photo.id, { tape })}
            />

            {/* Lightbox memory note */}
            <label className="block pt-1 border-t border-[#2E2925]/8">
              <span className="text-[11px] font-medium text-[#7B7167]">
                Expanded memory note
              </span>
              <textarea
                rows={2}
                maxLength={PAGE_LIMITS.photoMemoryNote}
                value={photo.memoryNote ?? ''}
                placeholder="Note revealed when tapped in full view..."
                onChange={(e) =>
                  onUpdatePhoto?.(photo.id, { memoryNote: e.target.value })
                }
                className="mt-1 w-full rounded-lg bg-[#FBF8F1] border border-[#2E2925]/14 px-2.5 py-1.5 text-xs text-[#2E2925] leading-relaxed"
              />
            </label>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  clearSelection();
                  onSelect(photo);
                }}
                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-full text-xs font-medium text-[#5C534B] hover:text-[#2E2925] hover:bg-[#EFE9DD] transition-colors whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View full</span>
              </button>

              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-full bg-[#2E2925] text-[#FFFDF8] text-xs font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap"
              >
                <Check className="w-3 h-3" aria-hidden="true" />
                <span>Done</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tappable Photo Frame */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          selectElement(isPhotoSelected ? null : photoControlId);
        }}
        aria-label={`Edit photograph: ${photo.caption || photo.alt}`}
        className={`relative block w-full ${aspectClass} overflow-hidden rounded-[2px] bg-[#EFE9DD] focus-visible:outline-2`}
      >
        {hasSrc && !imgError ? (
          <>
            <img
              src={photo.src}
              alt={photo.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
            <span
              className={`absolute inset-0 flex items-center justify-center bg-[#2E2925]/25 text-[#FFFDF8] text-xs font-medium transition-opacity ${
                isPhotoSelected ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              <span className="px-3 py-1.5 rounded-full bg-[#2E2925]/85">
                Tap to edit photo
              </span>
            </span>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#F4EDE2] to-[#E8DDD0] text-[#7A6F65]">
            <Upload className="w-6 h-6 mb-1.5 opacity-70" aria-hidden="true" />
            <span className="text-xs font-medium">Tap to add photo</span>
          </div>
        )}
      </button>

      {/* Directly Editable Handwritten Caption & Date Note on the Polaroid Chin */}
      <div className="mt-3 px-1 space-y-1">
        <EditableText
          id={`polaroid-caption-${photo.id}`}
          as="p"
          label="Photo caption"
          placeholder="Add handwritten caption..."
          maxLength={PAGE_LIMITS.photoCaption}
          value={photo.caption ?? ''}
          onChange={(next) => onUpdatePhoto?.(photo.id, { caption: next })}
          className={`${
            size === 'featured' ? 'text-2xl sm:text-[1.65rem]' : 'text-xl sm:text-2xl'
          } text-[#3D352E] leading-tight`}
          style={{ fontFamily: 'var(--font-handwritten)' }}
        />

        <EditableText
          id={`polaroid-date-${photo.id}`}
          as="p"
          label="Subtitle / date note"
          placeholder="Add small date or subtitle..."
          maxLength={PAGE_LIMITS.photoDateNote}
          value={photo.dateNote ?? ''}
          onChange={(next) => onUpdatePhoto?.(photo.id, { dateNote: next })}
          className="text-xs text-[#8C8278] tracking-normal"
        />
      </div>
    </motion.div>
  );
};
