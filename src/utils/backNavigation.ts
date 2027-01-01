import { useEffect, useRef } from 'react';

type BackHandler = () => boolean;

const handlers: BackHandler[] = [];
let listenerAttached = false;
let guardArmed = false;

function ensureHistoryGuard() {
  if (typeof window === 'undefined') return;
  if (guardArmed) return;
  try {
    window.history.pushState({ whiskerNavGuard: true }, '');
    guardArmed = true;
  } catch {
    // Ignore history API restrictions in sandboxed frames
  }
}

function handlePopState() {
  guardArmed = false;
  // Walk handlers from most-recently mounted (innermost screen) outwards
  for (let i = handlers.length - 1; i >= 0; i -= 1) {
    const handled = handlers[i]();
    if (handled) {
      ensureHistoryGuard();
      return;
    }
  }
}

function attachGlobalListener() {
  if (typeof window === 'undefined' || listenerAttached) return;
  window.addEventListener('popstate', handlePopState);
  listenerAttached = true;
}

/**
 * Registers a back handler for browser / Android hardware back presses.
 * Return `true` from `handler` when the back action was consumed internally
 * (e.g. stepping back one card/question/scene or returning to the previous app view).
 */
export function useBackHandler(handler: BackHandler, active = true): void {
  const ref = useRef<BackHandler>(handler);
  ref.current = handler;

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    attachGlobalListener();
    ensureHistoryGuard();
    const wrapper: BackHandler = () => ref.current();
    handlers.push(wrapper);
    return () => {
      const idx = handlers.lastIndexOf(wrapper);
      if (idx >= 0) {
        handlers.splice(idx, 1);
      }
    };
  }, [active]);
}

/**
 * Call whenever the app pushes a new internal screen/view so browser/Android
 * back intercepts cleanly before exiting the SPA.
 */
export function armBrowserBackGuard(): void {
  if (typeof window === 'undefined') return;
  attachGlobalListener();
  ensureHistoryGuard();
}
