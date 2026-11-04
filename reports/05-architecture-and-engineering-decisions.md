# 05 — Architecture & Engineering Decisions (rebuild mission)

## Decisions made this round

| Decision | Rationale | Rejected alternative |
|----------|-----------|---------------------|
| Sector theme = single palette source (CSS var triplets) | One axis drives scene + UI + games; sentinel picks carry their home theme | Two independent axes (sentinel UI + env scene) — split-brain coloring the owner flagged |
| Mission metrics via GameHud `metrics` record | Reuses the existing HUD diff pipeline; games stay decoupled from the mission system | Games importing the mission store directly — couples game code to progression |
| progress store separate from achievements store | XP/clearance mutate frequently (score-driven); achievements are append-only events | One mega-store — different write patterns |
| Command Deck replaces Mission Control's telemetry | Brief §8.3: real player state over synthetic counters | Keeping lore stats as "live" — the brief explicitly rejects it |
| DecodeText safety bail (setTimeout force-resolve) | rAF-stall environments froze headlines forever | rAF-only with retry — still stalls under occlusion |
| Terminal command mode instead of redesign-away | The OS fiction needs a real terminal; commands map to real store queries | Removing the terminal — loses the fiction's strongest touchpoint |

## Reconciliations

- **reports/ tracking**: the owner's earlier ignore convention conflicted with this
  mission's commit-the-reports directive. Reconciled: `reports/*.md` tracked,
  `reports/evidence/` + subdirs ignored. Legacy round reports (1–6) kept in place.
- **AGENTS.md** updated to match (lint rule, commit rules unchanged otherwise).

## New modules this round

- `state/progress.ts` — XP, clearance levels, mission completion (persisted).
- `content/missions.ts` — 5 mission definitions bridging threats → sims.
- `games/void-sweeper/{sprites,bestiary,items}.ts` — expanded content modules.
- `components/ui/{CustomCursor,GridCommands,BootSequence,AchievementToasts}.tsx`.
- `components/canvas/ViewDecor.tsx` — CHANGE VIEW dressing.

## Dependencies

- Added: none this round (cursor/menu/missions use existing React + framer-motion).
- Removed: GSAP (round 7).
