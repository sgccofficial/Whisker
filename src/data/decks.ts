import { TapeTone } from './experienceContent';

export type DeckKind = 'questions' | 'this-or-that' | 'more-likely' | 'challenges';

export interface DeckCardItem {
  id: string;
  /** Short category or cue shown on the front of the card before flipping */
  frontLabel: string;
  /** Playful tease or prompt invitation shown on the unflipped face */
  frontTeaser: string;
  /** The main prompt revealed when the card is flipped (question, dilemma heading, scenario, or challenge) */
  question: string;
  /** Optional gentle follow-up nudge shown beneath the main prompt */
  followUp?: string;
  /** Soft pastel card accent */
  tone: TapeTone;
  /** Contrasting choices for 'this-or-that' decks */
  optionA?: string;
  optionB?: string;
  /** Activity category label for 'challenges' decks */
  challengeCategory?: string;
}

export interface DeckTemplateContent {
  id: string;
  kind: DeckKind;
  title: string;
  subtitle: string;
  occasionLabel: string;
  introLine: string;
  completionHeading: string;
  completionMessage: string;
  /** Default participant names for 'more-likely' decks */
  defaultParticipants?: [string, string];
  cards: DeckCardItem[];
}

export const DECK_TONES: TapeTone[] = ['rose', 'lavender', 'sage', 'peach', 'blue'];

export const BEST_FRIEND_QUESTIONS_DECK: DeckTemplateContent = {
  id: 'best-friend-questions',
  kind: 'questions',
  title: 'Best Friend Questions',
  subtitle:
    'Twenty-four thoughtful questions for honest answers, unexpected laughs, and late-night tangents.',
  occasionLabel: 'Friendship · Conversation Deck',
  introLine:
    'Tap each card to flip it over, take your time answering, and pass it back and forth.',
  completionHeading: 'That’s every card in the deck.',
  completionMessage:
    'The best part of these questions is never the cards—it’s how easily a five-minute chat turns into an hour.',
  cards: [
    // Original 10 questions preserved verbatim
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

    // Expanded collection across all eight conversation themes
    {
      id: 'bfq-11',
      frontLabel: 'First impressions',
      frontTeaser: 'The moment it clicked',
      question:
        'When did you first realize we had crossed from “friendly acquaintances” into actual close friends?',
      followUp: 'Was there a single conversation that sealed it?',
      tone: 'rose',
    },
    {
      id: 'bfq-12',
      frontLabel: 'Memories',
      frontTeaser: 'Rewind to a favourite day',
      question:
        'If you could relive one hangout of ours from start to finish without changing a single thing, which day would you pick?',
      followUp: 'What’s the exact moment you’d look forward to most?',
      tone: 'lavender',
    },
    {
      id: 'bfq-13',
      frontLabel: 'Memories',
      frontTeaser: 'Inside joke archive',
      question:
        'Which inside joke between us would make absolutely zero sense if we tried to explain it to a stranger?',
      followUp: 'Try explaining it in one sentence anyway.',
      tone: 'sage',
    },
    {
      id: 'bfq-14',
      frontLabel: 'Personal habits',
      frontTeaser: 'Tiny tell-tale signs',
      question:
        'How can you tell right away when I’m pretending I’m fine even though something is actually bothering me?',
      followUp: 'What always gives it away?',
      tone: 'peach',
    },
    {
      id: 'bfq-15',
      frontLabel: 'Funny moments',
      frontTeaser: 'Can’t-breathe laughter',
      question:
        'What is the hardest we have ever laughed together—the kind where neither of us could finish a sentence?',
      followUp: 'Does it still make you laugh thinking about it now?',
      tone: 'blue',
    },
    {
      id: 'bfq-16',
      frontLabel: 'Funny moments',
      frontTeaser: 'Mildly embarrassing highlight',
      question:
        'What is a slightly chaotic or awkward story involving the two of us that is way funnier in hindsight than it was at the time?',
      followUp: 'Whose fault was it, honestly?',
      tone: 'rose',
    },
    {
      id: 'bfq-17',
      frontLabel: 'Appreciation',
      frontTeaser: 'Something you do effortlessly',
      question:
        'What is a quiet strength of mine that you think I don’t give myself nearly enough credit for?',
      followUp: 'And let me tell you yours right after.',
      tone: 'lavender',
    },
    {
      id: 'bfq-18',
      frontLabel: 'Hypothetical',
      frontTeaser: 'Co-founders for a day',
      question:
        'If we accidentally opened a tiny neighbourhood café or bookshop together, what would we name it and who would handle what?',
      followUp: 'What’s our signature item on the menu?',
      tone: 'sage',
    },
    {
      id: 'bfq-19',
      frontLabel: 'Hypothetical',
      frontTeaser: 'Time-capsule message',
      question:
        'If we swapped lives for 24 hours, what part of my daily routine would confuse you the most?',
      followUp: 'And what part of yours would I immediately mess up?',
      tone: 'peach',
    },
    {
      id: 'bfq-20',
      frontLabel: 'Future plans',
      frontTeaser: 'Bucket list for two',
      question:
        'What is one trip, tiny tradition, or ridiculous afternoon plan we haven’t done yet that we genuinely need to put on the calendar?',
      followUp: 'Name the season we’re doing it.',
      tone: 'blue',
    },
    {
      id: 'bfq-21',
      frontLabel: 'Future plans',
      frontTeaser: 'Ten years from today',
      question:
        'When we’re catching up over coffee ten years from now, what story from this season of life will we definitely still be retelling?',
      followUp: 'I hope we’re still laughing just as loud.',
      tone: 'rose',
    },
    {
      id: 'bfq-22',
      frontLabel: 'Honest conversation',
      frontTeaser: 'Slowing down for a second',
      question:
        'What is something you’ve been carrying lately that you haven’t quite found the right moment to talk through yet?',
      followUp: 'You can keep it brief or unpack the whole thing.',
      tone: 'lavender',
    },
    {
      id: 'bfq-23',
      frontLabel: 'Honest conversation',
      frontTeaser: 'How to show up better',
      question:
        'When you’re overwhelmed or having a rough week, do you usually want advice, distraction, or just someone to listen quietly?',
      followUp: 'Tell me your exact reset recipe.',
      tone: 'sage',
    },
    {
      id: 'bfq-24',
      frontLabel: 'Honest conversation',
      frontTeaser: 'Growing alongside each other',
      question:
        'What is one way you’ve changed over the past couple of years that you’re quietly proud of?',
      followUp: 'I’m glad I got to witness it.',
      tone: 'peach',
    },
  ],
};

