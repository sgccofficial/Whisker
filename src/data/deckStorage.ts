import {
  DECK_TONES,
  DeckCardItem,
  DeckKind,
  DeckTemplateContent,
} from './decks';
import { TapeTone, isValidTapeTone } from './palettes';

export interface ThisOrThatSelection {
  choice: 'A' | 'B';
  reason: string;
}

export interface DeckParticipantAnswers {
  thisOrThat: Record<string, ThisOrThatSelection>;
  moreLikely: Record<string, 'A' | 'B'>;
  completedChallengeIds: string[];
  questions: Record<string, string>;
}

/**
 * Recipient answers stored independently in local play progress.
 */
export type DeckPlayProgress = DeckParticipantAnswers;

/**
 * Creator answers collected inside Edit mode and persisted inside SavedDeckState.
 * Never mixed with recipient play progress.
 */
export type DeckCreatorAnswers = DeckParticipantAnswers;

export interface SavedDeckState {
  title: string;
  introMessage: string;
  recipientNote: string;
  completionHeading: string;
  completionMessage: string;
  compareHeading: string;
  compareDescription: string;
  participants: [string, string];
  cards: DeckCardItem[];
  creatorAnswers: DeckCreatorAnswers;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampString(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLen);
}

function sanitizeTone(value: unknown, fallbackIndex: number): TapeTone {
  if (isValidTapeTone(value)) {
    return value;
  }
  return DECK_TONES[fallbackIndex % DECK_TONES.length];
}

export function getDeckConfigStorageKey(deckId: string): string {
  return `whisker_deck_${deckId}_v1`;
}

export function getDeckProgressStorageKey(deckId: string): string {
  return `whisker_deck_progress_${deckId}_v1`;
}

export function createEmptyParticipantAnswers(): DeckParticipantAnswers {
  return {
    thisOrThat: {},
    moreLikely: {},
    completedChallengeIds: [],
    questions: {},
  };
}

export function createEmptyPlayProgress(): DeckPlayProgress {
  return createEmptyParticipantAnswers();
}

export function createDefaultSavedDeckState(deck: DeckTemplateContent): SavedDeckState {
  return {
    title: deck.title,
    introMessage: deck.subtitle,
    recipientNote: '',
    completionHeading: deck.completionHeading,
    completionMessage: deck.completionMessage,
    compareHeading: 'Compare Choices',
    compareDescription: 'See where your answers lined up—card by card.',
    participants: deck.defaultParticipants
      ? [deck.defaultParticipants[0], deck.defaultParticipants[1]]
      : ['You', 'Me'],
    cards: deck.cards.map((card) => ({ ...card })),
    creatorAnswers: createEmptyParticipantAnswers(),
  };
}

function sanitizeParticipantAnswers(raw: unknown): DeckParticipantAnswers {
  const empty = createEmptyParticipantAnswers();
  if (!isRecord(raw)) return empty;

  const thisOrThat: Record<string, ThisOrThatSelection> = {};
  if (isRecord(raw.thisOrThat)) {
    for (const [cardId, val] of Object.entries(raw.thisOrThat)) {
      if (isRecord(val) && (val.choice === 'A' || val.choice === 'B')) {
        thisOrThat[cardId] = {
          choice: val.choice,
          reason: typeof val.reason === 'string' ? val.reason.slice(0, 180) : '',
        };
      }
    }
  }

  const moreLikely: Record<string, 'A' | 'B'> = {};
  if (isRecord(raw.moreLikely)) {
    for (const [cardId, val] of Object.entries(raw.moreLikely)) {
      if (val === 'A' || val === 'B') {
        moreLikely[cardId] = val;
      }
    }
  }

  const completedChallengeIds: string[] = [];
  if (Array.isArray(raw.completedChallengeIds)) {
    const seen = new Set<string>();
    for (const id of raw.completedChallengeIds) {
      if (typeof id === 'string' && id.trim() && !seen.has(id)) {
        seen.add(id);
        completedChallengeIds.push(id);
      }
    }
  }

  const questions: Record<string, string> = {};
  if (isRecord(raw.questions)) {
    for (const [cardId, val] of Object.entries(raw.questions)) {
      if (typeof val === 'string') {
        const trimmed = val.slice(0, 400);
        if (trimmed.length > 0) {
          questions[cardId] = trimmed;
        }
      }
    }
  }

  return {
    thisOrThat,
    moreLikely,
    completedChallengeIds,
    questions,
  };
}

