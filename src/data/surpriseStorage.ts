import { isValidTapeTone } from './palettes';
import {
  GIFT_BOX_DEFAULT,
  GiftBoxLayer,
  GiftBoxTemplate,
  REASONS_DEFAULT,
  ReasonSlip,
  ReasonsTemplate,
} from './surprises';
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

export const REASONS_INSTANCES_KEY = 'whisker_reasons_instances_v1';
export const GIFT_BOX_INSTANCES_KEY = 'whisker_gift_box_instances_v1';

// --- Reasons ---
export interface SavedReasonsConfig {
  title: string;
  eyebrow: string;
  subtitle: string;
  completionHeading: string;
  completionMessage: string;
  slips: ReasonSlip[];
}

export interface ReasonsProgress {
  revealedCount: number;
}

export const getReasonsConfigKey = (id: string) => `whisker_reasons_cfg_${id}`;
export const getReasonsProgressKey = (id: string) => `whisker_reasons_prog_${id}`;

export function buildDefaultReasons(tpl: ReasonsTemplate = REASONS_DEFAULT): SavedReasonsConfig {
  return {
    title: tpl.title,
    eyebrow: tpl.eyebrow,
    subtitle: tpl.subtitle,
    completionHeading: tpl.completionHeading,
    completionMessage: tpl.completionMessage,
    slips: tpl.slips.map((s) => ({ ...s })),
  };
}

export function loadReasonsInstances(): ExperienceInstanceRecord[] {
  return loadInstanceRegistry(REASONS_INSTANCES_KEY);
}

export function createFreshReasonsInstance(): string {
  const id = generateInstanceId('reasons-copy', 'reasons-why-youre-special');
  appendInstanceRecord(REASONS_INSTANCES_KEY, {
    instanceId: id,
    templateId: 'reasons-why-youre-special',
    createdAt: Date.now(),
  });
  saveReasonsConfig(id, buildDefaultReasons());
  saveReasonsProgress(id, { revealedCount: 0 });
  return id;
}

export function removeReasonsInstance(id: string): void {
  removeInstanceRecord(REASONS_INSTANCES_KEY, id);
  safeRemoveKey(getReasonsConfigKey(id));
  safeRemoveKey(getReasonsProgressKey(id));
}

export function loadReasonsConfig(storageId = 'reasons-why-youre-special'): SavedReasonsConfig {
  const fallback = buildDefaultReasons();
  const parsed = safeReadJson<Partial<SavedReasonsConfig>>(getReasonsConfigKey(storageId));
  if (!parsed) return fallback;
  const slips = Array.isArray(parsed.slips)
    ? (parsed.slips as unknown[])
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s, i) => ({
          id: typeof s.id === 'string' && s.id.trim() ? s.id : `rs-${i + 1}`,
          label: typeof s.label === 'string' ? s.label : `Reason ${String(i + 1).padStart(2, '0')}`,
          text: typeof s.text === 'string' ? s.text : '',
          tone: isValidTapeTone(s.tone) ? s.tone : 'rose',
        }))
    : fallback.slips;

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
    slips: slips.length > 0 ? slips : fallback.slips,
  };
}

export function saveReasonsConfig(storageId: string, config: SavedReasonsConfig): void {
  safeWriteJson(getReasonsConfigKey(storageId), config);
}

export function loadReasonsProgress(storageId: string): ReasonsProgress {
  const parsed = safeReadJson<Partial<ReasonsProgress>>(getReasonsProgressKey(storageId));
  return {
    revealedCount:
      typeof parsed?.revealedCount === 'number' && parsed.revealedCount >= 0
        ? parsed.revealedCount
        : 0,
  };
}

export function saveReasonsProgress(storageId: string, progress: ReasonsProgress): void {
  safeWriteJson(getReasonsProgressKey(storageId), progress);
}

// --- Mystery Gift Box ---
export interface SavedGiftBoxConfig {
  title: string;
  eyebrow: string;
  subtitle: string;
  boxTone: GiftBoxTemplate['boxTone'];
  ribbonTone: GiftBoxTemplate['ribbonTone'];
  finalMessage: string;
  senderName: string;
  layers: GiftBoxLayer[];
}

export interface GiftBoxProgress {
  step: 'wrapped' | 'untied' | 'open' | 'done';
  revealedCount: number;
}

