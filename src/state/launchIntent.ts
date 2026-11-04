/**
 * Deep-launch intent — lets any surface (threat intel, command deck) request
 * a specific sim even before the arcade window mounts: the intent is stored
 * and consumed by the Arcade on mount (or immediately via the live event).
 */
let pending: string | null = null;

export const launchIntent = {
  set(id: string) {
    pending = id;
  },
  consume(): string | null {
    const p = pending;
    pending = null;
    return p;
  },
};