function sanitizeCard(
  raw: unknown,
  kind: DeckKind,
  index: number,
  seenIds: Set<string>
): DeckCardItem | null {
  if (!isRecord(raw)) return null;

  const rawQuestion = typeof raw.question === 'string' ? raw.question : '';
  const rawOptionA = typeof raw.optionA === 'string' ? raw.optionA : '';
  const rawOptionB = typeof raw.optionB === 'string' ? raw.optionB : '';

  // Reject completely empty/corrupt card objects that have no readable prompt or options
  if (
    !rawQuestion.trim() &&
    !(kind === 'this-or-that' && (rawOptionA.trim() || rawOptionB.trim()))
  ) {
    return null;
  }

  let id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim().slice(0, 80)
      : `card-${kind}-${index + 1}`;
  if (seenIds.has(id)) {
    id = `${id}-${index + 1}`;
  }
  seenIds.add(id);

  const card: DeckCardItem = {
    id,
    frontLabel: clampString(raw.frontLabel, `Card ${index + 1}`, 48) || `Card ${index + 1}`,
    frontTeaser: clampString(raw.frontTeaser, 'Tap to flip and read...', 140),
    question: clampString(
      raw.question,
      kind === 'this-or-that' ? 'Which one would you pick?' : '',
      260
    ),
    followUp: typeof raw.followUp === 'string' ? raw.followUp.slice(0, 140) : undefined,
    tone: sanitizeTone(raw.tone, index),
  };

  if (kind === 'this-or-that') {
    card.optionA = clampString(raw.optionA, 'First option', 90) || 'First option';
    card.optionB = clampString(raw.optionB, 'Second option', 90) || 'Second option';
  }

  if (kind === 'challenges') {
    card.challengeCategory =
      clampString(raw.challengeCategory, 'Activity', 32) || 'Activity';
  }

  return card;
}

/**
 * Validates and normalizes parsed deck config data from storage.
 * Falls back safely to template defaults when data is missing, empty, or malformed.
 */
export function parseDeckState(rawJson: string | null, deck: DeckTemplateContent): SavedDeckState {
  const defaults = createDefaultSavedDeckState(deck);
  if (!rawJson) return defaults;

  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed)) return defaults;

    const seenIds = new Set<string>();
    const rawCards = Array.isArray(parsed.cards) ? parsed.cards : [];
    const validCards: DeckCardItem[] = [];
    for (let i = 0; i < rawCards.length; i++) {
      const sanitized = sanitizeCard(rawCards[i], deck.kind, i, seenIds);
      if (sanitized) validCards.push(sanitized);
    }

    if (validCards.length === 0) {
      return defaults;
    }

    let participants: [string, string] = defaults.participants;
    if (Array.isArray(parsed.participants) && parsed.participants.length >= 2) {
      const p1 = clampString(parsed.participants[0], defaults.participants[0], 32);
      const p2 = clampString(parsed.participants[1], defaults.participants[1], 32);
      participants = [p1 || defaults.participants[0], p2 || defaults.participants[1]];
    }

    return {
      title: clampString(parsed.title, defaults.title, 80) || defaults.title,
      introMessage:
        clampString(parsed.introMessage, defaults.introMessage, 240) ||
        defaults.introMessage,
      recipientNote: clampString(parsed.recipientNote, '', 90),
      completionHeading:
        clampString(parsed.completionHeading, defaults.completionHeading, 120) ||
        defaults.completionHeading,
      completionMessage:
        clampString(parsed.completionMessage, defaults.completionMessage, 280) ||
        defaults.completionMessage,
      compareHeading:
        clampString(parsed.compareHeading, defaults.compareHeading, 80) ||
        defaults.compareHeading,
      compareDescription:
        clampString(parsed.compareDescription, defaults.compareDescription, 220) ||
        defaults.compareDescription,
      participants,
      cards: validCards,
      creatorAnswers: sanitizeParticipantAnswers(parsed.creatorAnswers),
    };
  } catch {
    return defaults;
  }
}

