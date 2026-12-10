export interface DeckCardItem {
  id: string;
  /** Short category or cue shown on the front of the card before flipping */
  frontLabel: string;
  /** Playful tease or prompt invitation shown on the unflipped face */
  frontTeaser: string;
  /** The main prompt revealed when the card is flipped */
  question: string;
  /** Optional gentle follow-up nudge shown beneath the main question */
  followUp?: string;
  /** Soft pastel card accent */
  tone: 'rose' | 'lavender' | 'sage' | 'peach' | 'blue';
}

export interface DeckTemplateContent {
  id: string;
  title: string;
  subtitle: string;
  occasionLabel: string;
  introLine: string;
  completionHeading: string;
  completionMessage: string;
  cards: DeckCardItem[];
}

export const BEST_FRIEND_QUESTIONS_DECK: DeckTemplateContent = {
  id: 'best-friend-questions',
  title: 'Best Friend Questions',
  subtitle: 'Ten small questions for honest answers, unexpected laughs, and late-night tangents.',
  occasionLabel: 'Friendship · Conversation Deck',
  introLine: 'Tap each card to flip it over, take your time answering, and pass it back and forth.',
  completionHeading: 'That’s every card in the deck.',
  completionMessage:
    'The best part of these questions is never the cards—it’s how easily a five-minute chat turns into an hour.',
  cards: [
    {
      id: 'bfq-1',
      frontLabel: 'First impressions',
      frontTeaser: 'Before we actually knew each other...',
      question:
        'What was your completely honest first impression of me—and when did it start to change?',
      followUp: 'No polite edits allowed.',
      tone: 'rose',
    },
    {
      id: 'bfq-2',
      frontLabel: 'Core memory',
      frontTeaser: 'An ordinary day that quietly stuck',
      question:
        'Which completely random, unremarkable moment together do you still think about more than you expected?',
      followUp: 'Bonus points if I forgot it even happened.',
      tone: 'lavender',
    },
    {
      id: 'bfq-3',
      frontLabel: 'Little habits',
      frontTeaser: 'The tiny things you notice',
      question:
        'What is one small habit or phrase of mine that you can instantly predict before I even do it?',
      followUp: 'Do your best impression if you dare.',
      tone: 'sage',
    },
    {
      id: 'bfq-4',
      frontLabel: 'Emergency call',
      frontTeaser: 'Two in the morning scenario',
      question:
        'If I called you at 2 a.m. saying “don’t ask questions, just come outside,” what would you immediately assume happened?',
      followUp: 'And what are you bringing with you?',
      tone: 'peach',
    },
    {
      id: 'bfq-5',
      frontLabel: 'Quiet appreciation',
      frontTeaser: 'Something rarely said out loud',
      question:
        'When was a time I helped you or cheered you up without even realizing how much you needed it?',
      followUp: 'Take a second on this one.',
      tone: 'blue',
    },
    {
      id: 'bfq-6',
      frontLabel: 'Unfiltered honesty',
      frontTeaser: 'Safe space confession',
      question:
        'What’s something mildly chaotic you’ve always wanted to convince me to do with you?',
      followUp: 'On a scale of 1 to 10, how likely am I to actually say yes?',
      tone: 'rose',
    },
    {
      id: 'bfq-7',
      frontLabel: 'Soundtrack',
      frontTeaser: 'If our friendship had a scene',
      question:
        'If someone made a short indie film about our friendship, what would the opening scene look like?',
      followUp: 'And what snack is definitely on the table?',
      tone: 'lavender',
    },
    {
      id: 'bfq-8',
      frontLabel: 'Looking ahead',
      frontTeaser: 'A few years from now',
      question:
        'What is one thing you hope never changes about us, no matter how busy life gets?',
      followUp: 'We’re holding each other to this.',
      tone: 'sage',
    },
    {
      id: 'bfq-9',
      frontLabel: 'Plot twist',
      frontTeaser: 'One superpower to share',
      question:
        'If we could teleport anywhere together for just four hours tonight—zero budget, zero jet lag—where are we going?',
      followUp: 'First stop once we land?',
      tone: 'peach',
    },
    {
      id: 'bfq-10',
      frontLabel: 'One last card',
      frontTeaser: 'To keep for later',
      question:
        'What is one compliment about yourself you never believe when people say it, that I should remind you of more often?',
      followUp: 'Consider it officially noted.',
      tone: 'blue',
    },
  ],
};

export const DECK_REGISTRY: Record<string, DeckTemplateContent> = {
  [BEST_FRIEND_QUESTIONS_DECK.id]: BEST_FRIEND_QUESTIONS_DECK,
};

export function getDeckContentById(deckId: string): DeckTemplateContent | null {
  return DECK_REGISTRY[deckId] ?? null;
}