export const THIS_OR_THAT_DECK: DeckTemplateContent = {
  id: 'this-or-that',
  kind: 'this-or-that',
  title: 'This or That',
  subtitle: 'Sixteen cosy dilemmas and quick-fire choices to compare favourites card by card.',
  occasionLabel: 'Friendship · Choice Deck',
  introLine: 'Flip each card, choose your side, and add a quick note if you want to defend your pick.',
  completionHeading: 'Every choice is in.',
  completionMessage:
    'Now compare answers—half the fun is discovering the tiny hills we’re both willing to stand on.',
  cards: [
    {
      id: 'tot-1',
      frontLabel: 'Getaway',
      frontTeaser: 'Pack your bag for the weekend...',
      question: 'Which escape wins every time?',
      optionA: 'Beach vacation',
      optionB: 'Mountain getaway',
      followUp: 'Salt air or pine trees?',
      tone: 'peach',
    },
    {
      id: 'tot-2',
      frontLabel: 'Hours',
      frontTeaser: 'Two completely different energies',
      question: 'Which kind of hangout feels more like us?',
      optionA: 'Late-night conversations',
      optionB: 'Early-morning adventures',
      followUp: 'Bonus points if snacks are involved.',
      tone: 'lavender',
    },
    {
      id: 'tot-3',
      frontLabel: 'Big choice',
      frontTeaser: 'No loopholes allowed',
      question: 'If you could only pick one for life?',
      optionA: 'Unlimited money',
      optionB: 'Unlimited free time',
      followUp: 'Defend your answer in one sentence.',
      tone: 'rose',
    },
    {
      id: 'tot-4',
      frontLabel: 'Travel style',
      frontTeaser: 'Heading out of town',
      question: 'How should our next trip go?',
      optionA: 'Spontaneous road trip',
      optionB: 'Colour-coded itinerary',
      followUp: 'Be honest about who handles the playlist.',
      tone: 'sage',
    },
    {
      id: 'tot-5',
      frontLabel: 'Keeping in touch',
      frontTeaser: 'When something funny happens',
      question: 'How would you rather hear from me?',
      optionA: 'Handwritten letter',
      optionB: 'Seven-minute voice note',
      followUp: 'Either way, there will be tangents.',
      tone: 'blue',
    },
    {
      id: 'tot-6',
      frontLabel: 'Weekend weather',
      frontTeaser: 'No errands on the schedule',
      question: 'Pick the ideal Sunday afternoon:',
      optionA: 'Rainy day movie marathon',
      optionB: 'Sunny park picnic',
      followUp: 'What’s the first snack you pack?',
      tone: 'peach',
    },
    {
      id: 'tot-7',
      frontLabel: 'Watchlist',
      frontTeaser: 'Remote is in your hand',
      question: 'Tonight’s screen pick:',
      optionA: 'Rewatch a comfort favourite',
      optionB: 'Start a brand-new series',
      followUp: 'No falling asleep twenty minutes in.',
      tone: 'lavender',
    },
    {
      id: 'tot-8',
      frontLabel: 'Midnight craving',
      frontTeaser: 'Kitchen light on at 11:45 p.m.',
      question: 'What are we reaching for first?',
      optionA: 'Warm sweet dessert',
      optionB: 'Crunchy salty snacks',
      followUp: 'Or the secret third option: both.',
      tone: 'rose',
    },
    {
      id: 'tot-9',
      frontLabel: 'Catching up',
      frontTeaser: 'Two free hours together',
      question: 'Where are we talking?',
      optionA: 'Corner table at a quiet café',
      optionB: 'Long evening walk with nowhere to be',
      followUp: 'Both somehow turn into three hours.',
      tone: 'sage',
    },
    {
      id: 'tot-10',
      frontLabel: 'Seasons',
      frontTeaser: 'Favourite air outside',
      question: 'Which weather puts you in the best mood?',
      optionA: 'Crisp autumn sweaters',
      optionB: 'Long golden summer evenings',
      followUp: 'Think about the outfits too.',
      tone: 'blue',
    },
    {
      id: 'tot-11',
      frontLabel: 'Memories',
      frontTeaser: 'Keeping the day',
      question: 'How do you like saving moments?',
      optionA: 'Printed Polaroids in a box',
      optionB: 'Candid videos in the camera roll',
      followUp: 'Blurry ones count double.',
      tone: 'peach',
    },
    {
      id: 'tot-12',
      frontLabel: 'Surprise style',
      frontTeaser: 'Birthday planning',
      question: 'Which kind of celebration feels right?',
      optionA: 'Big surprise party',
      optionB: 'Cosy dinner with just a few people',
      followUp: 'Take mental notes for next year.',
      tone: 'lavender',
    },
    {
      id: 'tot-13',
      frontLabel: 'Morning ritual',
      frontTeaser: 'Starting the day slowly',
      question: 'Pick your comfort cup:',
      optionA: 'Iced coffee year-round',
      optionB: 'Steaming mug of tea or hot chocolate',
      followUp: 'Even in the middle of winter?',
      tone: 'rose',
    },
    {
      id: 'tot-14',
      frontLabel: 'Storytelling',
      frontTeaser: 'When you have news to share',
      question: 'How do you tell a story?',
      optionA: 'Start with the dramatic headline',
      optionB: 'Begin with three minutes of backstory',
      followUp: 'We both know which one you do.',
      tone: 'sage',
    },
    {
      id: 'tot-15',
      frontLabel: 'Home vibe',
      frontTeaser: 'Dream future place',
      question: 'Where would you rather wake up?',
      optionA: 'Sunlit city apartment',
      optionB: 'Quiet cottage with a garden',
      followUp: 'Is there a cat sleeping on the windowsill?',
      tone: 'blue',
    },
    {
      id: 'tot-16',
      frontLabel: 'Superpower',
      frontTeaser: 'One tiny everyday magic',
      question: 'Which perk would you keep?',
      optionA: 'Never need sleep',
      optionB: 'Teleport anywhere instantly',
      followUp: 'Imagine the zero-commute hangouts.',
      tone: 'peach',
    },
  ],
};

