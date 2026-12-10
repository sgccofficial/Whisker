import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore/lite';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_EXPERIENCE, ExperienceConfig } from '../data/experienceContent';
import { compressImageDataUrl } from '../utils/imageCompress';

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const PAGE_LIMITS = {
  title: 120,
  friendLabel: 120,
  envelopeLabel: 120,
  openingLetter: 2000,
  scrapbookIntroKicker: 120,
  scrapbookIntroHeading: 240,
  mainReflection: 3000,
  secondNote: 1000,
  collageHeading: 240,
  hiddenFlowerNote: 300,
  hiddenEnvelopeNote: 600,
  endingText: 1500,
  endingSignOff: 200,
  photoSrc: 130000,
  photoCaption: 200,
  photoDateNote: 120,
  photoMemoryNote: 600,
} as const;

export const FEATURED_PAGE_ID = 'featured-for-you';
const LOCAL_PAGES_STORAGE_KEY = 'whisker_pages_collection_v1';
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export interface WhiskerPageRecord {
  id: string;
  title: string;
  config: ExperienceConfig;
  createdAtMs: number;
  updatedAtMs: number;
  source: 'featured' | 'local' | 'cloud';
  ownerId?: string;
}

interface StoredPhotoDoc {
  id: string;
  src: string;
  caption: string;
  dateNote: string;
  memoryNote: string;
}

const utf8Encoder = new TextEncoder();

function clampString(val: unknown, max: number): string {
  const str = String(val ?? '');
  if (str.length <= max && utf8Encoder.encode(str).length <= max) {
    return str;
  }
  let result = '';
  let byteLen = 0;
  for (const ch of str) {
    const chBytes = utf8Encoder.encode(ch).length;
    if (result.length + ch.length > max || byteLen + chBytes > max) {
      break;
    }
    result += ch;
    byteLen += chBytes;
  }
  return result;
}

export function generatePageId(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `wsk-${suffix}`;
}

export function getFeaturedPage(): WhiskerPageRecord {
  return {
    id: FEATURED_PAGE_ID,
    title: 'For you ♡',
    config: DEFAULT_EXPERIENCE,
    createdAtMs: 0,
    updatedAtMs: 0,
    source: 'featured',
  };
}

export function createFreshPageRecord(
  rawTitle: string,
  rawGreeting?: string
): WhiskerPageRecord {
  const title = clampString(rawTitle.trim() || 'Untitled page', PAGE_LIMITS.title);
  const friendLabel = clampString(
    rawGreeting?.trim() || 'Hey, you.',
    PAGE_LIMITS.friendLabel
  );
  const now = Date.now();

  const starterConfig: ExperienceConfig = {
    friendLabel,
    envelopeLabel: title,
    openingLetter:
      "Some things don't need a special occasion.\n\nSometimes you just want to put together a small page of memories and notes for someone who matters.",
    scrapbookIntroKicker: 'a few little frames',
    scrapbookIntroHeading: 'Tap any photograph to hold it a little closer.',
    mainReflection:
      "Write your favorite reflection here—what you appreciate about them, the small everyday things that make you laugh, and why you wanted to make this page.",
    secondNote:
      'Add a short side note about a memory, inside joke, or afternoon you never want to forget.',
    collageHeading: 'A few more snapshots.',
    hiddenFlowerNote: 'glad our paths crossed when they did.',
    hiddenEnvelopeNote: 'P.S. Add a secret little note tucked inside this envelope.',
    endingLines: [
      'Anyway...',
      "I'm really glad you're in my life.",
      'I wanted to make something a little different for you.',
      'I hope it made you smile.',
    ],
    endingSignOff: 'Made with care. ♡',
    photos: DEFAULT_EXPERIENCE.photos.map((photo, index) => ({
      ...photo,
      caption: `Memory ${index + 1}`,
      dateNote: 'Tap Personalize to add your own photo',
      memoryNote: 'Write the story behind this photograph.',
    })),
  };

  return {
    id: generatePageId(),
    title,
    config: starterConfig,
    createdAtMs: now,
    updatedAtMs: now,
    source: 'local',
  };
}

export function getSharedPageIdFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('p') ?? params.get('g');
    if (id && ID_PATTERN.test(id)) {
      return id;
    }
  } catch {
    // Ignore malformed URL params
  }
  return null;
}

