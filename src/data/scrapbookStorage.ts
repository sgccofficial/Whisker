import { isValidTapeTone } from './palettes';
import {
  OUR_MEMORIES_DEFAULT,
  ScrapbookMemoryPage,
  ScrapbookTemplate,
} from './scrapbooks';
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

export const SCRAPBOOK_INSTANCES_KEY = 'whisker_scrapbook_instances_v1';

export interface SavedScrapbookConfig {
  title: string;
  eyebrow: string;
  subtitle: string;
  closingNote: string;
  pages: ScrapbookMemoryPage[];
}

export interface ScrapbookProgress {
  currentPage: number;
  finished: boolean;
}

export const getScrapbookConfigKey = (id: string) => `whisker_scrapbook_cfg_${id}`;
export const getScrapbookProgressKey = (id: string) => `whisker_scrapbook_prog_${id}`;

export function buildDefaultScrapbook(
  tpl: ScrapbookTemplate = OUR_MEMORIES_DEFAULT
): SavedScrapbookConfig {
  return {
    title: tpl.title,
    eyebrow: tpl.eyebrow,
    subtitle: tpl.subtitle,
    closingNote: tpl.closingNote,
    pages: tpl.pages.map((p) => ({ ...p })),
  };
}

export function loadScrapbookInstances(): ExperienceInstanceRecord[] {
  return loadInstanceRegistry(SCRAPBOOK_INSTANCES_KEY);
}

export function createFreshScrapbookInstance(): string {
  const id = generateInstanceId('scrapbook-copy', 'our-memories');
  appendInstanceRecord(SCRAPBOOK_INSTANCES_KEY, {
    instanceId: id,
    templateId: 'our-memories',
    createdAt: Date.now(),
  });
  saveScrapbookConfig(id, buildDefaultScrapbook());
  saveScrapbookProgress(id, { currentPage: 0, finished: false });
  return id;
}

export function removeScrapbookInstance(id: string): void {
  removeInstanceRecord(SCRAPBOOK_INSTANCES_KEY, id);
  safeRemoveKey(getScrapbookConfigKey(id));
  safeRemoveKey(getScrapbookProgressKey(id));
}

export function loadScrapbookConfig(storageId = 'our-memories'): SavedScrapbookConfig {
  const fallback = buildDefaultScrapbook();
  const parsed = safeReadJson<Partial<SavedScrapbookConfig>>(getScrapbookConfigKey(storageId));
  if (!parsed) return fallback;

  const pages = Array.isArray(parsed.pages)
    ? (parsed.pages as unknown[])
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p, i) => ({
          id: typeof p.id === 'string' && p.id.trim() ? p.id : `mem-${i + 1}`,
          dateLabel: typeof p.dateLabel === 'string' ? p.dateLabel : `Page ${i + 1}`,
          title: typeof p.title === 'string' ? p.title : 'Untitled memory',
          photoSrc: typeof p.photoSrc === 'string' ? p.photoSrc : '',
          photoAlt: typeof p.photoAlt === 'string' ? p.photoAlt : 'Scrapbook photo',
          caption: typeof p.caption === 'string' ? p.caption : '',
          marginNote: typeof p.marginNote === 'string' ? p.marginNote : '',
          tone: isValidTapeTone(p.tone) ? p.tone : 'cream',
        }))
    : fallback.pages;

  return {
    title: typeof parsed.title === 'string' ? parsed.title : fallback.title,
    eyebrow: typeof parsed.eyebrow === 'string' ? parsed.eyebrow : fallback.eyebrow,
    subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : fallback.subtitle,
    closingNote:
      typeof parsed.closingNote === 'string' ? parsed.closingNote : fallback.closingNote,
    pages: pages.length > 0 ? pages : fallback.pages,
  };
}

export function saveScrapbookConfig(storageId: string, config: SavedScrapbookConfig): void {
  safeWriteJson(getScrapbookConfigKey(storageId), config);
}

export function loadScrapbookProgress(storageId: string): ScrapbookProgress {
  const parsed = safeReadJson<Partial<ScrapbookProgress>>(getScrapbookProgressKey(storageId));
  return {
    currentPage:
      typeof parsed?.currentPage === 'number' && parsed.currentPage >= 0
        ? parsed.currentPage
        : 0,
    finished: Boolean(parsed?.finished),
  };
}

export function saveScrapbookProgress(storageId: string, progress: ScrapbookProgress): void {
  safeWriteJson(getScrapbookProgressKey(storageId), progress);
}
