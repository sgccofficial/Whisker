import { TapeTone, isValidTapeTone } from './palettes';
import {
  LETTER_FOR_YOU_DEFAULT,
  LetterForYouTemplate,
  OPEN_WHEN_DEFAULT,
  OpenWhenEnvelope,
  OpenWhenTemplate,
} from './letters';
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

export const OPEN_WHEN_INSTANCES_KEY = 'whisker_open_when_instances_v1';
export const LETTER_INSTANCES_KEY = 'whisker_letter_instances_v1';

export interface SavedOpenWhenConfig {
  title: string;
  eyebrow: string;
  subtitle: string;
  completionHeading: string;
  completionMessage: string;
  envelopes: OpenWhenEnvelope[];
}

export interface OpenWhenProgress {
  openedIds: string[];
}

export interface SavedLetterConfig {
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

export interface LetterProgress {
  opened: boolean;
  finished: boolean;
}

// --- Open When ---
export const getOpenWhenConfigKey = (id: string) => `whisker_open_when_cfg_${id}`;
export const getOpenWhenProgressKey = (id: string) => `whisker_open_when_prog_${id}`;

export function buildDefaultOpenWhen(tpl: OpenWhenTemplate = OPEN_WHEN_DEFAULT): SavedOpenWhenConfig {
  return {
    title: tpl.title,
    eyebrow: tpl.eyebrow,
    subtitle: tpl.subtitle,
    completionHeading: tpl.completionHeading,
    completionMessage: tpl.completionMessage,
    envelopes: tpl.envelopes.map((e) => ({ ...e })),
  };
}

export function loadOpenWhenInstances(): ExperienceInstanceRecord[] {
  return loadInstanceRegistry(OPEN_WHEN_INSTANCES_KEY);
}

export function createFreshOpenWhenInstance(): string {
  const id = generateInstanceId('open-when-copy', 'open-when');
  appendInstanceRecord(OPEN_WHEN_INSTANCES_KEY, {
    instanceId: id,
    templateId: 'open-when',
    createdAt: Date.now(),
  });
  saveOpenWhenConfig(id, buildDefaultOpenWhen());
  saveOpenWhenProgress(id, { openedIds: [] });
  return id;
}

export function removeOpenWhenInstance(id: string): void {
  removeInstanceRecord(OPEN_WHEN_INSTANCES_KEY, id);
  safeRemoveKey(getOpenWhenConfigKey(id));
  safeRemoveKey(getOpenWhenProgressKey(id));
}

export function loadOpenWhenConfig(storageId = 'open-when'): SavedOpenWhenConfig {
  const fallback = buildDefaultOpenWhen();
  const parsed = safeReadJson<Partial<SavedOpenWhenConfig>>(getOpenWhenConfigKey(storageId));
  if (!parsed) return fallback;
  const envelopes = Array.isArray(parsed.envelopes)
    ? (parsed.envelopes as unknown[])
        .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
        .map((e, i) => ({
          id: typeof e.id === 'string' && e.id.trim() ? e.id : `ow-${i + 1}`,
          title: typeof e.title === 'string' ? e.title : 'Open when...',
          subtitle: typeof e.subtitle === 'string' ? e.subtitle : '',
          body: typeof e.body === 'string' ? e.body : '',
          signOff: typeof e.signOff === 'string' ? e.signOff : '',
          tone: isValidTapeTone(e.tone) ? e.tone : 'rose',
        }))
    : fallback.envelopes;

  return {
    title: typeof parsed.title === 'string' ? parsed.title : fallback.title,
    eyebrow: typeof parsed.eyebrow === 'string' ? parsed.eyebrow : fallback.eyebrow,
    subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : fallback.subtitle,
    completionHeading:
      typeof parsed.completionHeading === 'string'
        ? parsed.completionHeading
        : fallback.completionHeading,
    completionMessage:
      typeof parsed.completionMessage === 'string'
        ? parsed.completionMessage
        : fallback.completionMessage,
    envelopes: envelopes.length > 0 ? envelopes : fallback.envelopes,
  };
}

export function saveOpenWhenConfig(storageId: string, config: SavedOpenWhenConfig): void {
  safeWriteJson(getOpenWhenConfigKey(storageId), config);
}

export function loadOpenWhenProgress(storageId: string): OpenWhenProgress {
  const parsed = safeReadJson<Partial<OpenWhenProgress>>(getOpenWhenProgressKey(storageId));
  return {
    openedIds: Array.isArray(parsed?.openedIds)
      ? parsed.openedIds.filter((x): x is string => typeof x === 'string')
      : [],
  };
}

export function saveOpenWhenProgress(storageId: string, progress: OpenWhenProgress): void {
  safeWriteJson(getOpenWhenProgressKey(storageId), progress);
}

// --- A Letter for You ---
export const getLetterConfigKey = (id: string) => `whisker_letter_cfg_${id}`;
export const getLetterProgressKey = (id: string) => `whisker_letter_prog_${id}`;

export function buildDefaultLetter(tpl: LetterForYouTemplate = LETTER_FOR_YOU_DEFAULT): SavedLetterConfig {
  return {
    envelopeLabel: tpl.envelopeLabel,
    toLabel: tpl.toLabel,
    salutation: tpl.salutation,
    dateLabel: tpl.dateLabel,
    paragraphs: [...tpl.paragraphs],
    postscript: tpl.postscript,
    signOff: tpl.signOff,
    senderName: tpl.senderName,
    tone: tpl.tone,
  };
}

export function loadLetterInstances(): ExperienceInstanceRecord[] {
  return loadInstanceRegistry(LETTER_INSTANCES_KEY);
}

export function createFreshLetterInstance(): string {
  const id = generateInstanceId('letter-copy', 'a-letter-for-you');
  appendInstanceRecord(LETTER_INSTANCES_KEY, {
    instanceId: id,
    templateId: 'a-letter-for-you',
    createdAt: Date.now(),
  });
  saveLetterConfig(id, buildDefaultLetter());
  saveLetterProgress(id, { opened: false, finished: false });
  return id;
}

export function removeLetterInstance(id: string): void {
  removeInstanceRecord(LETTER_INSTANCES_KEY, id);
  safeRemoveKey(getLetterConfigKey(id));
  safeRemoveKey(getLetterProgressKey(id));
}

export function loadLetterConfig(storageId = 'a-letter-for-you'): SavedLetterConfig {
  const fallback = buildDefaultLetter();
  const parsed = safeReadJson<Partial<SavedLetterConfig>>(getLetterConfigKey(storageId));
  if (!parsed) return fallback;
  const paragraphs = Array.isArray(parsed.paragraphs)
    ? parsed.paragraphs.filter((p): p is string => typeof p === 'string')
    : fallback.paragraphs;

  return {
    envelopeLabel:
      typeof parsed.envelopeLabel === 'string' ? parsed.envelopeLabel : fallback.envelopeLabel,
    toLabel: typeof parsed.toLabel === 'string' ? parsed.toLabel : fallback.toLabel,
    salutation: typeof parsed.salutation === 'string' ? parsed.salutation : fallback.salutation,
    dateLabel: typeof parsed.dateLabel === 'string' ? parsed.dateLabel : fallback.dateLabel,
    paragraphs: paragraphs.length > 0 ? paragraphs : fallback.paragraphs,
    postscript: typeof parsed.postscript === 'string' ? parsed.postscript : fallback.postscript,
    signOff: typeof parsed.signOff === 'string' ? parsed.signOff : fallback.signOff,
    senderName: typeof parsed.senderName === 'string' ? parsed.senderName : fallback.senderName,
    tone: isValidTapeTone(parsed.tone) ? parsed.tone : fallback.tone,
  };
}

export function saveLetterConfig(storageId: string, config: SavedLetterConfig): void {
  safeWriteJson(getLetterConfigKey(storageId), config);
}

export function loadLetterProgress(storageId: string): LetterProgress {
  const parsed = safeReadJson<Partial<LetterProgress>>(getLetterProgressKey(storageId));
  return {
    opened: Boolean(parsed?.opened),
    finished: Boolean(parsed?.finished),
  };
}

export function saveLetterProgress(storageId: string, progress: LetterProgress): void {
  safeWriteJson(getLetterProgressKey(storageId), progress);
}
