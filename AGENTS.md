# AGENTS.md — working rules for AI agents on PROTOBEAR MK1

Stack: React 18 + TypeScript + Vite + Three.js (@react-three/fiber) + Tailwind.
Owner: @motebaya. The mascot is PROTOBEAR MK1, guardian of the Grid.

## Hard rules

1. **Always offline.** Zero runtime network requests. Fonts live in `src/assets/fonts/`
   (bundled, base-aware), all SFX are synthesized in `src/audio/miniAudio.ts`, all game and
   mascot art is procedural (pixel grids / canvas primitives). Never add a CDN link,
   external image, or runtime asset fetch.
2. **Nothing fake.** Every button, link, and control does something real. No decorative buttons.
3. **Never commit** `planning/` or `reports/` or `task.md` — they are gitignored internal artifacts.
4. **Commit your verified work.** Do not leave a dirty tree at the end of a task. Small,
   conventional commits (`feat:`, `fix:`, `chore:`, `ci:`, `docs:`) grouped by concern.
   The owner has explicitly authorized committing.
5. **Typecheck before every commit**: `npx tsc --noEmit` must pass. (`npm run lint` is
   broken — ESLint 9 needs a flat config; fixing it is optional, do not trust it.)
6. **Browser-verify** gameplay/UI changes (dev server + screenshots) before committing them.

## Design rules

- Palette discipline: void `#08090c`, charcoal `#12141a`, cyan `#3ef0ff`, amber `#ffb347`,
  hostile red `#ff5b5b`. Nothing else without good reason.
- Sections are "sectors" of the Grid (`// 0N — NAME` headers, `mx-auto max-w-7xl` layout —
  keep every section aligned to the same container).
- Content lives in `src/content/*` and `src/lib/constants.ts`, not inline in components.
- Respect `prefers-reduced-motion` and the `useAdaptiveQuality` tiers for anything animated
  or GPU-heavy. Audio defaults low-key, has a persisted mute, and never carries information
  alone (visual twin required).
- Games live in `src/games/*`, implement the `GameFactory` contract from
  `src/games/engine.ts`, and register in `src/content/games.ts` + the
  `FACTORIES` map in `src/components/arcade/GameOverlay.tsx`.
- Deploy target is GitHub Pages at `/protobearmk1/` — keep the build base-aware
  (see `vite.config.ts`; the CI workflow sets `GITHUB_PAGES=1`).
