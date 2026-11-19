import { useSyncExternalStore } from "react";

/**
 * Screen-reader announcement channel.
 *
 * The site is a single page with a lot of state that changes without a route
 * change (unlocks, terminal replies, audio settings). Visual feedback alone is
 * silent to assistive technology (WCAG 4.1.3), so components call `announce()`
 * and one polite live region renders the text.
 *
 * Never announce per-frame values (scores while playing): it floods the
 * channel. Announce outcomes only.
 */

let message = "";
let seq = 0;
const listeners = new Set<() => void>();

export function announce(text: string) {
  if (!text) return;
  message = text;
  seq += 1;
  listeners.forEach((fn) => fn());
}

export const announcerStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => seq,
  getMessage: () => message,
};

/** Re-renders the live region with each new announcement. */
export function useAnnouncement(): string {
  useSyncExternalStore(announcerStore.subscribe, announcerStore.getSnapshot);
  return message;
}
