import { isValidTapeTone } from './palettes';
import {
  CardItem,
  OCCASION_CARD_DEFAULTS,
  OccasionCardData,
  OccasionCardId,
} from './occasionCards';
import {
  ExperienceInstanceRecord,
  appendInstanceRecord,
  generateInstanceId,
  loadInstanceRegistry,
  removeInstanceRecord,
  safeReadJson,
  safeRemoveKey,
  safeWriteJson,
} from './instanceStorage';

export const OCCASION_CARD_INSTANCES_KEY = 'whisker_occasion_card_instances_v1';

export interface OccasionCardProgress {
  candleBlown?: boolean;
  revealedIds: string[];
  checkedIds: string[];
  selectedMoodId?: string;
  postcardFlipped?: boolean;
  pocketOpened?: boolean;
}

export const getOccasionCardConfigKey = (id: string) => `whisker_ocard_cfg_${id}`;
export const getOccasionCardProgressKey = (id: string) => `whisker_ocard_prog_${id}`;

export function buildDefaultOccasionCard(cardId: OccasionCardId): OccasionCardData {
  const base = OCCASION_CARD_DEFAULTS[cardId];
  return {
    ...base,
    items: base.items.map((item) => ({ ...item })),
  };
}

export function loadOccasionCardInstances(): ExperienceInstanceRecord[] {
  return loadInstanceRegistry(OCCASION_CARD_INSTANCES_KEY);
}

export function createFreshOccasionCardInstance(cardId: OccasionCardId): string {
  const id = generateInstanceId('card-copy', cardId);
  appendInstanceRecord(OCCASION_CARD_INSTANCES_KEY, {
    instanceId: id,
    templateId: cardId,
    createdAt: Date.now(),
  });
  saveOccasionCardConfig(id, buildDefaultOccasionCard(cardId));
  saveOccasionCardProgress(id, { revealedIds: [], checkedIds: [] });
  return id;
}

export function removeOccasionCardInstance(id: string): void {
  removeInstanceRecord(OCCASION_CARD_INSTANCES_KEY, id);
  safeRemoveKey(getOccasionCardConfigKey(id));
  safeRemoveKey(getOccasionCardProgressKey(id));
}

export function loadOccasionCardConfig(
  cardId: OccasionCardId,
  storageId: string = cardId
): OccasionCardData {
  const fallback = buildDefaultOccasionCard(cardId);
  const parsed = safeReadJson<Partial<OccasionCardData>>(getOccasionCardConfigKey(storageId));
  if (!parsed) return fallback;

  const items = Array.isArray(parsed.items)
    ? (parsed.items as unknown[])
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, i) => ({
          id: typeof item.id === 'string' && item.id.trim() ? item.id : `ci-${i + 1}`,
          label: typeof item.label === 'string' ? item.label : 'Item',
          detail: typeof item.detail === 'string' ? item.detail : '',
        }))
    : fallback.items;

  return {
    id: cardId,
    eyebrow: typeof parsed.eyebrow === 'string' ? parsed.eyebrow : fallback.eyebrow,
    headline: typeof parsed.headline === 'string' ? parsed.headline : fallback.headline,
    subline: typeof parsed.subline === 'string' ? parsed.subline : fallback.subline,
    noteBody: typeof parsed.noteBody === 'string' ? parsed.noteBody : fallback.noteBody,
    signOff: typeof parsed.signOff === 'string' ? parsed.signOff : fallback.signOff,
    senderName: typeof parsed.senderName === 'string' ? parsed.senderName : fallback.senderName,
    tone: isValidTapeTone(parsed.tone) ? parsed.tone : fallback.tone,
    accentTone: isValidTapeTone(parsed.accentTone) ? parsed.accentTone : fallback.accentTone,
    highlightValue:
      typeof parsed.highlightValue === 'string'
        ? parsed.highlightValue
        : fallback.highlightValue,
    highlightLabel:
      typeof parsed.highlightLabel === 'string'
        ? parsed.highlightLabel
        : fallback.highlightLabel,
    extraLine: typeof parsed.extraLine === 'string' ? parsed.extraLine : fallback.extraLine,
    items: items.length > 0 ? items : fallback.items,
  };
}

export function saveOccasionCardConfig(storageId: string, config: OccasionCardData): void {
  safeWriteJson(getOccasionCardConfigKey(storageId), config);
}

export function loadOccasionCardProgress(storageId: string): OccasionCardProgress {
  const parsed = safeReadJson<Partial<OccasionCardProgress>>(
    getOccasionCardProgressKey(storageId)
  );
  return {
    candleBlown: Boolean(parsed?.candleBlown),
    revealedIds: Array.isArray(parsed?.revealedIds)
      ? parsed.revealedIds.filter((x): x is string => typeof x === 'string')
      : [],
    checkedIds: Array.isArray(parsed?.checkedIds)
      ? parsed.checkedIds.filter((x): x is string => typeof x === 'string')
      : [],
    selectedMoodId:
      typeof parsed?.selectedMoodId === 'string' ? parsed.selectedMoodId : undefined,
    postcardFlipped: Boolean(parsed?.postcardFlipped),
    pocketOpened: Boolean(parsed?.pocketOpened),
  };
}

export function saveOccasionCardProgress(
  storageId: string,
  progress: OccasionCardProgress
): void {
  safeWriteJson(getOccasionCardProgressKey(storageId), progress);
}
