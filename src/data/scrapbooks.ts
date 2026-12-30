import { TapeTone } from './palettes';
import { DEFAULT_EXPERIENCE } from './experienceContent';

export interface ScrapbookMemoryPage {
  id: string;
  dateLabel: string;
  title: string;
  photoSrc: string;
  photoAlt: string;
  caption: string;
  marginNote: string;
  tone: TapeTone;
}

export interface ScrapbookTemplate {
  id: 'our-memories';
  title: string;
  eyebrow: string;
  subtitle: string;
  closingNote: string;
  pages: ScrapbookMemoryPage[];
}

const seedPhotos = DEFAULT_EXPERIENCE.photos;

export const OUR_MEMORIES_DEFAULT: ScrapbookTemplate = {
  id: 'our-memories',
  title: 'Our Memories',
  eyebrow: 'little scrapbook',
  subtitle: 'Taped Polaroids, dated captions, and quiet margin notes from days worth keeping.',
  closingNote: 'Here is to filling far more pages together.',
  pages: [
    {
      id: 'mem-1',
      dateLabel: 'Chapter 01 · Golden hour',
      title: 'The afternoon we lost track of time',
      photoSrc: seedPhotos[0]?.src ?? '',
      photoAlt: seedPhotos[0]?.alt ?? 'A favourite shared memory',
      caption: 'We promised we would only stay twenty minutes and somehow left after sunset.',
      marginNote: 'still my favourite unplanned evening',
      tone: 'cream',
    },
    {
      id: 'mem-2',
      dateLabel: 'Chapter 02 · Usual spot',
      title: 'Warm drinks & honest talks',
      photoSrc: seedPhotos[1]?.src ?? '',
      photoAlt: seedPhotos[1]?.alt ?? 'A cosy café memory',
      caption: 'Swap this frame for your own photo — every good friendship has a table that feels like home.',
      marginNote: 'add your go-to coffee order here',
      tone: 'peach',
    },
    {
      id: 'mem-3',
      dateLabel: 'Chapter 03 · Small joy',
      title: 'Laughing over nothing at all',
      photoSrc: seedPhotos[2]?.src ?? '',
      photoAlt: seedPhotos[2]?.alt ?? 'A bright friendship snapshot',
      caption: 'Some of the best days do not look big on a calendar; they just feel effortlessly light.',
      marginNote: '10/10 would relive again',
      tone: 'sage',
    },
    {
      id: 'mem-4',
      dateLabel: 'Chapter 04 · Looking ahead',
      title: 'Saved for our next adventure',
      photoSrc: seedPhotos[3]?.src ?? '',
      photoAlt: seedPhotos[3]?.alt ?? 'A memory saved for next time',
      caption: 'Replace this photo and add a caption about the trip, dinner, or ordinary afternoon you want next.',
      marginNote: 'more Polaroids coming soon ♡',
      tone: 'blue',
    },
  ],
};
