import { TapeTone } from './palettes';

export interface ReasonSlip {
  id: string;
  label: string;
  text: string;
  tone: TapeTone;
}

export interface ReasonsTemplate {
  id: 'reasons-why-youre-special';
  title: string;
  eyebrow: string;
  subtitle: string;
  completionHeading: string;
  completionMessage: string;
  slips: ReasonSlip[];
}

export interface GiftBoxLayer {
  id: string;
  kind: 'note' | 'voucher' | 'memory';
  label: string;
  title: string;
  detail: string;
  tone: TapeTone;
}

export interface GiftBoxTemplate {
  id: 'mystery-gift-box';
  title: string;
  eyebrow: string;
  subtitle: string;
  boxTone: TapeTone;
  ribbonTone: TapeTone;
  finalMessage: string;
  senderName: string;
  layers: GiftBoxLayer[];
}

export const REASONS_DEFAULT: ReasonsTemplate = {
  id: 'reasons-why-youre-special',
  title: "Reasons Why You're Special",
  eyebrow: 'little jar of notes',
  subtitle: 'Unfold one paper slip at a time whenever you need a small reminder of why you matter.',
  completionHeading: 'Every slip unfolded',
  completionMessage:
    'That is only the short list — thank you for being unmistakably yourself.',
  slips: [
    {
      id: 'rs-1',
      label: 'Reason 01',
      text: 'You remember the tiny details people casually mention once and check back in later.',
      tone: 'rose',
    },
    {
      id: 'rs-2',
      label: 'Reason 02',
      text: 'You make ordinary errands feel like mini adventures just by coming along.',
      tone: 'peach',
    },
    {
      id: 'rs-3',
      label: 'Reason 03',
      text: 'Your laugh is completely contagious and immediately resets the mood in any room.',
      tone: 'butter',
    },
    {
      id: 'rs-4',
      label: 'Reason 04',
      text: 'You give honest advice that feels gentle instead of harsh.',
      tone: 'sage',
    },
    {
      id: 'rs-5',
      label: 'Reason 05',
      text: 'Even when we go quiet for a busy week, picking back up feels effortless.',
      tone: 'lavender',
    },
    {
      id: 'rs-6',
      label: 'Reason 06',
      text: 'You care deeply without making a big show out of it.',
      tone: 'blue',
    },
    {
      id: 'rs-7',
      label: 'Reason 07',
      text: 'Talking to you always feels like exhaling at the end of a long day.',
      tone: 'blush',
    },
  ],
};

export const GIFT_BOX_DEFAULT: GiftBoxTemplate = {
  id: 'mystery-gift-box',
  title: 'Mystery Gift Box',
  eyebrow: 'wrapped for you',
  subtitle: 'Untie the ribbon, lift the lid, and unwrap each little keepsake tucked inside.',
  boxTone: 'lavender',
  ribbonTone: 'rose',
  finalMessage: 'Hope this tiny box brought a real smile today.',
  senderName: 'Me',
  layers: [
    {
      id: 'gb-1',
      kind: 'note',
      label: 'Keepsake 01',
      title: 'A pocket reminder',
      detail: 'You are doing much better than you give yourself credit for right now.',
      tone: 'rose',
    },
    {
      id: 'gb-2',
      kind: 'voucher',
      label: 'Mini voucher',
      title: 'One coffee & bakery treat on me',
      detail: 'Redeemable whenever you want a slow catch-up or a mid-week pick-me-up.',
      tone: 'peach',
    },
    {
      id: 'gb-3',
      kind: 'memory',
      label: 'Little promise',
      title: 'Our next proper day out',
      detail: 'No rushing, good snacks, great playlist, and taking far too many photos.',
      tone: 'sage',
    },
    {
      id: 'gb-4',
      kind: 'note',
      label: 'Final surprise',
      title: 'You are genuinely irreplaceable',
      detail: 'Thank you for every laugh, honest talk, and ordinary afternoon you have made brighter.',
      tone: 'butter',
    },
  ],
};