export function loadDeckState(deck: DeckTemplateContent, storageId?: string): SavedDeckState {
  try {
    const raw = window.localStorage.getItem(getDeckConfigStorageKey(storageId ?? deck.id));
    return parseDeckState(raw, deck);
  } catch {
    return createDefaultSavedDeckState(deck);
  }
}

export function saveDeckState(deckId: string, state: SavedDeckState): void {
  try {
    window.localStorage.setItem(getDeckConfigStorageKey(deckId), JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

/**
 * Validates and normalizes recipient play progress (choices, votes, completed challenges,
 * and written question responses) stored independently per deck.
 */
export function parsePlayProgress(rawJson: string | null): DeckPlayProgress {
  if (!rawJson) return createEmptyPlayProgress();

  try {
    const parsed: unknown = JSON.parse(rawJson);
    return sanitizeParticipantAnswers(parsed);
  } catch {
    return createEmptyPlayProgress();
  }
}

export function loadDeckPlayProgress(deckId: string): DeckPlayProgress {
  try {
    const raw = window.localStorage.getItem(getDeckProgressStorageKey(deckId));
    return parsePlayProgress(raw);
  } catch {
    return createEmptyPlayProgress();
  }
}

export function saveDeckPlayProgress(deckId: string, progress: DeckPlayProgress): void {
  try {
    window.localStorage.setItem(getDeckProgressStorageKey(deckId), JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export interface LocalDeckInstanceMeta {
  instanceId: string;
  templateDeckId: string;
  createdAt: number;
}

const DECK_INSTANCES_REGISTRY_KEY = 'whisker_deck_instances_v1';

export function loadDeckInstances(): LocalDeckInstanceMeta[] {
  try {
    const raw = window.localStorage.getItem(DECK_INSTANCES_REGISTRY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const valid: LocalDeckInstanceMeta[] = [];
    for (const entry of parsed) {
      if (
        isRecord(entry) &&
        typeof entry.instanceId === 'string' &&
        entry.instanceId.trim() &&
        typeof entry.templateDeckId === 'string' &&
        entry.templateDeckId.trim() &&
        typeof entry.createdAt === 'number' &&
        !seen.has(entry.instanceId)
      ) {
        seen.add(entry.instanceId);
        valid.push({
          instanceId: entry.instanceId,
          templateDeckId: entry.templateDeckId,
          createdAt: entry.createdAt,
        });
      }
    }
    return valid;
  } catch {
    return [];
  }
}

function saveDeckInstances(instances: LocalDeckInstanceMeta[]): void {
  try {
    window.localStorage.setItem(DECK_INSTANCES_REGISTRY_KEY, JSON.stringify(instances));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Creates a brand-new, isolated local copy of a deck template.
 * Preserves the original template's questions and choices while clearing all
 * participant answers and leaving the original creator's saved data untouched.
 */
export function createFreshDeckInstance(templateDeck: DeckTemplateContent): LocalDeckInstanceMeta {
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  const instanceId = `${templateDeck.id}-copy-${Date.now()}-${randomSuffix}`;
  const freshState = createDefaultSavedDeckState(templateDeck);
  const emptyProgress = createEmptyPlayProgress();

  saveDeckState(instanceId, freshState);
  saveDeckPlayProgress(instanceId, emptyProgress);

  const meta: LocalDeckInstanceMeta = {
    instanceId,
    templateDeckId: templateDeck.id,
    createdAt: Date.now(),
  };

  const existing = loadDeckInstances();
  saveDeckInstances([meta, ...existing]);

  return meta;
}

export function removeDeckInstance(instanceId: string): void {
  const existing = loadDeckInstances();
  const next = existing.filter((item) => item.instanceId !== instanceId);
  if (next.length !== existing.length) {
    saveDeckInstances(next);
  }
}
