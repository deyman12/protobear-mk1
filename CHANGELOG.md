# Changelog

All notable changes to PROTOBEAR MK1 are documented here.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versioning follows [SemVer](https://semver.org/).

## [1.1.0] — 2026-11-04

### Added
- **PROTOBEAR OS cold boot** — session-once opening sequence (typewriter OS log,
  living radar backdrop) ending at an ENTER THE GRID gate that unlocks the Web Audio
  context; ESC/Enter skips; reduced-motion renders a compact variant.
- **Achievement system** — five commendations with real triggers (cold boot, sim launch,
  variant inspection, theme change, returning visitor), persisted per browser, announced
  through a queued secure-channel toast.
- **Sentinel theming** — the selected SECTOR THEME is the single palette source: the
  Tailwind cyan/amber tokens read CSS variables (`--pb-cyan`, `--pb-amber`) overridden by
  the active theme, so the whole UI re-colors; picking a sentinel carries its home theme
  along; the canvas games read the same palette at mount.
- **VOID SWEEPER expansion** — 10 enemy archetypes with authored pixel sprites and
  distinct movement/fire patterns, 2 bosses every fifth wave (BROODKEEPER, SIEGEBREAKER)
  with HP bars, and 10 pickups with distinct glyphs and effects (tri-shot, overdrive,
  lance, seeker, sentries, tractor, tar pit, aegis, field kit, purge charge).
- **PURGE PROTOCOL threat levels** — CALM/STANDARD/OVERCLOCK ship 256/512/1024 unique
  payload signatures; pool size shown on the selector.
- **GRID COMMAND right-click menu** — SPAWN ARMY BEAR (90 tinted mini-bears), CHANGE VIEW
  backdrop dressing (WARFRONT tanks + jet flyby; CITADEL SKYLINE palace), persisted per
  browser.
- **Custom operative cursor** — exact dot + eased reticle ring that expands over
  interactive elements (desktop pointers only).
- **SCREEN STRESS easter egg** — repeated clicks crack the Archive viewport glass; it
  self-repairs after the abuse stops.
- **Draggable UI sheets** — mission stat cards and the archive dossier can be picked up
  and spring back.
- **Living boot backdrop** — starfield + rotating radar sweep behind the OS log.
- **WebGL context-loss watchdog** — context loss is contained (preventDefault +
  automatic restore), with a 3-second remount fallback, error-boundary remount path and
  `window.__pbGLFailures` diagnostics.
- **Soft contact shadow** grounding the backdrop character.
- **MIT License** and third-party attribution notes.

### Changed
- Games restructured into per-game folders (`games/<name>/index.ts`); shared modules stay
  at `games/` level.
- Lint tooling repaired — ESLint 9 flat config (TypeScript + react-hooks); `npm run lint`
  is now part of the pre-commit gate.
- VOID SWEEPER starts at pace (195 px/s) with an opening three-drone flight; PURGE
  PROTOCOL rewards updated; overcharge pity-drop added.
- Docs fully re-synced: games guide (all five sims), architecture (new systems + Mermaid
  diagrams), visual system (cursor, theming model), FAQ.

### Fixed
- Achievement toast never dismissed (queue effect cancelled its own dismiss timer).
- VOID SWEEPER player jet invisible (sprite grid used chars the shared builder didn't
  map — only the flame rendered).
- VOID SWEEPER jet scale built from a stale canvas size — now rebuilds on resize.
- Holo panels drifted behind translucent DOM cards — pushed wide/high.
- Mobile HUD ticker collided with the secure-channel tag.
- Sector theme palette previously didn't apply to UI text (theme now the single source).

### Removed
- GSAP (unused since round 1).

## [1.0.0] — 2026-11-03

### Added
- Initial release: cinematic 3D hero scene with the procedural PROTOBEAR MK1 character,
  scroll-choreographed camera, atmosphere/particle shaders, holographic panels,
  Mission Control / Threat Intelligence / Character Profile sectors, animated HUD,
  offline-first architecture (vendored fonts, zero runtime requests), GitHub Pages
  deployment workflow, public documentation set.