export function buildShareablePageUrl(pageId: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?p=${encodeURIComponent(pageId)}`;
}

// --- Local storage helpers (instant offline/signed-out support) ---

export function loadLocalPages(): WhiskerPageRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_PAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed
      .filter(
        (item): item is WhiskerPageRecord =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as WhiskerPageRecord).id === 'string' &&
          Boolean((item as WhiskerPageRecord).config) &&
          (item as WhiskerPageRecord).source !== 'cloud' &&
          !(item as WhiskerPageRecord).ownerId
      )
      .map((item) => ({
        ...item,
        source: 'local' as const,
        ownerId: undefined,
        title: typeof item.title === 'string' && item.title.trim() ? item.title : 'Untitled page',
        config: normalizeConfig(item.config),
      }))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);

    // Prune any legacy account-owned cloud entries cached in localStorage
    if (cleaned.length !== parsed.length) {
      try {
        window.localStorage.setItem(LOCAL_PAGES_STORAGE_KEY, JSON.stringify(cleaned));
      } catch {
        // Ignore storage error
      }
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function upsertLocalPage(page: WhiskerPageRecord): WhiskerPageRecord[] {
  const localRecord: WhiskerPageRecord = {
    ...page,
    source: 'local',
    ownerId: undefined,
  };
  const existing = loadLocalPages().filter((p) => p.id !== localRecord.id);
  const next = [localRecord, ...existing].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  try {
    window.localStorage.setItem(LOCAL_PAGES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage quota exceeded — keep in memory
  }
  return next;
}

export function removeLocalPage(pageId: string): WhiskerPageRecord[] {
  const next = loadLocalPages().filter((p) => p.id !== pageId);
  try {
    window.localStorage.setItem(LOCAL_PAGES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
  return next;
}

function normalizeConfig(partial: Partial<ExperienceConfig>): ExperienceConfig {
  const rawPhotos = Array.isArray(partial.photos) ? partial.photos : [];
  const photos = DEFAULT_EXPERIENCE.photos.map((base, idx) => {
    const item = rawPhotos[idx];
    if (!item || typeof item !== 'object') return base;
    const savedSrc = typeof item.src === 'string' && item.src.length > 0 ? item.src : base.src;
    const safeSrc = savedSrc.startsWith('/src/assets/images/') ? base.src : savedSrc;
    return {
      ...base,
      ...item,
      id: base.id,
      src: safeSrc,
    };
  });

  return {
    ...DEFAULT_EXPERIENCE,
    ...partial,
    photos,
  };
}

// --- Firestore serialization & cloud sync ---

async function ensurePhotoFitsCloudLimit(src: string): Promise<string> {
  if (!src.startsWith('data:image/')) {
    return clampString(src, PAGE_LIMITS.photoSrc);
  }
  if (src.length <= 55000) return src;

  const passes: Array<[number, number]> = [
    [640, 0.68],
    [520, 0.6],
    [420, 0.52],
    [340, 0.45],
    [260, 0.38],
    [200, 0.32],
  ];
  let current = src;
  for (const [maxDim, quality] of passes) {
    current = await compressImageDataUrl(current, maxDim, quality);
    if (current.length <= 55000) return current;
  }
  return current.slice(0, PAGE_LIMITS.photoSrc);
}

async function serializePageFields(title: string, config: ExperienceConfig) {
  const photos: StoredPhotoDoc[] = [];
  const sourcePhotos = Array.isArray(config.photos) ? config.photos : DEFAULT_EXPERIENCE.photos;

  for (let i = 0; i < DEFAULT_EXPERIENCE.photos.length; i++) {
    const base = DEFAULT_EXPERIENCE.photos[i];
    const current = sourcePhotos[i] ?? base;
    const rawSrc =
      typeof current?.src === 'string' && current.src.length > 0 ? current.src : base.src;
    const safeSrc = await ensurePhotoFitsCloudLimit(rawSrc);
    photos.push({
      id: clampString(base.id, 64),
      src: safeSrc.length > 0 ? safeSrc : base.src,
      caption: clampString(current?.caption, PAGE_LIMITS.photoCaption),
      dateNote: clampString(current?.dateNote, PAGE_LIMITS.photoDateNote),
      memoryNote: clampString(current?.memoryNote, PAGE_LIMITS.photoMemoryNote),
    });
  }

  const endingTextRaw = Array.isArray(config.endingLines)
    ? config.endingLines.map((line) => String(line ?? '')).join('\n')
    : DEFAULT_EXPERIENCE.endingLines.join('\n');

  const safeTitle = clampString(title.trim() || config.envelopeLabel || 'Untitled page', PAGE_LIMITS.title);

  return {
    title: safeTitle.length > 0 ? safeTitle : 'Untitled page',
    friendLabel: clampString(config.friendLabel, PAGE_LIMITS.friendLabel),
    envelopeLabel: clampString(config.envelopeLabel, PAGE_LIMITS.envelopeLabel),
    openingLetter: clampString(config.openingLetter, PAGE_LIMITS.openingLetter),
    scrapbookIntroKicker: clampString(
      config.scrapbookIntroKicker,
      PAGE_LIMITS.scrapbookIntroKicker
    ),
    scrapbookIntroHeading: clampString(
      config.scrapbookIntroHeading,
      PAGE_LIMITS.scrapbookIntroHeading
    ),
    mainReflection: clampString(config.mainReflection, PAGE_LIMITS.mainReflection),
    secondNote: clampString(config.secondNote, PAGE_LIMITS.secondNote),
    collageHeading: clampString(config.collageHeading, PAGE_LIMITS.collageHeading),
    hiddenFlowerNote: clampString(config.hiddenFlowerNote, PAGE_LIMITS.hiddenFlowerNote),
    hiddenEnvelopeNote: clampString(config.hiddenEnvelopeNote, PAGE_LIMITS.hiddenEnvelopeNote),
    endingText: clampString(endingTextRaw, PAGE_LIMITS.endingText),
    endingSignOff: clampString(config.endingSignOff, PAGE_LIMITS.endingSignOff),
    photos,
  };
}

function hydratePageRecord(id: string, data: Record<string, unknown>): WhiskerPageRecord {
  const rawPhotos = Array.isArray(data.photos) ? data.photos : [];
  const photos = DEFAULT_EXPERIENCE.photos.map((base, idx) => {
    const item = rawPhotos[idx] as Partial<StoredPhotoDoc> | undefined;
    if (!item || typeof item !== 'object') return base;
    const src =
      typeof item.src === 'string' && item.src.length > 0 && !item.src.startsWith('/src/assets/images/')
        ? item.src
        : base.src;
    return {
      ...base,
      src,
      caption: typeof item.caption === 'string' ? item.caption : base.caption,
      dateNote: typeof item.dateNote === 'string' ? item.dateNote : base.dateNote,
      memoryNote: typeof item.memoryNote === 'string' ? item.memoryNote : base.memoryNote,
    };
  });

  const endingLines =
    typeof data.endingText === 'string'
      ? data.endingText.split('\n')
      : DEFAULT_EXPERIENCE.endingLines;

  const config: ExperienceConfig = {
    friendLabel:
      typeof data.friendLabel === 'string' ? data.friendLabel : DEFAULT_EXPERIENCE.friendLabel,
    envelopeLabel:
      typeof data.envelopeLabel === 'string'
        ? data.envelopeLabel
        : DEFAULT_EXPERIENCE.envelopeLabel,
    openingLetter:
      typeof data.openingLetter === 'string'
        ? data.openingLetter
        : DEFAULT_EXPERIENCE.openingLetter,
    scrapbookIntroKicker:
      typeof data.scrapbookIntroKicker === 'string'
        ? data.scrapbookIntroKicker
        : DEFAULT_EXPERIENCE.scrapbookIntroKicker,
    scrapbookIntroHeading:
      typeof data.scrapbookIntroHeading === 'string'
        ? data.scrapbookIntroHeading
        : DEFAULT_EXPERIENCE.scrapbookIntroHeading,
    mainReflection:
      typeof data.mainReflection === 'string'
        ? data.mainReflection
        : DEFAULT_EXPERIENCE.mainReflection,
    secondNote:
      typeof data.secondNote === 'string' ? data.secondNote : DEFAULT_EXPERIENCE.secondNote,
    collageHeading:
      typeof data.collageHeading === 'string'
        ? data.collageHeading
        : DEFAULT_EXPERIENCE.collageHeading,
    hiddenFlowerNote:
      typeof data.hiddenFlowerNote === 'string'
        ? data.hiddenFlowerNote
        : DEFAULT_EXPERIENCE.hiddenFlowerNote,
    hiddenEnvelopeNote:
      typeof data.hiddenEnvelopeNote === 'string'
        ? data.hiddenEnvelopeNote
        : DEFAULT_EXPERIENCE.hiddenEnvelopeNote,
    endingLines,
    endingSignOff:
      typeof data.endingSignOff === 'string'
        ? data.endingSignOff
        : DEFAULT_EXPERIENCE.endingSignOff,
    photos,
  };

  const createdTs = data.createdAt as { toMillis?: () => number } | undefined;
  const updatedTs = data.updatedAt as { toMillis?: () => number } | undefined;
  const updatedAtMs = updatedTs?.toMillis?.() ?? createdTs?.toMillis?.() ?? Date.now();
  const createdAtMs = createdTs?.toMillis?.() ?? updatedAtMs;

  const title =
    typeof data.title === 'string' && data.title.trim().length > 0
      ? data.title
      : config.envelopeLabel || 'Untitled page';

  return {
    id,
    title,
    config,
    createdAtMs,
    updatedAtMs,
    source: 'cloud',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
  };
}

let cloudWriteQueue: Promise<unknown> = Promise.resolve();

export async function listCloudPages(ownerUid: string): Promise<WhiskerPageRecord[]> {
  const path = 'gifts';
  try {
    if (auth.currentUser) {
      await auth.currentUser.getIdToken();
    }
    const q = query(collection(db, path), where('ownerId', '==', ownerUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => hydratePageRecord(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSharedPageById(pageId: string): Promise<WhiskerPageRecord | null> {
  if (!ID_PATTERN.test(pageId)) return null;
  const path = `gifts/${pageId}`;
  try {
    const snap = await getDoc(doc(db, 'gifts', pageId));
    if (!snap.exists()) return null;
    return hydratePageRecord(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function performSaveCloudPage(
  page: WhiskerPageRecord,
  ownerUid: string
): Promise<WhiskerPageRecord> {
  if (auth.currentUser) {
    await auth.currentUser.getIdToken();
  }
  const effectiveOwnerUid = auth.currentUser?.uid ?? ownerUid;
  const targetId =
    ID_PATTERN.test(page.id) && page.id !== FEATURED_PAGE_ID ? page.id : generatePageId();
  const path = `gifts/${targetId}`;
  const fields = await serializePageFields(page.title, page.config);

  let existingSnap;
  try {
    existingSnap = await getDoc(doc(db, 'gifts', targetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists() && existingSnap.data()?.ownerId === effectiveOwnerUid) {
    try {
      await updateDoc(doc(db, 'gifts', targetId), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const createId = existingSnap.exists() ? generatePageId() : targetId;
    const createPath = `gifts/${createId}`;
    try {
      await setDoc(doc(db, 'gifts', createId), {
        ownerId: effectiveOwnerUid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, createPath);
    }
    const now = Date.now();
    return {
      ...page,
      id: createId,
      title: fields.title,
      source: 'cloud',
      ownerId: effectiveOwnerUid,
      createdAtMs: page.createdAtMs || now,
      updatedAtMs: now,
    };
  }

  const now = Date.now();
  return {
    ...page,
    id: targetId,
    title: fields.title,
    source: 'cloud',
    ownerId: effectiveOwnerUid,
    updatedAtMs: now,
  };
}

export function saveCloudPage(
  page: WhiskerPageRecord,
  ownerUid: string
): Promise<WhiskerPageRecord> {
  const nextRun = cloudWriteQueue
    .catch(() => undefined)
    .then(() => performSaveCloudPage(page, ownerUid));
  cloudWriteQueue = nextRun;
  return nextRun;
}

async function performDeleteCloudPage(pageId: string): Promise<void> {
  if (!ID_PATTERN.test(pageId)) return;
  const user = auth.currentUser;
  if (!user) return;
  await user.getIdToken();

  const path = `gifts/${pageId}`;
  const ref = doc(db, 'gifts', pageId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  // Already deleted in cloud or owned by a different account — never send an unauthorized delete
  if (!existingSnap.exists() || existingSnap.data()?.ownerId !== user.uid) {
    return;
  }

  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function deleteCloudPage(pageId: string): Promise<void> {
  const nextRun = cloudWriteQueue
    .catch(() => undefined)
    .then(() => performDeleteCloudPage(pageId));
  cloudWriteQueue = nextRun;
  return nextRun;
}
