import { TapeTone } from './palettes';

export interface OpenWhenEnvelope {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  signOff: string;
  tone: TapeTone;
}

export interface OpenWhenTemplate {
  id: 'open-when';
  title: string;
  eyebrow: string;
  subtitle: string;
  completionHeading: string;
  completionMessage: string;
  envelopes: OpenWhenEnvelope[];
}

export interface LetterForYouTemplate {
  id: 'a-letter-for-you';
  envelopeLabel: string;
  toLabel: string;
  salutation: string;
  dateLabel: string;
  paragraphs: string[];
  postscript: string;
  signOff: string;
  senderName: string;
  tone: TapeTone;
}

export const OPEN_WHEN_DEFAULT: OpenWhenTemplate = {
  id: 'open-when',
  title: 'Open When...',
  eyebrow: 'sealed notes',
  subtitle: 'A bundle of little envelopes meant to be unsealed at just the right moment.',
  completionHeading: 'Every envelope unsealed',
  completionMessage:
    'Come back and reread any of these whenever you need a familiar voice.',
  envelopes: [
    {
      id: 'ow-1',
      title: 'Open when you miss me',
      subtitle: 'for quiet evenings',
      body: 'Put on that song we always replay, make yourself a warm drink, and look through our favourite photos. Distance only changes how soon I can hug you — never how glad I am that you are in my life.',
      signOff: 'Right here, always',
      tone: 'rose',
    },
    {
      id: 'ow-2',
      title: 'Open when you need encouragement',
      subtitle: 'for heavy days',
      body: 'You have quietly made it through every hard week that felt impossible at the time. Take one small step, drop your shoulders, and remember I am endlessly proud of how kindly you keep showing up.',
      signOff: 'Cheering the loudest for you',
      tone: 'sage',
    },
    {
      id: 'ow-3',
      title: 'Open when you need a laugh',
      subtitle: 'for gloomy afternoons',
      body: 'Reminder of the time we tried to act completely normal in public and lasted roughly four seconds before losing it. Please send me the most unhinged meme you find today as tax for opening this note.',
      signOff: 'Your favourite bad influence',
      tone: 'butter',
    },
    {
      id: 'ow-4',
      title: 'Open when you had a big win',
      subtitle: 'for celebrating',
      body: 'YES. I knew you would pull it off. Do not rush straight to the next goal — pause for ten minutes, treat yourself to something genuinely good, and call me so we can celebrate properly.',
      signOff: 'So ridiculously proud',
      tone: 'peach',
    },
    {
      id: 'ow-5',
      title: 'Open when you cannot sleep',
      subtitle: 'for 2am thoughts',
      body: 'Nothing that feels huge at two in the morning deserves to be solved right now. Put the phone face down after this sentence, take three slow breaths, and let tomorrow meet you with fresh light.',
      signOff: 'Sweet dreams, friend',
      tone: 'lavender',
    },
    {
      id: 'ow-6',
      title: 'Open when it is just a regular day',
      subtitle: 'for no reason at all',
      body: 'There is no emergency and no milestone — I just wanted to remind you that ordinary days are genuinely better because you exist in them. Drink some water and eat something you love today.',
      signOff: 'Just thinking of you',
      tone: 'blue',
    },
  ],
};

export const LETTER_FOR_YOU_DEFAULT: LetterForYouTemplate = {
  id: 'a-letter-for-you',
  envelopeLabel: 'A letter for you',
  toLabel: 'For someone dear',
  salutation: 'Dear you,',
  dateLabel: 'Written on an ordinary afternoon',
  paragraphs: [
    'I have been meaning to sit down and put this into proper words instead of half-finished texts. You have a rare way of making every room lighter simply by being yourself, and I do not want a busy season to pass without telling you that.',
    'Thank you for the steady kindness, the late-night voice notes, and the honest laughter that turns even the messiest weeks into stories worth keeping. I notice all the small things you do for the people you care about.',
    'Whatever this next chapter brings, I hope it meets you with gentle mornings, exciting detours, and plenty of moments where you realise just how deeply you are appreciated.',
  ],
  postscript: 'P.S. Coffee is on me next time we catch up.',
  signOff: 'With so much warmth,',
  senderName: 'Me',
  tone: 'cream',
};