export const WHO_IS_MORE_LIKELY_DECK: DeckTemplateContent = {
  id: 'who-is-more-likely-to',
  kind: 'more-likely',
  title: 'Who Is More Likely To?',
  subtitle: 'Sixteen affectionate, slightly chaotic superlatives made for two people who know each other too well.',
  occasionLabel: 'Friendship · Superlative Deck',
  introLine: 'Flip each card, cast your honest vote, and see who ends up with the wildest reputation.',
  completionHeading: 'The verdict is officially in.',
  completionMessage:
    'No appeals allowed—though you’re welcome to demand a recount over snacks.',
  defaultParticipants: ['You', 'Me'],
  cards: [
    {
      id: 'wml-1',
      frontLabel: 'Zero poker face',
      frontTeaser: 'The room goes totally quiet...',
      question: 'Who is more likely to laugh at the completely wrong moment?',
      followUp: 'And make direct eye contact so the other loses it too.',
      tone: 'sage',
    },
    {
      id: 'wml-2',
      frontLabel: 'Navigation',
      frontTeaser: '“Turn left in 50 metres”',
      question: 'Who is more likely to get lost despite having live maps open?',
      followUp: 'Spinning in a circle on the sidewalk counts.',
      tone: 'peach',
    },
    {
      id: 'wml-3',
      frontLabel: 'Plot twist',
      frontTeaser: 'Accidentally viral overnight',
      question: 'Who is more likely to become famous completely unexpectedly?',
      followUp: 'And forget to tell anyone for two days.',
      tone: 'lavender',
    },
    {
      id: 'wml-4',
      frontLabel: 'Voice notes',
      frontTeaser: '“Quick update!”',
      question: 'Who is more likely to send an 8-minute voice note that could have been one text?',
      followUp: 'With at least two completely unrelated detours.',
      tone: 'rose',
    },
    {
      id: 'wml-5',
      frontLabel: 'Soft heart',
      frontTeaser: 'Passed a pet shop window',
      question: 'Who is more likely to come home with three stray cats and zero regrets?',
      followUp: 'They’d already have matching names picked out.',
      tone: 'blue',
    },
    {
      id: 'wml-6',
      frontLabel: 'Timing',
      frontTeaser: '“Leaving the house right now!”',
      question: 'Who is more likely to text “on my way” while still looking for their keys?',
      followUp: 'Shoes not even on yet.',
      tone: 'sage',
    },
    {
      id: 'wml-7',
      frontLabel: 'Menu strategy',
      frontTeaser: 'Five minutes at the table',
      question: 'Who is more likely to check the dessert menu before reading the mains?',
      followUp: 'Honestly, that’s just good planning.',
      tone: 'peach',
    },
    {
      id: 'wml-8',
      frontLabel: 'Memory bank',
      frontTeaser: 'Two years later...',
      question: 'Who is more likely to remember a tiny detail someone mentioned once in passing?',
      followUp: 'And surprise them with it months later.',
      tone: 'lavender',
    },
    {
      id: 'wml-9',
      frontLabel: 'Movie night',
      frontTeaser: 'One heart-warming scene',
      question: 'Who is more likely to tear up at an animated movie or a two-minute ad?',
      followUp: 'Followed immediately by “I’m fine, it’s just dusty.”',
      tone: 'rose',
    },
    {
      id: 'wml-10',
      frontLabel: 'Side quests',
      frontTeaser: 'Just popping out for milk',
      question: 'Who is more likely to turn a ten-minute errand into a three-hour detour?',
      followUp: 'Returning with everything except what was on the list.',
      tone: 'blue',
    },
    {
      id: 'wml-11',
      frontLabel: 'New hobby',
      frontTeaser: 'Midnight inspiration',
      question: 'Who is more likely to buy full supplies for a brand-new craft at 1 a.m.?',
      followUp: 'Pottery, calligraphy, or baking sourdough—pick one.',
      tone: 'sage',
    },
    {
      id: 'wml-12',
      frontLabel: 'Friend group',
      frontTeaser: 'Instant conversation starter',
      question: 'Who is more likely to accidentally befriend a stranger in a coffee line?',
      followUp: 'And learn their dog’s entire life story.',
      tone: 'peach',
    },
    {
      id: 'wml-13',
      frontLabel: 'Packing',
      frontTeaser: 'Two-day weekend trip',
      question: 'Who is more likely to pack six outfits “just in case the vibe shifts”?',
      followUp: 'Plus three books that never get opened.',
      tone: 'lavender',
    },
    {
      id: 'wml-14',
      frontLabel: 'Loyalty',
      frontTeaser: 'Drop everything moment',
      question: 'Who is more likely to show up with comfort food the second someone has a rough day?',
      followUp: 'No questions asked, just warmth.',
      tone: 'rose',
    },
    {
      id: 'wml-15',
      frontLabel: 'Tabs open',
      frontTeaser: 'Phone battery at 4%',
      question: 'Who is more likely to have 94 browser tabs open and insist they need every single one?',
      followUp: 'Never ask them to close tab #12.',
      tone: 'blue',
    },
    {
      id: 'wml-16',
      frontLabel: 'Quiet cheerleader',
      frontTeaser: 'Big milestone ahead',
      question: 'Who is more likely to hype the other person up like a proud stage parent?',
      followUp: 'Front row, loudest applause.',
      tone: 'sage',
    },
  ],
};

