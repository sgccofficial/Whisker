import { LocalCreationItem, loadLocalCreations } from '../data/localCreations';
import { safeReadJson, safeWriteJson } from '../data/instanceStorage';
import {
  CloudCreationRecord,
  CreationExperienceType,
  createCreationId,
  upsertCreation,
} from './creationService';
import { uploadCreationDataUrl } from './storageService';

const MIGRATION_REGISTRY_KEY = 'whisker_migrated_local_ids_v1';
const MIGRATION_DISMISSED_KEY = 'whisker_migration_dismissed_v1';

export interface MigrationSummary {
  migratedCount: number;
  skippedCount: number;
  failedCount: number;
  uploadedImages: number;
  createdRecords: CloudCreationRecord[];
  errors: string[];
}

function getMigratedMap(uid: string): Record<string, string> {
  const all = safeReadJson<Record<string, Record<string, string>>>(MIGRATION_REGISTRY_KEY) ?? {};
  return all[uid] ?? {};
}

function recordMigrated(uid: string, localId: string, cloudId: string): void {
  const all = safeReadJson<Record<string, Record<string, string>>>(MIGRATION_REGISTRY_KEY) ?? {};
  all[uid] = { ...(all[uid] ?? {}), [localId]: cloudId };
  safeWriteJson(MIGRATION_REGISTRY_KEY, all);
}

export function hasHandledGuestMigration(uid: string): boolean {
  const all = safeReadJson<Record<string, boolean>>(MIGRATION_DISMISSED_KEY) ?? {};
  return Boolean(all[uid]);
}

export function markGuestMigrationHandled(uid: string): void {
  const all = safeReadJson<Record<string, boolean>>(MIGRATION_DISMISSED_KEY) ?? {};
  all[uid] = true;
  safeWriteJson(MIGRATION_DISMISSED_KEY, all);
}

export function clearUserMigrationRegistry(uid: string): void {
  const migrated = safeReadJson<Record<string, Record<string, string>>>(MIGRATION_REGISTRY_KEY) ?? {};
  delete migrated[uid];
  safeWriteJson(MIGRATION_REGISTRY_KEY, migrated);

  const dismissed = safeReadJson<Record<string, boolean>>(MIGRATION_DISMISSED_KEY) ?? {};
  delete dismissed[uid];
  safeWriteJson(MIGRATION_DISMISSED_KEY, dismissed);
}

export function getPendingLocalCreations(uid: string): LocalCreationItem[] {
  const all = loadLocalCreations();
  const migrated = getMigratedMap(uid);
  return all.filter((item) => !migrated[item.id]);
}

function resolveExperienceType(item: LocalCreationItem): CreationExperienceType {
  const kind = item.template.runtimeTarget?.kind;
  switch (kind) {
    case 'best-friend-card':
    case 'occasion-card':
    case 'deck':
    case 'quiz':
    case 'open-when':
    case 'letter-for-you':
    case 'scrapbook':
    case 'reasons':
    case 'gift-box':
      return kind;
    default:
      return 'deck';
  }
}

async function replaceEmbeddedDataUrls(
  creationId: string,
  node: unknown,
  counter: { uploaded: number }
): Promise<unknown> {
  if (typeof node === 'string' && node.startsWith('data:image/')) {
    counter.uploaded += 1;
    const ext = node.startsWith('data:image/png') ? 'png' : 'jpg';
    const result = await uploadCreationDataUrl(
      creationId,
      node,
      `migrated-${counter.uploaded}.${ext}`
    );
    return result.url;
  }
  if (Array.isArray(node)) {
    const out = [];
    for (const item of node) {
      out.push(await replaceEmbeddedDataUrls(creationId, item, counter));
    }
    return out;
  }
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      out[key] = await replaceEmbeddedDataUrls(creationId, val, counter);
    }
    return out;
  }
  return node;
}

/**
 * Safely migrates locally saved Whisker creations into the signed-in user's
 * Firestore account and uploads embedded base64 images to Firebase Storage.
 * Deduplicates per user UID and preserves all original localStorage entries.
 */
export async function migrateLocalCreationsToCloud(
  uid: string,
  itemsToMigrate?: LocalCreationItem[]
): Promise<MigrationSummary> {
  const migratedMap = getMigratedMap(uid);
  const candidates = itemsToMigrate ?? loadLocalCreations();
  const summary: MigrationSummary = {
    migratedCount: 0,
    skippedCount: 0,
    failedCount: 0,
    uploadedImages: 0,
    createdRecords: [],
    errors: [],
  };

  for (let i = 0; i < candidates.length; i += 1) {
    const item = candidates[i];
    if (migratedMap[item.id]) {
      summary.skippedCount += 1;
      continue;
    }

    try {
      const rawJson = window.localStorage.getItem(item.storageKey);
      if (!rawJson) {
        summary.skippedCount += 1;
        continue;
      }

      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const creationId = createCreationId(item.template.id);
      const imgCounter = { uploaded: 0 };
      const contentWithUrls = (await replaceEmbeddedDataUrls(
        creationId,
        parsed,
        imgCounter
      )) as Record<string, unknown>;

      const savedRecord = await upsertCreation({
        id: creationId,
        experienceType: resolveExperienceType(item),
        templateId: item.template.id,
        title: item.title,
        content: contentWithUrls,
        order: i,
        published: false,
        shareId: '',
        isNew: true,
      });

      // Only record as migrated once Firestore confirms the write succeeded.
      // Original localStorage entry is intentionally preserved.
      recordMigrated(uid, item.id, savedRecord.id);
      summary.migratedCount += 1;
      summary.uploadedImages += imgCounter.uploaded;
      summary.createdRecords.push(savedRecord);
    } catch (err) {
      summary.failedCount += 1;
      const message = err instanceof Error ? err.message : String(err);
      summary.errors.push(`${item.title}: ${message}`);
    }
  }

  return summary;
}
