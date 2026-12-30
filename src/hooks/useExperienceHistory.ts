import { useCallback, useEffect, useRef, useState } from 'react';

export interface HistoryUpdateOptions {
  /**
   * Optional grouping key so consecutive keystrokes to the same field
   * within the transaction window collapse into one undoable step.
   */
  groupKey?: string;
}

interface ActiveGroup {
  key: string;
  lastAt: number;
}

interface HistoryEntry<T> {
  past: T[];
  present: T;
  future: T[];
  activeGroup: ActiveGroup | null;
}

const MAX_HISTORY_ENTRIES = 60;
const GROUP_COALESCE_MS = 1400;

/**
 * Isolated per-experience in-memory history stacks keyed by experience ID.
 * Keeps creator undo/redo completely separate between Best Friend Card and each deck,
 * and never exposes or shares history with read-only recipient views.
 */
const experienceHistoryStore = new Map<string, HistoryEntry<unknown>>();

function cloneValue<T>(value: T): T {
  try {
    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }
  } catch {
    // Fall back to JSON clone below
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

function snapshotsEqual<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function resolveInitialEntry<T>(
  experienceKey: string,
  initialValue: T,
  enabled: boolean
): HistoryEntry<T> {
  if (!enabled) {
    return {
      past: [],
      present: cloneValue(initialValue),
      future: [],
      activeGroup: null,
    };
  }

  const existing = experienceHistoryStore.get(experienceKey) as
    | HistoryEntry<T>
    | undefined;

  if (existing && snapshotsEqual(existing.present, initialValue)) {
    return {
      past: existing.past.map(cloneValue),
      present: cloneValue(existing.present),
      future: existing.future.map(cloneValue),
      activeGroup: null,
    };
  }

  const fresh: HistoryEntry<T> = {
    past: [],
    present: cloneValue(initialValue),
    future: [],
    activeGroup: null,
  };
  experienceHistoryStore.set(experienceKey, fresh as HistoryEntry<unknown>);
  return fresh;
}

export interface UseExperienceHistoryResult<T> {
  state: T;
  canUndo: boolean;
  canRedo: boolean;
  updateState: (
    updater: T | ((prev: T) => T),
    options?: HistoryUpdateOptions
  ) => void;
  undo: () => T | null;
  redo: () => T | null;
  commitGroup: () => void;
  resetHistory: (nextInitial: T) => void;
  replacePresentInPlace: (updater: (prev: T) => T) => void;
}

export function useExperienceHistory<T>(
  experienceKey: string,
  initialState: T,
  options?: {
    enabled?: boolean;
    onPersist?: (nextState: T) => void;
  }
): UseExperienceHistoryResult<T> {
  const enabled = options?.enabled ?? true;
  const onPersistRef = useRef(options?.onPersist);
  onPersistRef.current = options?.onPersist;

  const [entry, setEntry] = useState<HistoryEntry<T>>(() =>
    resolveInitialEntry(experienceKey, initialState, enabled)
  );

  // Keep a synchronous ref so rapid updates, undo/redo, and callbacks never see stale snapshots
  const entryRef = useRef<HistoryEntry<T>>(entry);
  entryRef.current = entry;

  const activeKeyRef = useRef<string>(experienceKey);
  const initialRef = useRef<T>(initialState);
  initialRef.current = initialState;

  useEffect(() => {
    if (activeKeyRef.current !== experienceKey) {
      activeKeyRef.current = experienceKey;
      const nextEntry = resolveInitialEntry(
        experienceKey,
        initialRef.current,
        enabled
      );
      entryRef.current = nextEntry;
      setEntry(nextEntry);
    }
  }, [experienceKey, enabled]);

  const commitEntry = useCallback(
    (next: HistoryEntry<T>, syncKey: string) => {
      entryRef.current = next;
      setEntry(next);
      if (enabled) {
        experienceHistoryStore.set(syncKey, next as HistoryEntry<unknown>);
      }
    },
    [enabled]
  );

  const commitGroup = useCallback(() => {
    const current = entryRef.current;
    if (!current.activeGroup) return;
    const next: HistoryEntry<T> = { ...current, activeGroup: null };
    commitEntry(next, experienceKey);
  }, [commitEntry, experienceKey]);

  const updateState = useCallback(
    (updater: T | ((prev: T) => T), updateOpts?: HistoryUpdateOptions) => {
      const current = entryRef.current;
      const prevState = current.present;
      const rawNext =
        typeof updater === 'function'
          ? (updater as (prev: T) => T)(prevState)
          : updater;

      if (!enabled) {
        const nextEntry: HistoryEntry<T> = {
          past: [],
          present: cloneValue(rawNext),
          future: [],
          activeGroup: null,
        };
        entryRef.current = nextEntry;
        setEntry(nextEntry);
        return;
      }

      if (snapshotsEqual(prevState, rawNext)) {
        return;
      }

      const nextState = cloneValue(rawNext);
      const now = Date.now();
      const groupKey = updateOpts?.groupKey;
      const canCoalesce = Boolean(
        groupKey &&
          current.activeGroup &&
          current.activeGroup.key === groupKey &&
          now - current.activeGroup.lastAt < GROUP_COALESCE_MS &&
          current.past.length > 0
      );

      let nextEntry: HistoryEntry<T>;
      if (canCoalesce && groupKey) {
        nextEntry = {
          past: current.past,
          present: nextState,
          future: [],
          activeGroup: { key: groupKey, lastAt: now },
        };
      } else {
        const nextPast = [...current.past, cloneValue(prevState)];
        if (nextPast.length > MAX_HISTORY_ENTRIES) {
          nextPast.splice(0, nextPast.length - MAX_HISTORY_ENTRIES);
        }
        nextEntry = {
          past: nextPast,
          present: nextState,
          future: [],
          activeGroup: groupKey ? { key: groupKey, lastAt: now } : null,
        };
      }

      commitEntry(nextEntry, experienceKey);
      onPersistRef.current?.(nextState);
    },
    [commitEntry, enabled, experienceKey]
  );

  const undo = useCallback((): T | null => {
    if (!enabled) return null;
    const current = entryRef.current;
    if (current.past.length === 0) return null;

    const previousState = cloneValue(current.past[current.past.length - 1]);
    const nextPast = current.past.slice(0, -1);
    const nextFuture = [...current.future, cloneValue(current.present)];
    if (nextFuture.length > MAX_HISTORY_ENTRIES) {
      nextFuture.splice(0, nextFuture.length - MAX_HISTORY_ENTRIES);
    }

    const nextEntry: HistoryEntry<T> = {
      past: nextPast,
      present: previousState,
      future: nextFuture,
      activeGroup: null,
    };

    commitEntry(nextEntry, experienceKey);
    onPersistRef.current?.(previousState);
    return previousState;
  }, [commitEntry, enabled, experienceKey]);

  const redo = useCallback((): T | null => {
    if (!enabled) return null;
    const current = entryRef.current;
    if (current.future.length === 0) return null;

    const restoredState = cloneValue(current.future[current.future.length - 1]);
    const nextFuture = current.future.slice(0, -1);
    const nextPast = [...current.past, cloneValue(current.present)];
    if (nextPast.length > MAX_HISTORY_ENTRIES) {
      nextPast.splice(0, nextPast.length - MAX_HISTORY_ENTRIES);
    }

    const nextEntry: HistoryEntry<T> = {
      past: nextPast,
      present: restoredState,
      future: nextFuture,
      activeGroup: null,
    };

    commitEntry(nextEntry, experienceKey);
    onPersistRef.current?.(restoredState);
    return restoredState;
  }, [commitEntry, enabled, experienceKey]);

  const resetHistory = useCallback(
    (nextInitial: T) => {
      const fresh: HistoryEntry<T> = {
        past: [],
        present: cloneValue(nextInitial),
        future: [],
        activeGroup: null,
      };
      commitEntry(fresh, experienceKey);
    },
    [commitEntry, experienceKey]
  );

  const replacePresentInPlace = useCallback(
    (updater: (prev: T) => T) => {
      const current = entryRef.current;
      const updated = cloneValue(updater(current.present));
      const nextEntry: HistoryEntry<T> = {
        ...current,
        present: updated,
      };
      commitEntry(nextEntry, experienceKey);
    },
    [commitEntry, experienceKey]
  );

  return {
    state: entry.present,
    canUndo: enabled && entry.past.length > 0,
    canRedo: enabled && entry.future.length > 0,
    updateState,
    undo,
    redo,
    commitGroup,
    resetHistory,
    replacePresentInPlace,
  };
}