export const getGiftBoxConfigKey = (id: string) => `whisker_giftbox_cfg_${id}`;
export const getGiftBoxProgressKey = (id: string) => `whisker_giftbox_prog_${id}`;

export function buildDefaultGiftBox(tpl: GiftBoxTemplate = GIFT_BOX_DEFAULT): SavedGiftBoxConfig {
  return {
    title: tpl.title,
    eyebrow: tpl.eyebrow,
    subtitle: tpl.subtitle,
    boxTone: tpl.boxTone,
    ribbonTone: tpl.ribbonTone,
    finalMessage: tpl.finalMessage,
    senderName: tpl.senderName,
    layers: tpl.layers.map((l) => ({ ...l })),
  };
}

export function loadGiftBoxInstances(): ExperienceInstanceRecord[] {
  return loadInstanceRegistry(GIFT_BOX_INSTANCES_KEY);
}

export function createFreshGiftBoxInstance(): string {
  const id = generateInstanceId('giftbox-copy', 'mystery-gift-box');
  appendInstanceRecord(GIFT_BOX_INSTANCES_KEY, {
    instanceId: id,
    templateId: 'mystery-gift-box',
    createdAt: Date.now(),
  });
  saveGiftBoxConfig(id, buildDefaultGiftBox());
  saveGiftBoxProgress(id, { step: 'wrapped', revealedCount: 0 });
  return id;
}

export function removeGiftBoxInstance(id: string): void {
  removeInstanceRecord(GIFT_BOX_INSTANCES_KEY, id);
  safeRemoveKey(getGiftBoxConfigKey(id));
  safeRemoveKey(getGiftBoxProgressKey(id));
}

export function loadGiftBoxConfig(storageId = 'mystery-gift-box'): SavedGiftBoxConfig {
  const fallback = buildDefaultGiftBox();
  const parsed = safeReadJson<Partial<SavedGiftBoxConfig>>(getGiftBoxConfigKey(storageId));
  if (!parsed) return fallback;

  const layers = Array.isArray(parsed.layers)
    ? (parsed.layers as unknown[])
        .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
        .map((l, i) => ({
          id: typeof l.id === 'string' && l.id.trim() ? l.id : `gb-${i + 1}`,
          kind: (l.kind === 'note' || l.kind === 'voucher' || l.kind === 'memory'
            ? l.kind
            : 'note') as GiftBoxLayer['kind'],
          label: typeof l.label === 'string' ? l.label : `Keepsake ${i + 1}`,
          title: typeof l.title === 'string' ? l.title : 'Little surprise',
          detail: typeof l.detail === 'string' ? l.detail : '',
          tone: isValidTapeTone(l.tone) ? l.tone : 'rose',
        }))
    : fallback.layers;

  return {
    title: typeof parsed.title === 'string' ? parsed.title : fallback.title,
    eyebrow: typeof parsed.eyebrow === 'string' ? parsed.eyebrow : fallback.eyebrow,
    subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : fallback.subtitle,
    boxTone: isValidTapeTone(parsed.boxTone) ? parsed.boxTone : fallback.boxTone,
    ribbonTone: isValidTapeTone(parsed.ribbonTone) ? parsed.ribbonTone : fallback.ribbonTone,
    finalMessage:
      typeof parsed.finalMessage === 'string' ? parsed.finalMessage : fallback.finalMessage,
    senderName: typeof parsed.senderName === 'string' ? parsed.senderName : fallback.senderName,
    layers: layers.length > 0 ? layers : fallback.layers,
  };
}

export function saveGiftBoxConfig(storageId: string, config: SavedGiftBoxConfig): void {
  safeWriteJson(getGiftBoxConfigKey(storageId), config);
}

export function loadGiftBoxProgress(storageId: string): GiftBoxProgress {
  const parsed = safeReadJson<Partial<GiftBoxProgress>>(getGiftBoxProgressKey(storageId));
  const step =
    parsed?.step === 'wrapped' ||
    parsed?.step === 'untied' ||
    parsed?.step === 'open' ||
    parsed?.step === 'done'
      ? parsed.step
      : 'wrapped';
  return {
    step,
    revealedCount:
      typeof parsed?.revealedCount === 'number' && parsed.revealedCount >= 0
        ? parsed.revealedCount
        : 0,
  };
}

export function saveGiftBoxProgress(storageId: string, progress: GiftBoxProgress): void {
  safeWriteJson(getGiftBoxProgressKey(storageId), progress);
}
