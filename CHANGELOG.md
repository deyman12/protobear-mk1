# Changelog

All notable changes to PROTOBEAR MK1 are documented here.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versioning follows [SemVer](https://semver.org/).

## [Unreleased]

- **Release-audit fixes (2026-11-23)** — the boot no longer traps reduced-motion
  visitors at 0% (readiness came from the typewriter it deliberately skips), the boot
  and fullscreen-sim dialogs now keep Tab inside themselves, the sim canvas has an
  accessible name, and `DecodeText` exposes the real heading to assistive technology
  instead of the scramble. SIM OPERATOR is no longer minted by opening any desktop app —
  it belongs to a real sim LAUNCH. `DEPLOY TO SIM` on the Command Deck and the terminal's
  `deploy` command now deep-launch the mission's sim through the shared launch intent
  (before, the terminal command silently did nothing in OS mode).
- **Content-Security-Policy** — the production build injects a meta CSP
  (`default-src 'self'`, `connect-src 'self'`, `object-src 'none'`, with
  `'wasm-unsafe-eval'` only for the GLTF loader's bundled Draco decoder), so the
  zero-network promise is enforced by the browser. Build-only, so Vite HMR still works in
  dev; verified with 0 CSP violations on the Pages subpath.
- **No placeholder boxes left in the sims** — PACKET STORM's player cannon was a glowing
  rectangle; it is now a mounted turret (bolted static mount, chamfered heat-sink housing
  with vents, tapered barrel with muzzle brake and bore glow) that swings with the aim, and
  its tracer and muzzle flash start at the real muzzle. The aim reticle is an open ring with
  four ticks instead of a hollow square, standard packets are jagged corruption shards with a
  data core and detached fragments instead of clean rhombi, and the tank's square inlay is
  now a hex plating ring with rivets. FIREWALL ROUTING's servers became rack chassis (vents,
  status LEDs, feet) and its tile junctions round couplers; GRIDRUNNER's debris fragments are
  torn triangles rather than squares. Gate walls, HP bars and integrity pips stay rectangular
  because they are level geometry and HUD chrome, not entities.
- **Sentinel art pass (v3)** — the four guardians are rebuilt as rigid-part
  characters (`tools/blender/build_bear_v3.py`): every body part is its own clean manifold
  mesh parented 100 % to one bone, armour is a normal-offset shell of the part it covers,
  and the face is bear anatomy (ellipsoid skull, projecting snout, nose at the tip, a
  narrow visor slit) instead of a box with decals. Each variant now reads at a glance:
  WARBEAR (comm mast + pack, AK-CYBER), FROST (swept cryo radiator, katana), SHADOW
  (crossed sabers with hilts + back sheaths, lighter armour than fur), TITAN (exo shoulder
  blocks + spinal ridge, two-faced hammer). Claws, a chest stripe from the pixel sprite,
  utility belt/pouches, knee pads and emissive soles carry the sprite's read into 3D; a
  belt/mantle torus bug that left floating chips at the hips is gone. The GLBs keep the
  runtime contract (24 joints incl. `head`/`upArmR`/`foreArmR`, `MK1_Idle`, eye and ear
  meshes for the life layer, 2.0 m tall, feet on z=0) and stay under 1 MB each. Studio
  previews in `assets3d/v3/previews/` are re-rendered from the new sources.
- **Weekly contract** — a retention loop above the daily directive. Each ISO week
  (Monday–Sunday UTC) asks for three real behaviours: clear the daily directive on three
  days, fly three different sims, and finish ten runs. Progress is derived from actions
  the arcade already performs and shown as a seven-day strip plus three clause rails in
  the arcade's directive card; meeting all three pays 300 XP, 8 treats, 60 bond and the
  CONTRACTOR commendation, exactly once per week. Unfinished weeks are replaced, never
  penalised, and a corrupt or stale blob degrades to an empty week. Week math lives in
  `src/lib/week.ts`, state in `src/state/contract.ts` (7 new tests).
- **Toolchain** — Vite 8 (Rolldown) with `@vitejs/plugin-react` 6, Vitest 5 and ESLint 10
  (`@eslint/js` aligned to it, `typescript-eslint` 8.73). `npm audit` reports 0
  vulnerabilities, down from 13 (2 critical, 1 high) in the dev toolchain. The bundle
  groups are declared with Rolldown's `codeSplitting` since `manualChunks` no longer
  accepts an object map, and `react-hooks` keeps the two rules the project enforced
  before (the React Compiler rules flag deliberate imperative three.js code).
- **Storage hardening tests** — 18 new tests seed corrupt JSON, wrong-typed fields,
  unknown ids and duplicate grants into every persisted store (progress, mastery, daily,
  manual, achievements, bestiary, companion, cursor, high scores), reset the module
  registry and assert the store degrades to defaults instead of failing at boot. A
  mangled high score now reads as `0` rather than `NaN`.
- **Coverage ratchet** — `npm run test:coverage` (v8) counts `src/state`, `src/lib` and
  `src/content`, prints a summary and enforces a floor (60 % lines/statements/branches,
  40 % functions). CI runs the coverage variant instead of plain `npm test`.
- **Interruption safety** — every sim can be paused. **P** (or the header button) freezes
  the run, **ESC pauses then exits**, and leaving the tab pauses automatically. Pause is
  engine-level state, not a remount: a held run resumes exactly where it stopped. Fixes
  WCAG 2.2.2 for all five sims.
- **Sim mastery ladder** — CLEARED / ADEPT / ELITE per sim, requiring both completed runs
  and a real score threshold, paid once per tier (60 / 150 / 400 XP). Three pips on each
  cabinet and in the service record; ELITE unlocks a commendation.
- **Field Manual** — a new OS app (and scroll page sector) with twelve dossiers on the
  Grid, sentinels, sectors, hostiles and protocols. First read of each pays 10 XP; all
  twelve unlock ARCHIVIST. Content lives in `src/content/manual.ts`.
- **Accessibility pass** — informational text raised to ≥ 4.5:1 across the UI (labels at
  white/55–65 instead of /10–/45), 8–9 px type raised to 10 px, a global `:focus-visible`
  ring, a root polite live region for unlocks/terminal/settings, 24 px window chrome
  targets, focus moved into the boot dialog, and `MotionConfig reducedMotion="user"` so
  Framer Motion honours the OS setting (the blanket CSS animation kill is gone; only
  decorative loops stop).
- **Performance** — the five sims and the game engine now load in their own chunk on
  launch (`React.lazy`); only WARBEAR's GLB is preloaded (other variants warm on
  archive hover/focus), cutting first-paint model bytes from ~2.0 MB to ~0.55 MB. The
  archive canvas renders on demand when off-screen, minimised or backgrounded, and the
  radar sweep is a CSS animation instead of a 60 fps `setState` loop.
- **Recovery** — the 3D error boundary can retry (two attempts) instead of staying dead;
  a failed backdrop falls back to a static aurora.
- **Keyboard parity** — FIREWALL ROUTING is fully playable with arrows + Space/Enter,
  with a visible tile cursor.
- **CI** — the Pages workflow now runs `npm run lint` and `npm test` before building.
- **Repository hygiene** — Blender `.blend1` autosaves are ignored and untracked, the v3
  GLB export writes to `src/assets/models`, and the duplicate copies are gone.
- **Docs** — README no longer claims the art is entirely procedural; `reports/` is
  labelled internal.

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
- HUD chrome no longer prints over the nav: `◈ OPTICAL FEED // LIVE ◈` moved from 16 px
  to the HUD's second row, removing a measured 39–61 × 5 px text collision with the
  PROFILE / ARCADE / ARCHIVE links at ≥1280 px.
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
