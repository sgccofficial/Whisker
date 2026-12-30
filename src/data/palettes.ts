export type TapeTone =
  | 'rose'
  | 'blush'
  | 'lavender'
  | 'lilac'
  | 'sage'
  | 'mint'
  | 'blue'
  | 'sky'
  | 'peach'
  | 'apricot'
  | 'butter'
  | 'cream'
  | 'terracotta'
  | 'mauve'
  | 'coral';

export interface WhiskerPalette {
  tone: TapeTone;
  label: string;
  depth: 'light' | 'deep';
  /** Swatch hex used in compact pickers */
  swatch: string;
  /** Front / primary card background */
  cardBg: string;
  /** Back / secondary surface background */
  cardBackBg: string;
  /** Translucent washi tape colour */
  tapeRgba: string;
  /** Coordinated accent for icons, kickers, progress indicator */
  accent: string;
  /** Primary readable text colour on cardBg & cardBackBg */
  text: string;
  /** Muted secondary metadata text colour */
  mutedText: string;
  /** Subtle border colour around card & inner surfaces */
  border: string;
  /** Soft fill for subtle inset comparison/answer blocks */
  insetBg: string;
  /** Wax seal primary hex (cards & envelopes) */
  sealHex: string;
  /** Wax seal darker rim hex */
  sealBorder: string;
}

/**
 * Curated, contrast-checked Whisker colour system spanning light pastels and
 * slightly deeper warm tones. The original five IDs (`rose`, `sage`, `lavender`,
 * `peach`, `blue`) are preserved as defaults for full backwards compatibility.
 */
