export interface ExperienceInstanceRecord {
  instanceId: string;
  templateId: string;
  createdAt: number;
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

export function safeReadJson<T>(key: string): T | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function safeWriteJson<T>(key: string, value: T): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or restricted storage errors
  }
}

export function safeRemoveKey(key: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

export function generateInstanceId(prefix: string, templateId: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${templateId}-${Date.now().toString(36)}-${rand}`;
}

export function loadInstanceRegistry(registryKey: string): ExperienceInstanceRecord[] {
  const parsed = safeReadJson<unknown>(registryKey);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is ExperienceInstanceRecord =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as ExperienceInstanceRecord).instanceId === 'string' &&
      typeof (item as ExperienceInstanceRecord).templateId === 'string' &&
      typeof (item as ExperienceInstanceRecord).createdAt === 'number'
  );
}

export function appendInstanceRecord(
  registryKey: string,
  record: ExperienceInstanceRecord
): void {
  const existing = loadInstanceRegistry(registryKey).filter(
    (entry) => entry.instanceId !== record.instanceId
  );
  safeWriteJson(registryKey, [record, ...existing]);
}

export function removeInstanceRecord(registryKey: string, instanceId: string): void {
  const next = loadInstanceRegistry(registryKey).filter(
    (entry) => entry.instanceId !== instanceId
  );
  safeWriteJson(registryKey, next);
}

export function moveItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
