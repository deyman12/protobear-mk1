import { useEffect, useRef } from "react";
import { achievementStore } from "@/state/achievements";
import { announce, useAnnouncement } from "@/state/announcer";

/**
 * The site's single polite live region (audit A11Y-001).
 *
 * Fed by two sources: achievement unlocks (subscribed here so every unlock is
 * announced exactly once, wherever it came from) and explicit `announce()`
 * calls from terminal / settings. Renders visually hidden, always mounted.
 */
export function LiveRegion() {
  const text = useAnnouncement();
  const seen = useRef<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const latest = achievementStore.getLatest();
      if (!latest || seen.current === latest.id) return;
      seen.current = latest.id;
      announce(`Achievement unlocked: ${latest.name}. ${latest.hint}.`);
    };
    sync();
    return achievementStore.subscribe(sync);
  }, []);

  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {text}
    </div>
  );
}
