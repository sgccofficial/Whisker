export type ExperienceFormatId =
  | 'cards'
  | 'decks'
  | 'quizzes'
  | 'letters'
  | 'scrapbooks'
  | 'surprises';

export type OccasionId =
  | 'friendship'
  | 'birthday'
  | 'love'
  | 'anniversary'
  | 'just-because'
  | 'long-distance';

export type TemplateAvailability = 'available' | 'coming-soon';

export interface FormatCategory {
  id: ExperienceFormatId;
  name: string;
  shortLabel: string;
  description: string;
  accentBg: string;
  accentTint: string;
}

export interface OccasionCategory {
  id: OccasionId;
  name: string;
  description: string;
  accentBg: string;
  accentInk: string;
}

export interface ExperienceTemplate {
  id: string;
  name: string;
  shortDescription: string;
  format: ExperienceFormatId;
  occasions: OccasionId[];
  primaryOccasionLabel: string;
  availability: TemplateAvailability;
  featured?: boolean;
  previewKind:
    | 'best-friend-card'
    | 'best-friend-questions'
    | 'this-or-that'
    | 'who-is-more-likely'
    | 'friendship-challenges'
    | 'how-well-know-me'
    | 'best-friend-trivia'
    | 'open-when'
    | 'letter-for-you'
    | 'our-memories'
    | 'reasons-special'
    | 'mystery-gift-box';
  accentTone: 'rose' | 'lavender' | 'sage' | 'peach' | 'blue';
  runtimeTarget?: {
    kind: 'best-friend-card';
  } | {
    kind: 'deck';
    deckId: string;
  };
}

export const FORMAT_CATEGORIES: FormatCategory[] = [
  {
    id: 'cards',
    name: 'Cards',
    shortLabel: 'Cards',
    description: 'Playful interactive cards with envelopes, surprises, and keepsake notes.',
    accentBg: '#F6E8E5',
    accentTint: '#D99B9B',
  },
  {
    id: 'decks',
    name: 'Decks',
    shortLabel: 'Decks',
    description: 'Flippable question and prompt decks made for late-night talks and laughs.',
    accentBg: '#ECE8F5',
    accentTint: '#9C8EC2',
  },
  {
    id: 'quizzes',
    name: 'Quizzes',
    shortLabel: 'Quizzes',
    description: 'Lighthearted trivia and inside-joke quizzes to test how well they know you.',
    accentBg: '#E6F0EC',
    accentTint: '#7CA088',
  },
  {
    id: 'letters',
    name: 'Letters',
    shortLabel: 'Letters',
    description: 'Folded stationery and timed notes meant to be opened at just the right moment.',
    accentBg: '#F7EDE3',
    accentTint: '#C8926E',
  },
  {
    id: 'scrapbooks',
    name: 'Scrapbooks',
    shortLabel: 'Scrapbooks',
    description: 'Taped Polaroids, handwritten captions, and quiet margins for shared memories.',
    accentBg: '#E7EEF6',
    accentTint: '#7C9CBE',
  },
  {
    id: 'surprises',
    name: 'Surprises',
    shortLabel: 'Surprises',
    description: 'Unwrap-to-reveal boxes, tiny hidden notes, and unexpected moments of warmth.',
    accentBg: '#F5ECE2',
    accentTint: '#C28A7A',
  },
];

export const OCCASION_CATEGORIES: OccasionCategory[] = [
  {
    id: 'friendship',
    name: 'Friendship',
    description: 'For inside jokes, ordinary afternoons, and people who feel like home.',
    accentBg: '#F6E9E6',
    accentInk: '#9E5B5B',
  },
  {
    id: 'birthday',
    name: 'Birthday',
    description: 'Warm wishes, little surprises, and memories from another year together.',
    accentBg: '#F7EFE2',
    accentInk: '#9A6E3E',
  },
  {
    id: 'love',
    name: 'Love',
    description: 'Soft letters, small confessions, and quiet reminders they are cherished.',
    accentBg: '#F4E5EB',
    accentInk: '#9C5B74',
  },
  {
    id: 'anniversary',
    name: 'Anniversary',
    description: 'Milestones, favourite photographs, and chapters worth rereading.',
    accentBg: '#ECE8F5',
    accentInk: '#6B5C8E',
  },
  {
    id: 'just-because',
    name: 'Just Because',
    description: 'No special date needed—just something thoughtful on a regular day.',
    accentBg: '#E9F0E8',
    accentInk: '#547253',
  },
  {
    id: 'long-distance',
    name: 'Long Distance',
    description: 'Bridging miles with open-when notes, decks, and little shared rituals.',
    accentBg: '#E7EFF6',
    accentInk: '#4F6E8C',
  },
];