export const WHISKER_PALETTES: WhiskerPalette[] = [
  // LIGHT & AIRY COMBINATIONS
  {
    tone: 'rose',
    label: 'Dusty Rose',
    depth: 'light',
    swatch: '#D99B9B',
    cardBg: '#FBF2F0',
    cardBackBg: '#FFFDF8',
    tapeRgba: 'rgba(217, 155, 155, 0.52)',
    accent: '#9E5B5B',
    text: '#2E2925',
    mutedText: '#6F635D',
    border: 'rgba(158, 91, 91, 0.16)',
    insetBg: '#F6E8E5',
    sealHex: '#D18B8B',
    sealBorder: '#B56E6E',
  },
  {
    tone: 'blush',
    label: 'Blush Pink',
    depth: 'light',
    swatch: '#EBC2CA',
    cardBg: '#FCF3F5',
    cardBackBg: '#FFFCFD',
    tapeRgba: 'rgba(232, 180, 192, 0.54)',
    accent: '#9E5869',
    text: '#32262A',
    mutedText: '#725D64',
    border: 'rgba(158, 88, 105, 0.16)',
    insetBg: '#F7E7EB',
    sealHex: '#DDA1AF',
    sealBorder: '#B87283',
  },
  {
    tone: 'lavender',
    label: 'Soft Lavender',
    depth: 'light',
    swatch: '#C9BFDC',
    cardBg: '#F6F3FA',
    cardBackBg: '#FDFCFE',
    tapeRgba: 'rgba(201, 191, 220, 0.56)',
    accent: '#6B5C8E',
    text: '#2B2633',
    mutedText: '#665E73',
    border: 'rgba(107, 92, 142, 0.16)',
    insetBg: '#ECE7F4',
    sealHex: '#A698C2',
    sealBorder: '#8475A5',
  },
  {
    tone: 'sage',
    label: 'Sage Green',
    depth: 'light',
    swatch: '#A8BCA5',
    cardBg: '#F3F8F2',
    cardBackBg: '#FCFDFB',
    tapeRgba: 'rgba(168, 188, 165, 0.54)',
    accent: '#4F6C4D',
    text: '#252E25',
    mutedText: '#5B6959',
    border: 'rgba(79, 108, 77, 0.16)',
    insetBg: '#E6EFE5',
    sealHex: '#8FA98B',
    sealBorder: '#6F8B6B',
  },
  {
    tone: 'mint',
    label: 'Soft Mint',
    depth: 'light',
    swatch: '#AED2C4',
    cardBg: '#F1F8F5',
    cardBackBg: '#FBFEFC',
    tapeRgba: 'rgba(162, 206, 189, 0.52)',
    accent: '#3E6E5F',
    text: '#222F2B',
    mutedText: '#526B63',
    border: 'rgba(62, 110, 95, 0.16)',
    insetBg: '#E2F1EB',
    sealHex: '#83B4A2',
    sealBorder: '#5D8E7C',
  },
  {
    tone: 'blue',
    label: 'Powder Blue',
    depth: 'light',
    swatch: '#B8CCE0',
    cardBg: '#F2F6FA',
    cardBackBg: '#FBFDFF',
    tapeRgba: 'rgba(184, 204, 224, 0.56)',
    accent: '#4D6B8B',
    text: '#232B33',
    mutedText: '#586777',
    border: 'rgba(77, 107, 139, 0.16)',
    insetBg: '#E5EEF6',
    sealHex: '#8AA7C4',
    sealBorder: '#6988A8',
  },
  {
    tone: 'sky',
    label: 'Sky Blue',
    depth: 'light',
    swatch: '#9EC2DB',
    cardBg: '#F0F6FA',
    cardBackBg: '#FAFDFF',
    tapeRgba: 'rgba(154, 194, 220, 0.52)',
    accent: '#3E6B8C',
    text: '#202B34',
    mutedText: '#526778',
    border: 'rgba(62, 107, 140, 0.16)',
    insetBg: '#E1EEF6',
    sealHex: '#77A4C4',
    sealBorder: '#5583A3',
  },
  {
    tone: 'peach',
    label: 'Soft Peach',
    depth: 'light',
    swatch: '#EAC5AF',
    cardBg: '#FBF5EE',
    cardBackBg: '#FFFCF8',
    tapeRgba: 'rgba(234, 197, 175, 0.56)',
    accent: '#9A6342',
    text: '#302721',
    mutedText: '#726055',
    border: 'rgba(154, 99, 66, 0.16)',
    insetBg: '#F5E9DC',
    sealHex: '#D59D7D',
    sealBorder: '#B47C5D',
  },
  {
    tone: 'apricot',
    label: 'Warm Apricot',
    depth: 'light',
    swatch: '#EEBE96',
    cardBg: '#FCF4EC',
    cardBackBg: '#FFFCFA',
    tapeRgba: 'rgba(238, 190, 150, 0.54)',
    accent: '#9C5E2E',
    text: '#33261D',
    mutedText: '#755F4E',
    border: 'rgba(156, 94, 46, 0.16)',
    insetBg: '#F6E7D8',
    sealHex: '#D99B69',
    sealBorder: '#B57847',
  },
  {
    tone: 'butter',
    label: 'Butter Yellow',
    depth: 'light',
    swatch: '#ECDA9A',
    cardBg: '#FCF8E8',
    cardBackBg: '#FFFEFA',
    tapeRgba: 'rgba(234, 214, 145, 0.58)',
    accent: '#826A27',
    text: '#312C1E',
    mutedText: '#6F654C',
    border: 'rgba(130, 106, 39, 0.17)',
    insetBg: '#F5EDD0',
    sealHex: '#D4BA6A',
    sealBorder: '#AC9244',
  },
  {
    tone: 'cream',
    label: 'Warm Cream',
    depth: 'light',
    swatch: '#DDD0BC',
    cardBg: '#F8F3EA',
    cardBackBg: '#FFFDF8',
    tapeRgba: 'rgba(214, 199, 176, 0.58)',
    accent: '#71614E',
    text: '#2E2925',
    mutedText: '#6B6054',
    border: 'rgba(113, 97, 78, 0.16)',
    insetBg: '#EFE7DA',
    sealHex: '#C2B198',
    sealBorder: '#9B8970',
  },

  // SLIGHTLY DEEPER WARM COMBINATIONS
  {
    tone: 'lilac',
    label: 'Dusk Lilac',
    depth: 'deep',
    swatch: '#B49AC6',
    cardBg: '#EFE8F5',
    cardBackBg: '#FBF8FD',
    tapeRgba: 'rgba(168, 137, 190, 0.55)',
    accent: '#5E4275',
    text: '#261E2E',
    mutedText: '#5F516B',
    border: 'rgba(94, 66, 117, 0.2)',
    insetBg: '#E4D8ED',
    sealHex: '#9A7BAE',
    sealBorder: '#745688',
  },
  {
    tone: 'mauve',
    label: 'Muted Mauve',
    depth: 'deep',
    swatch: '#B992A1',
    cardBg: '#F0E6EA',
    cardBackBg: '#FCF7F9',
    tapeRgba: 'rgba(178, 136, 152, 0.56)',
    accent: '#6F4657',
    text: '#2C2025',
    mutedText: '#67525A',
    border: 'rgba(111, 70, 87, 0.2)',
    insetBg: '#E6D6DC',
    sealHex: '#A27788',
    sealBorder: '#7D5465',
  },
  {
    tone: 'coral',
    label: 'Soft Coral',
    depth: 'deep',
    swatch: '#DE9B8C',
    cardBg: '#F7E9E4',
    cardBackBg: '#FFF8F5',
    tapeRgba: 'rgba(218, 146, 129, 0.56)',
    accent: '#914939',
    text: '#31211D',
    mutedText: '#6F554E',
    border: 'rgba(145, 73, 57, 0.2)',
    insetBg: '#EFDBD3',
    sealHex: '#C97B6B',
    sealBorder: '#A15748',
  },
  {
    tone: 'terracotta',
    label: 'Terracotta',
    depth: 'deep',
    swatch: '#C98A71',
    cardBg: '#F2E5DC',
    cardBackBg: '#FCF6F1',
    tapeRgba: 'rgba(195, 130, 102, 0.56)',
    accent: '#7E462F',
    text: '#2E1F19',
    mutedText: '#6B5247',
    border: 'rgba(126, 70, 47, 0.22)',
    insetBg: '#E9D6CA',
    sealHex: '#B67258',
    sealBorder: '#8D5039',
  },
];

export const ALL_TAPE_TONES: TapeTone[] = WHISKER_PALETTES.map((p) => p.tone);
export const VALID_TAPE_TONE_SET = new Set<string>(ALL_TAPE_TONES);

export function getWhiskerPalette(tone: TapeTone = 'rose'): WhiskerPalette {
  return WHISKER_PALETTES.find((p) => p.tone === tone) ?? WHISKER_PALETTES[0];
}

export function isValidTapeTone(value: unknown): value is TapeTone {
  return typeof value === 'string' && VALID_TAPE_TONE_SET.has(value);
}