export const FRIENDSHIP_CHALLENGES_DECK: DeckTemplateContent = {
  id: 'friendship-challenges',
  kind: 'challenges',
  title: 'Friendship Challenges',
  subtitle: 'Sixteen mini dares, creative rituals, and memory challenges to complete together or from afar.',
  occasionLabel: 'Friendship · Activity Deck',
  introLine: 'Flip a card, try the challenge, and check it off as you go—you can revisit any card anytime.',
  completionHeading: 'Look at everything you tried.',
  completionMessage:
    'Little shared dares have a sneaky way of becoming the stories we tell for years.',
  cards: [
    // Funny challenges
    {
      id: 'fc-1',
      frontLabel: 'Funny challenge',
      frontTeaser: 'Grab your microphone...',
      challengeCategory: 'Funny',
      question:
        'Send a 20-second voice note narrating our friendship like a dramatic movie trailer.',
      followUp: 'Extra credit for the “In a world...” voice.',
      tone: 'blue',
    },
    {
      id: 'fc-2',
      frontLabel: 'Funny challenge',
      frontTeaser: 'Thirty-second masterpiece',
      challengeCategory: 'Funny',
      question:
        'Draw a portrait of each other from memory in 30 seconds without lifting the pen, then reveal them at the same time.',
      followUp: 'Frame the result (or hide it forever).',
      tone: 'peach',
    },
    {
      id: 'fc-3',
      frontLabel: 'Funny challenge',
      frontTeaser: 'Five-star critic mode',
      challengeCategory: 'Funny',
      question:
        'Write an overly poetic restaurant review about the last snack or meal we shared together.',
      followUp: 'Use at least one ridiculously fancy adjective.',
      tone: 'rose',
    },

    // Creative activities
    {
      id: 'fc-4',
      frontLabel: 'Creative activity',
      frontTeaser: 'Three tracks, one mood',
      challengeCategory: 'Creative',
      question:
        'Build a mini 3-song playlist for the other person—one song for mornings, one for rainy days, and one that just feels like them.',
      followUp: 'Give the playlist a title only we’d understand.',
      tone: 'lavender',
    },
    {
      id: 'fc-5',
      frontLabel: 'Creative activity',
      frontTeaser: 'Five, seven, five',
      challengeCategory: 'Creative',
      question:
        'Write a short haiku summarizing our last hangout and read it aloud with complete seriousness.',
      followUp: 'Syllable counting is strictly enforced.',
      tone: 'sage',
    },
    {
      id: 'fc-6',
      frontLabel: 'Creative activity',
      frontTeaser: 'Secret code unlocked',
      challengeCategory: 'Creative',
      question:
        'Invent a harmless code word we can use whenever one of us needs an excuse to leave a boring room or needs an instant pep talk.',
      followUp: 'Promise to actually use it this month.',
      tone: 'blue',
    },

    // Memory-based activities
    {
      id: 'fc-7',
      frontLabel: 'Memory challenge',
      frontTeaser: 'Scroll all the way back',
      challengeCategory: 'Memory',
      question:
        'Dig up the oldest photo or screenshot you have from our friendship and share the story behind that exact day.',
      followUp: 'Notice how much (or how little) we’ve changed.',
      tone: 'peach',
    },
    {
      id: 'fc-8',
      frontLabel: 'Memory challenge',
      frontTeaser: 'Three tiny highlights',
      challengeCategory: 'Memory',
      question:
        'Name three small moments we shared over the past year that didn’t seem big at the time, but still make you smile.',
      followUp: 'Take turns—one each until you hit six.',
      tone: 'rose',
    },

    // Photo challenges
    {
      id: 'fc-9',
      frontLabel: 'Photo challenge',
      frontTeaser: 'Strike the exact same pose',
      challengeCategory: 'Photo',
      question:
        'Pick one of our older photos together and recreate the framing, expression, and angle side by side.',
      followUp: 'Put the before-and-after next to each other.',
      tone: 'lavender',
    },
    {
      id: 'fc-10',
      frontLabel: 'Photo challenge',
      frontTeaser: 'Saw this and thought of you',
      challengeCategory: 'Photo',
      question:
        'Snap a photo of one ordinary thing you spot today that instantly reminds you of me—no explanation until the other guesses why.',
      followUp: 'Could be a colour, a mug, a sign, or a dog.',
      tone: 'sage',
    },
    {
      id: 'fc-11',
      frontLabel: 'Photo challenge',
      frontTeaser: 'Right here, right now',
      challengeCategory: 'Photo',
      question:
        'Take an unedited photo of whatever is directly in front of you right this second and trade views.',
      followUp: 'No tidying the desk first.',
      tone: 'blue',
    },

    // Long-distance challenges
    {
      id: 'fc-12',
      frontLabel: 'Long distance',
      frontTeaser: 'Same sky, different streets',
      challengeCategory: 'Long distance',
      question:
        'Step outside at sunset (or sunrise) sometime this week, snap a quick picture of the sky, and swap them with a one-line check-in.',
      followUp: 'Bonus warmth if we’re in different time zones.',
      tone: 'peach',
    },
    {
      id: 'fc-13',
      frontLabel: 'Long distance',
      frontTeaser: 'Press play on three...',
      challengeCategory: 'Long distance',
      question:
        'Pick a 20-minute show episode or short film, press play at the exact same second, and live-text commentary the entire time.',
      followUp: 'Snacks on both ends are mandatory.',
      tone: 'lavender',
    },
    {
      id: 'fc-14',
      frontLabel: 'Long distance',
      frontTeaser: 'Mini tour from afar',
      challengeCategory: 'Long distance',
      question:
        'Record a quick 30-second video showing three random things currently sitting on your desk, nightstand, or bag.',
      followUp: 'Pick one item and tell its backstory.',
      tone: 'rose',
    },

    // Thoughtful friendship activities
    {
      id: 'fc-15',
      frontLabel: 'Thoughtful ritual',
      frontTeaser: 'Trust the other’s taste',
      challengeCategory: 'Thoughtful',
      question:
        'Next time we grab coffee, tea, or a snack, let the other person secretly choose your order—no peeking until it arrives.',
      followUp: 'Rate how well they nailed your vibe out of 10.',
      tone: 'sage',
    },
    {
      id: 'fc-16',
      frontLabel: 'Thoughtful ritual',
      frontTeaser: 'Keep this for a rainy Tuesday',
      challengeCategory: 'Thoughtful',
      question:
        'Write down one genuine wish you have for the other person this year and send it when they least expect it.',
      followUp: 'Short, real, and straight from the heart.',
      tone: 'blue',
    },
  ],
};

