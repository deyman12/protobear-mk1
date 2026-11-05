# Changelog

All notable changes to PROTOBEAR MK1 are documented here.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versioning follows [SemVer](https://semver.org/).

## [Unreleased]

- **Game asset & attack-effect pass** — PACKET STORM's packets are no longer anonymous
  squares: standard = glitch rhombus with a data core, fast = velocity-oriented dart with
  a thruster, tank = armored hexagon with HP pips; kills/core hits detonate with additive
  shockwave rings, the turret flashes per shot and sparks at the beam impact. GRIDRUNNER
  deaths burst into glowing debris + shockwaves and gates carry hazard chevrons. PURGE
  PROTOCOL purges detonate (bonus amber ring on combo x4+). VOID SWEEPER explosions emit
  shockwaves, bigger for bosses.
- **Companion bond system** — the pixel mascot is now a companion: click to greet
  (bond, capped 3/day), feed treats earned from gameplay (sims, missions, bosses,
  medals — never time-gated, nothing decays), and watch the bond level unlock real
  cosmetic gear the sprite wears (amber bandana → grid headset → ember scarf → gold
  service tag → MK2 proto-visor). Companion card shows the bond bar, treats, gear
  locker; GRID COMMAND gains GIVE MK1 A TREAT.
- **Threat-intel counter-play** — every threat linked to a mission shows its OP
  (sim, recommended sentinel, reward) with a DEPLOY COUNTERMEASURE button that
  deep-launches the sim (race-free launch intent), and flips to NEUTRALIZED BY YOU
  once cleared.
- **OS affordances** — desktop icon badges (daily pending / active mission), taskbar
  VIEW cycle exposing the warfront/citadel dressing outside the right-click menu.
- **PROTOBEAR OS desktop** — the structural §4 evolution: after the cold boot the site
  is now a windowed OS over the same 3D world. The seven sections became desktop apps
  (draggable, focusable, minimizable, maximizable windows with z-order), plus desktop
  icons, a hero identity widget, and a taskbar (window chips, SND/MUS toggles, UTC
  clock). The classic scroll page is a persisted escape hatch (`⇄ SCROLL` in the
  taskbar, `[ OS ]` in the nav to return). Under 820px, windows open maximized.
- **Per-sim music stems** — a 16-step lookahead sequencer in `miniAudio` plays a distinct
  procedural pattern per arcade sim (key, tempo, bass/arp/hat/pad); persisted music
  preference with a `[MUS ON/OFF]` nav toggle; master mute now restores ambience beds and
  the music stem on unmute; victory fanfare and boss-intro cues added.
- **Score → XP** — each sim's best run per session converts at 10 score → 1 XP (capped
  300 per improvement); closes the gap where the progression store had no score source.
- **Service record** — the Archive section now carries a SERVICE RECORD panel (clearance
  bar from real XP, per-sim medal table, commendation roster) and a HOSTILE INDEX panel.
- **Commendation medals** — BRONZE/SILVER/GOLD per sim computed from persisted high
  scores, with next-threshold hints.
- **Hostile index (bestiary discovery)** — confirmed VOID SWEEPER kills unlock signature
  intel (pixel sprite, pattern, HP/score) in the Archive; XENOLOGIST commendation at 6
  cataloged signatures.
- **Daily directive** — deterministic per UTC date (FNV-1a + mulberry32), sim + tier +
  target + 60/90/130 XP; one grant per UTC day; strip shows the UTC reset countdown;
  DAILY OPERATIVE commendation.
- **Operative service card** — locally rendered 1000×620 canvas share card (pixel-bear
  portrait, clearance, missions, medals, records) with PNG download.
- **Core-system tests** — vitest 2.x with 29 tests over clearance thresholds, XP
  anti-farm rules, daily determinism/UTC boundaries, the sweeper spawn pool and medal
  tiers (`npm test`).

- **VOID SWEEPER drop readability** — pickups render as plated capsules (dark rounded
  plate, colored border + glyph) with a gentle pulse; collecting one flashes its name
  in the banner and emits a colored pickup ring, so you always know what you grabbed.
- **OS QA pass** — Escape now MINIMIZES the focused window (recoverable from the
  taskbar) instead of closing it outright; maximized windows carry their z-index
  (desktop icons no longer bleed through on phones); the hero identity widget is
  desktop-only (it collided with the centered bear under 820px).
### Fixed
### Changed
- MISSION CLEAR/DAILY OPERATIVE commendations wired to their real grant events; the
  mission-complete toast now lists score XP and mission/daily rewards together.
- **Command Deck rebuilt for real** — the OS windows exposed that synthetic "LIVE"
  counters had survived the earlier rewrite; the deck now leads with genuine state
  (sentinel, clearance/XP, active mission with DEPLOY into the arcade app, daily
  directive, real records) and demotes world stats to a labeled lore strip.
- OS windows no longer carry scroll-page furniture (page headers, decode headlines);
  the HUD ticker/counter layer is scroll-shell only; the hero widget yields to windows.

## [1.1.0] — 2026-11-04

- **Authored character pipeline (Blender 5.2)** — the brief's §5 blocker is cleared:
  tools/blender holds a 7-point capability self-test and a parametric per-variant
  generator (volume-skeleton anatomy unified by voxel remesh, hard-surface armor kit
  with emissive accents, per-variant weapons, 16-bone rig, baked 6s idle loop). All
  four Sentinel GLBs (~600-730 KB) are bundled and render in both canvases via
  skeleton-safe clones with the idle animation (paused under reduced-motion); the
  procedural build remains as the load fallback. Sources (.blend), exports (GLB) and
  verification previews live in assets3d/.
- **SETTINGS app** — the audio-bus architecture as the OS's 8th app: independent
  master / SFX / music / ambience levels, live-applied and persisted, plus SOUND and
  STEMS toggles.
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

- **Character v3 — full re-work under the blender-agent-skills system** — rigid-part
  architecture: every body part a clean manifold mesh rigidly bone-parented (the
  rigging skill's prop rule), armor as normal-offset shell duplicates of the parts
  (clothing technique), face with recessed emissive eyes + brow visor + muzzle/nose/
  mouth. Passes blender-asset-qa's game-profile gate with zero errors. All four
  Sentinels rebuilt, exported (~508-515 KB), verified live in both canvases.
- Initial release: cinematic 3D hero scene with the procedural PROTOBEAR MK1 character,
  scroll-choreographed camera, atmosphere/particle shaders, holographic panels,
  Mission Control / Threat Intelligence / Character Profile sectors, animated HUD,
  offline-first architecture (vendored fonts, zero runtime requests), GitHub Pages
  deployment workflow, public documentation set.
