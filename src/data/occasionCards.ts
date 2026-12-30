import { TapeTone } from './palettes';

export type OccasionCardId =
  | 'birthday-card'
  | 'appreciation-card'
  | 'anniversary-card'
  | 'just-because-card'
  | 'long-distance-friendship-card'
  | 'personalised-friendship-card';

export interface CardItem {
  id: string;
  label: string;
  detail: string;
}

export interface OccasionCardData {
  id: OccasionCardId;
  eyebrow: string;
  headline: string;
  subline: string;
  noteBody: string;
  signOff: string;
  senderName: string;
  tone: TapeTone;
  accentTone: TapeTone;
  // Distinct per-card fields
  highlightValue: string; // birthday age/year, anniversary ISO date, distance/hours, or nickname
  highlightLabel: string; // secondary label (e.g. city A · city B)
  extraLine: string; // pocket note / wish reveal / timezone note / dedication
  items: CardItem[]; // wishes / gratitude stamps / milestones / check-in moods / meet-up checklist / inside jokes
}

export const OCCASION_CARD_DEFAULTS: Record<OccasionCardId, OccasionCardData> = {
  'birthday-card': {
    id: 'birthday-card',
    eyebrow: 'happy birthday',
    headline: 'Make a wish for this new year',
    subline: 'Tap the flame to blow out the candle and unwrap the wishes saved for you.',
    noteBody:
      'Another year of laughing way too loud, figuring things out gently, and making ordinary days warmer just by being around. I hope this year brings you slow mornings, brave new chapters, and people who match your kindness.',
    signOff: 'Here is to you,',
    senderName: 'Me',
    tone: 'peach',
    accentTone: 'butter',
    highlightValue: 'A bright new chapter',
    highlightLabel: 'Make a wish first',
    extraLine: 'May this be the year everything good feels effortless and close.',
    items: [
      { id: 'bd-1', label: 'Soft mornings', detail: 'Zero rushed alarms and genuinely great coffee.' },
      { id: 'bd-2', label: 'Big laughs', detail: 'The kind that leave your cheeks hurting afterwards.' },
      { id: 'bd-3', label: 'One dream trip', detail: 'Somewhere warm with a ridiculous bakery list.' },
    ],
  },
  'appreciation-card': {
    id: 'appreciation-card',
    eyebrow: 'thank you',
    headline: 'For all the quiet things you do',
    subline: 'Tap each stamp to unfold a specific thing I am genuinely grateful for.',
    noteBody:
      'Most people only say thank you for the huge gestures, but it is the small steady things that mean the most. Thank you for checking in, remembering details, and being the safest place to land after a long week.',
    signOff: 'Grateful for you,',
    senderName: 'Me',
    tone: 'sage',
    accentTone: 'mint',
    highlightValue: 'Noticeably loved',
    highlightLabel: 'Three small thank-yous',
    extraLine: 'Never forget how much difference your warmth makes.',
    items: [
      { id: 'ap-1', label: 'Listening well', detail: 'You never rush to fix things — you just sit with me.' },
      { id: 'ap-2', label: 'Showing up', detail: 'Even when life gets loud and busy, you make space.' },
      { id: 'ap-3', label: 'Honest warmth', detail: 'Your encouragement always feels real, never scripted.' },
    ],
  },
  'anniversary-card': {
    id: 'anniversary-card',
    eyebrow: 'still my favourite',
    headline: 'Every chapter so far',
    subline: 'From the first day to right now — a little keepsake timeline of us.',
    noteBody:
      'Time moves strangely fast when you spend it with someone you genuinely adore. Looking back at everything we have built, laughed through, and learned together still feels like the luckiest surprise.',
    signOff: 'Always glad it is you,',
    senderName: 'Me',
    tone: 'lavender',
    accentTone: 'lilac',
    highlightValue: '2024-05-14',
    highlightLabel: 'Since our favourite beginning',
    extraLine: 'Every year keeps beating the last one.',
    items: [
      { id: 'an-1', label: 'Chapter 01', detail: 'The day everything quietly clicked into place.' },
      { id: 'an-2', label: 'Chapter 02', detail: 'Our first unforgettable weekend detour together.' },
      { id: 'an-3', label: 'Right now', detail: 'Still choosing coffee, honesty, and laughter side by side.' },
    ],
  },
  'just-because-card': {
    id: 'just-because-card',
    eyebrow: 'no occasion needed',
    headline: 'Just checking in on you today',
    subline: 'Pick how your day feels right now, then open the tucked pocket note.',
    noteBody:
      'There is no birthday and no milestone — I just walked past something that reminded me of you and wanted to leave a soft little reminder in your corner of the internet.',
    signOff: 'Thinking of you,',
    senderName: 'Me',
    tone: 'blush',
    accentTone: 'rose',
    highlightValue: 'Pocket note',
    highlightLabel: 'No special date required',
    extraLine: 'Drink some water, unclench your jaw, and remember you are doing great.',
    items: [
      { id: 'jb-1', label: 'Feeling cosy', detail: 'Stay wrapped up in that peace for a little longer today.' },
      { id: 'jb-2', label: 'A bit tired', detail: 'Be extra gentle with yourself tonight — you earned rest.' },
      { id: 'jb-3', label: 'Need a laugh', detail: 'Consider this your official excuse to text me right now.' },
    ],
  },
  'long-distance-friendship-card': {
    id: 'long-distance-friendship-card',
    eyebrow: 'miles apart',
    headline: 'Same sky, different time zones',
    subline: 'Check off our next reunion plans and flip the postcard note anytime you miss us.',
    noteBody:
      'Being far away has never once made our friendship feel smaller. Whether it is voice notes across time zones or counting down the days until the next hug, you are always close in spirit.',
    signOff: 'Until the next airport hug,',
    senderName: 'Me',
    tone: 'blue',
    accentTone: 'sky',
    highlightValue: 'Your City',
    highlightLabel: 'My City',
    extraLine: 'Still under the exact same moon, sending love across the miles.',
    items: [
      { id: 'ld-1', label: 'Pick our reunion coffee spot', detail: '' },
      { id: 'ld-2', label: 'Take one blurry reunion selfie', detail: '' },
      { id: 'ld-3', label: 'Stay up talking past midnight', detail: '' },
      { id: 'ld-4', label: 'Send a random postcard snapshot', detail: '' },
    ],
  },
  'personalised-friendship-card': {
    id: 'personalised-friendship-card',
    eyebrow: 'made just for you',
    headline: 'Official Best Friend Edition',
    subline: 'Tap the inside-joke tags below to reveal what makes this friendship unmistakably ours.',
    noteBody:
      'Some friendships come with manuals, but ours runs entirely on shared glances, terrible puns, and knowing exactly when the other person needs iced coffee. I would not trade our chaos for anything.',
    signOff: 'Your partner in crime,',
    senderName: 'Me',
    tone: 'coral',
    accentTone: 'apricot',
    highlightValue: 'Nickname here',
    highlightLabel: '100% irreplaceable',
    extraLine: 'Certified holder of all my unhinged voice notes.',
    items: [
      { id: 'pf-1', label: 'Reply speed', detail: 'Either 0.4 seconds or 3 business days — no middle ground.' },
      { id: 'pf-2', label: 'Catchphrase', detail: 'Swap this with the phrase you two repeat endlessly.' },
      { id: 'pf-3', label: 'Shared hobby', detail: 'Turning quick errands into two-hour therapy walks.' },
    ],
  },
};

export function isOccasionCardId(id: string): id is OccasionCardId {
  return id in OCCASION_CARD_DEFAULTS;
}