export const DECK_REGISTRY: Record<string, DeckTemplateContent> = {
  [BEST_FRIEND_QUESTIONS_DECK.id]: BEST_FRIEND_QUESTIONS_DECK,
  [THIS_OR_THAT_DECK.id]: THIS_OR_THAT_DECK,
  [WHO_IS_MORE_LIKELY_DECK.id]: WHO_IS_MORE_LIKELY_DECK,
  [FRIENDSHIP_CHALLENGES_DECK.id]: FRIENDSHIP_CHALLENGES_DECK,
};

export function getDeckContentById(deckId: string): DeckTemplateContent | null {
  return DECK_REGISTRY[deckId] ?? null;
}

export function createNewCardForDeck(kind: DeckKind, nextIndex: number): DeckCardItem {
  const tone = DECK_TONES[nextIndex % DECK_TONES.length];
  const id = `custom-${kind}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  switch (kind) {
    case 'this-or-that':
      return {
        id,
        frontLabel: 'New choice',
        frontTeaser: 'Two options, one pick...',
        question: 'Which one would you pick?',
        optionA: 'First option',
        optionB: 'Second option',
        followUp: 'Tell me why you chose it.',
        tone,
      };
    case 'more-likely':
      return {
        id,
        frontLabel: 'New scenario',
        frontTeaser: 'Be completely honest...',
        question: 'Who is more likely to do this first?',
        followUp: 'Add a playful side note.',
        tone,
      };
    case 'challenges':
      return {
        id,
        frontLabel: 'New challenge',
        frontTeaser: 'Ready for a mini dare?',
        challengeCategory: 'Thoughtful',
        question: 'Describe a fun activity or mini challenge to try together.',
        followUp: 'Add a small tip or bonus rule.',
        tone,
      };
    case 'questions':
    default:
      return {
        id,
        frontLabel: 'New prompt',
        frontTeaser: 'Tap to flip and read...',
        question: 'Write your own question right here.',
        followUp: 'Add a playful follow-up note.',
        tone,
      };
  }
}