export const EXPERIENCE_TEMPLATES: ExperienceTemplate[] = [
  // CARDS
  {
    id: 'best-friend-card',
    name: 'Best Friend Card',
    shortDescription:
      'A playful interactive card with Mochi, a wax-sealed envelope, Polaroid memories, and hidden notes.',
    format: 'cards',
    occasions: ['friendship', 'just-because', 'birthday', 'long-distance'],
    primaryOccasionLabel: 'Friendship · Just Because',
    availability: 'available',
    featured: true,
    previewKind: 'best-friend-card',
    accentTone: 'rose',
    runtimeTarget: {
      kind: 'best-friend-card',
    },
  },

  // DECKS
  {
    id: 'best-friend-questions',
    name: 'Best Friend Questions',
    shortDescription:
      'A flippable deck of thoughtful, funny, and unexpectedly heartfelt questions to ask your closest friend.',
    format: 'decks',
    occasions: ['friendship', 'just-because', 'long-distance'],
    primaryOccasionLabel: 'Friendship · Long Distance',
    availability: 'available',
    featured: true,
    previewKind: 'best-friend-questions',
    accentTone: 'lavender',
    runtimeTarget: {
      kind: 'deck',
      deckId: 'best-friend-questions',
    },
  },
  {
    id: 'this-or-that',
    name: 'This or That',
    shortDescription:
      'Quick-fire playful dilemmas and cosy debates to compare favourites card by card.',
    format: 'decks',
    occasions: ['friendship', 'love', 'just-because'],
    primaryOccasionLabel: 'Friendship · Love',
    availability: 'coming-soon',
    previewKind: 'this-or-that',
    accentTone: 'peach',
  },
  {
    id: 'who-is-more-likely-to',
    name: 'Who Is More Likely To?',
    shortDescription:
      'Honest, chaotic, and affectionate superlatives made for best friends and sibling energy.',
    format: 'decks',
    occasions: ['friendship', 'birthday', 'just-because'],
    primaryOccasionLabel: 'Friendship · Birthday',
    availability: 'coming-soon',
    previewKind: 'who-is-more-likely',
    accentTone: 'sage',
  },
  {
    id: 'friendship-challenges',
    name: 'Friendship Challenges',
    shortDescription:
      'Small creative dares, mini adventures, and shared rituals to complete together or apart.',
    format: 'decks',
    occasions: ['friendship', 'long-distance', 'just-because'],
    primaryOccasionLabel: 'Friendship · Long Distance',
    availability: 'coming-soon',
    previewKind: 'friendship-challenges',
    accentTone: 'blue',
  },

  // QUIZZES
  {
    id: 'how-well-do-you-know-me',
    name: 'How Well Do You Know Me?',
    shortDescription:
      'A custom quiz of tiny habits, favourite orders, and memorable moments with playful commentary.',
    format: 'quizzes',
    occasions: ['friendship', 'love', 'anniversary'],
    primaryOccasionLabel: 'Friendship · Love',
    availability: 'coming-soon',
    previewKind: 'how-well-know-me',
    accentTone: 'sage',
  },
  {
    id: 'best-friend-trivia',
    name: 'Best Friend Trivia',
    shortDescription:
      'Turn your shared history and inside jokes into a lighthearted mini trivia round.',
    format: 'quizzes',
    occasions: ['friendship', 'birthday'],
    primaryOccasionLabel: 'Friendship · Birthday',
    availability: 'coming-soon',
    previewKind: 'best-friend-trivia',
    accentTone: 'peach',
  },

  // LETTERS
  {
    id: 'open-when',
    name: 'Open When...',
    shortDescription:
      'A bundle of sealed notes for rainy days, big wins, sleepless nights, and moments they miss you.',
    format: 'letters',
    occasions: ['long-distance', 'love', 'friendship', 'birthday'],
    primaryOccasionLabel: 'Long Distance · Love',
    availability: 'coming-soon',
    previewKind: 'open-when',
    accentTone: 'rose',
  },
  {
    id: 'a-letter-for-you',
    name: 'A Letter for You',
    shortDescription:
      'Unfolded cream stationery with handwritten sign-offs and space for what you really want to say.',
    format: 'letters',
    occasions: ['love', 'anniversary', 'just-because', 'friendship'],
    primaryOccasionLabel: 'Love · Anniversary',
    availability: 'coming-soon',
    previewKind: 'letter-for-you',
    accentTone: 'peach',
  },

  // SCRAPBOOKS
  {
    id: 'our-memories',
    name: 'Our Memories',
    shortDescription:
      'A curated scrapbook of taped Polaroids, dated captions, and quiet margin notes from favourite days.',
    format: 'scrapbooks',
    occasions: ['anniversary', 'friendship', 'love', 'birthday'],
    primaryOccasionLabel: 'Anniversary · Friendship',
    availability: 'coming-soon',
    previewKind: 'our-memories',
    accentTone: 'blue',
  },

  // SURPRISES
  {
    id: 'reasons-why-youre-special',
    name: "Reasons Why You're Special",
    shortDescription:
      'A jar of small unfolded paper slips, each holding one specific thing you adore about them.',
    format: 'surprises',
    occasions: ['birthday', 'love', 'anniversary', 'just-because'],
    primaryOccasionLabel: 'Birthday · Love',
    availability: 'coming-soon',
    previewKind: 'reasons-special',
    accentTone: 'rose',
  },
  {
    id: 'mystery-gift-box',
    name: 'Mystery Gift Box',
    shortDescription:
      'Tap to untie the ribbon and lift the lid on layered keepsakes, mini notes, and a surprise reveal.',
    format: 'surprises',
    occasions: ['birthday', 'just-because', 'anniversary', 'long-distance'],
    primaryOccasionLabel: 'Birthday · Just Because',
    availability: 'coming-soon',
    previewKind: 'mystery-gift-box',
    accentTone: 'lavender',
  },
];

export function getFormatById(id: ExperienceFormatId): FormatCategory {
  return FORMAT_CATEGORIES.find((f) => f.id === id) ?? FORMAT_CATEGORIES[0];
}

export function getOccasionById(id: OccasionId): OccasionCategory {
  return OCCASION_CATEGORIES.find((o) => o.id === id) ?? OCCASION_CATEGORIES[0];
}

export function getTemplatesByFormat(format: ExperienceFormatId): ExperienceTemplate[] {
  return EXPERIENCE_TEMPLATES.filter((t) => t.format === format);
}

export function getTemplatesByOccasion(occasion: OccasionId): ExperienceTemplate[] {
  return EXPERIENCE_TEMPLATES.filter((t) => t.occasions.includes(occasion));
}

export function getFeaturedTemplates(): ExperienceTemplate[] {
  return EXPERIENCE_TEMPLATES.filter((t) => t.featured);
}
