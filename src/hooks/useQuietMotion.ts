import { useSyncExternalStore } from 'react';

const key = 'shush:quiet-motion';
const change = 'shush:quiet-motion-change';
const media = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined;
export type MotionChoice = 'system' | 'reduced' | 'full';

function readChoice(): MotionChoice {
  try {
    const value = window.localStorage.getItem(key);
    return value === '1' ? 'reduced' : value === '0' ? 'full' : 'system';
  } catch { return 'system'; }
}

let choice: MotionChoice = typeof window === 'undefined' ? 'system' : readChoice();
export const isQuietMotion = () => choice === 'reduced' || (choice === 'system' && !!media?.matches);

export function chooseMotion(next: MotionChoice) {
  choice = next;
  try {
    if (next === 'system') localStorage.removeItem(key);
    else localStorage.setItem(key, next === 'reduced' ? '1' : '0');
  } catch { /* The preference still applies in this tab. */ }
  window.dispatchEvent(new Event(change));
}

function subscribe(notify: () => void) {
  const sync = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    choice = readChoice();
    notify();
  };
  window.addEventListener(change, notify);
  window.addEventListener('storage', sync);
  media?.addEventListener('change', notify);
  return () => {
    window.removeEventListener(change, notify);
    window.removeEventListener('storage', sync);
    media?.removeEventListener('change', notify);
  };
}

export const useQuietMotion = () => useSyncExternalStore(subscribe, isQuietMotion, () => false);
export const useMotionChoice = () => useSyncExternalStore<MotionChoice>(subscribe, () => choice, () => 'system');
