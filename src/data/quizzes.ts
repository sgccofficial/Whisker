import { TapeTone } from './palettes';

export interface QuizQuestion {
  id: string;
  category: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  note?: string;
  tone: TapeTone;
}

export interface QuizTemplate {
  id: 'how-well-do-you-know-me' | 'best-friend-trivia';
  title: string;
  eyebrow: string;
  subtitle: string;
  recipientNote: string;
  completionHeading: string;
  completionMessage: string;
  defaultTone: TapeTone;
  questions: QuizQuestion[];
}

export const HOW_WELL_DO_YOU_KNOW_ME_QUIZ: QuizTemplate = {
  id: 'how-well-do-you-know-me',
  title: 'How Well Do You Know Me?',
  eyebrow: 'little quiz',
  subtitle: 'Tiny habits, comfort orders, and the small details only a close friend notices.',
  recipientNote: 'No peeking — go with your first instinct.',
  completionHeading: 'Quiz complete!',
  completionMessage:
    'Thanks for paying attention to all the little things. Ready to see how we lined up?',
  defaultTone: 'sage',
  questions: [
    {
      id: 'hw-1',
      category: 'MORNINGS',
      prompt: 'My go-to drink when I need a quiet reset?',
      options: ['Iced oat latte', 'Warm peppermint tea', 'Fresh orange juice', 'Hot chocolate'],
      correctIndex: 0,
      note: 'Even when it is freezing outside, honestly.',
      tone: 'sage',
    },
    {
      id: 'hw-2',
      category: 'COMFORT',
      prompt: 'What is most likely playing in the background on a Sunday?',
      options: [
        'A movie I have seen ten times',
        'A true-crime podcast',
        'Old acoustic playlists',
        'Total peaceful silence',
      ],
      correctIndex: 0,
      note: 'Zero emotional risk when I already know the ending.',
      tone: 'lavender',
    },
    {
      id: 'hw-3',
      category: 'TEXTING',
      prompt: 'If I take five hours to reply, what probably happened?',
      options: [
        'I replied in my head and forgot',
        'My phone died in another room',
        'I fell into a deep nap',
        'All three somehow',
      ],
      correctIndex: 3,
      note: 'You already know this one is painfully accurate.',
      tone: 'peach',
    },
    {
      id: 'hw-4',
      category: 'FOOD',
      prompt: 'The one late-night snack I almost never turn down?',
      options: ['Extra crispy fries', 'Spicy instant noodles', 'Warm buttery toast', 'Gelato'],
      correctIndex: 1,
      note: 'Especially if we are talking past midnight.',
      tone: 'butter',
    },
    {
      id: 'hw-5',
      category: 'TRAVEL',
      prompt: 'Pick my ideal slow weekend getaway.',
      options: [
        'A cabin with big windows',
        'A walkable coastal town',
        'A bustling city full of bookshops',
        'Staying home with zero plans',
      ],
      correctIndex: 1,
      note: 'Sea air + bakery stop = instant happiness.',
      tone: 'blue',
    },
    {
      id: 'hw-6',
      category: 'SMALL JOYS',
      prompt: 'Which tiny gesture instantly makes my week better?',
      options: [
        'A random voice note update',
        'Sending a photo that reminded you of me',
        'Turning up with coffee unannounced',
        'A playlist made just for me',
      ],
      correctIndex: 1,
      note: 'It means you were thinking of me in the middle of an ordinary day.',
      tone: 'rose',
    },
  ],
};

export const BEST_FRIEND_TRIVIA_QUIZ: QuizTemplate = {
  id: 'best-friend-trivia',
  title: 'Best Friend Trivia',
  eyebrow: 'trivia round',
  subtitle: 'Shared history, inside jokes, and moments that still make us laugh out loud.',
  recipientNote: 'Edit these with your own memories before sharing.',
  completionHeading: 'Trivia complete!',
  completionMessage:
    'Here is to every ridiculous memory we still have ahead of us.',
  defaultTone: 'peach',
  questions: [
    {
      id: 'bft-1',
      category: 'ORIGIN STORY',
      prompt: 'Where did we first actually spend proper time talking?',
      options: [
        'Waiting around after class or work',
        'At a friend’s chaotic gathering',
        'Over coffee that lasted way too long',
        'By sheer accident in a group chat',
      ],
      correctIndex: 2,
      note: 'Swap these options for your real origin story!',
      tone: 'peach',
    },
    {
      id: 'bft-2',
      category: 'INSIDE JOKE',
      prompt: 'Who usually suggests the idea we end up laughing about for months?',
      options: ['Definitely me', 'Definitely you', 'We share one braincell', 'No one admits it'],
      correctIndex: 2,
      note: 'Mutually assured chaos.',
      tone: 'apricot',
    },
    {
      id: 'bft-3',
      category: 'HABITS',
      prompt: 'When we say “we should grab food soon”, what actually happens?',
      options: [
        'We go that exact evening',
        'Three weeks of debating cuisines',
        'We end up at our usual spot anyway',
        'Someone forgets their wallet',
      ],
      correctIndex: 2,
      note: 'Always back to the comfort menu.',
      tone: 'mint',
    },
    {
      id: 'bft-4',
      category: 'SOUNDTRACK',
      prompt: 'If our friendship had an unofficial theme song vibe, what would it be?',
      options: [
        'Windows-down road trip pop',
        'Warm nostalgic indie',
        'Dramatic 2000s throwbacks',
        'Lo-fi rainy café beats',
      ],
      correctIndex: 0,
      note: 'Volume slightly too loud on purpose.',
      tone: 'lilac',
    },
    {
      id: 'bft-5',
      category: 'CONFIDENCE',
      prompt: 'Who is more likely to turn a five-minute errand into a two-hour detour?',
      options: ['Me, without hesitation', 'You, every single time', 'Both of us together', 'Neither'],
      correctIndex: 2,
      note: 'Bonus points if we leave with iced drinks.',
      tone: 'coral',
    },
    {
      id: 'bft-6',
      category: 'THE FUTURE',
      prompt: 'What is still at the top of our friendship bucket list?',
      options: [
        'A proper weekend trip away',
        'Hosting a cosy dinner night',
        'Recreating an old favourite photo',
        'All of the above',
      ],
      correctIndex: 3,
      note: 'Consider this a signed promise.',
      tone: 'sky',
    },
  ],
};

export const QUIZ_REGISTRY: Record<string, QuizTemplate> = {
  [HOW_WELL_DO_YOU_KNOW_ME_QUIZ.id]: HOW_WELL_DO_YOU_KNOW_ME_QUIZ,
  [BEST_FRIEND_TRIVIA_QUIZ.id]: BEST_FRIEND_TRIVIA_QUIZ,
};

export function getQuizTemplateById(id: string): QuizTemplate | undefined {
  return QUIZ_REGISTRY[id];
}
