# Architecture

This document describes the architecture as it is implemented in the repository — not an
idealized version. File paths refer to `src/` unless noted.

## 1. Entry point and application shell

`main.tsx` mounts `<App />` into `#root` (React 18 `createRoot`, StrictMode).

`App.tsx` layers the experience:

```mermaid
flowchart TD
  A[MouseProvider] --> B[Fixed 3D backdrop - Experience]
  A --> C[HudOverlay - telemetry + ticker]
  A --> D[Nav - links + sound toggle]
  A --> E[PixelBearLayer - living mascot]
  A --> F[main - scrollable sectors]
  F --> G[Hero]
  F --> H[MissionControl]
  F --> I[ThreatIntelligence]
  F --> J[CharacterProfile]
  F --> K[Arcade + GameOverlay]
  F --> L[SentinelArchive]
  F --> M[FinalSection + Footer]
```

The 3D scene is a `position: fixed` layer behind the DOM; content scrolls above it. The
camera reacts to scroll progress, so the scene acts as a persistent cinematic backdrop.

## 2. Three.js / React Three Fiber scene

`components/canvas/Experience.tsx` owns the single WebGL canvas:

- DPR is clamped by `hooks/useAdaptiveQuality.ts` (`low | medium | high` from CPU cores,
  device memory, viewport width and `prefers-reduced-motion`).
- `frameloop` drops to `"demand"` when reduced motion is preferred.
- Tone mapping: ACES filmic. Fog and background color are declared here and then animated
  by `EnvironmentRig`.

Scene members and their responsibilities:

| Component | Responsibility |
|-----------|----------------|
| `EnvironmentRig.tsx` | Damps `scene.background`, `scene.fog` and light targets to the selected environment. |
| `Lights.tsx` | Ambient + hemisphere + breathing amber key (shadow-casting above `low`) + two point lights + floor rect light. Colors/intensities lerp toward the active environment. |
| `Atmosphere.tsx` | Inside-out sphere with a custom GLSL fresnel/gradient shader (`shaders/atmosphereShader.ts`). Uniforms lerp per environment. |
| `Protobear.tsx` | The procedural bear assembly. Consumes a `CharacterDefinition`; ref-driven idle animation in `useFrame`. |
| `weapons.tsx` | Weapon assemblies selected by the definition (`ak-cyber`, `energy-katana`, `dual-blades`, `titan-hammer`). |
| `HoloPanels.tsx` | Floating holographic panels (drei `Float` + `RoundedBox`), count gated by quality. |
| `CyberSymbols.tsx` | `Text3D` glyphs restricted to the typeface's real character set (0/1/λ); the typeface JSON is bundled via `?url` import. |
| `ViewDecor.tsx` | Optional CHANGE VIEW set dressing — WARFRONT (tanks + jet flyby) and CITADEL SKYLINE (walled palace, lit spires), mounted per the persisted view mode. |
| `ParticleField.tsx` | Instanced `Points` with a custom shader; 900 / 2 400 / 4 200 particles by quality. |
| `DebrisField.tsx` | Instanced tetrahedra (8 / 18 / 30 by quality). |
| `EnvironmentDecor.tsx` | Per-environment set dressing (ice shards / shadow arcs / forge pillars), mounted only for the active theme. |
| `CameraRig.tsx` | Six scroll waypoints; Y/Z + look-target damped per frame, constrained mouse parallax; pulls back on narrow viewports so the character stays framed on phones. |

Communication with the DOM happens without React re-renders: scroll progress and pointer
position live in refs (`useScrollProgress`, `useMouse`) that `useFrame` reads every frame.

**WebGL context-loss watchdog.** Browsers can drop a WebGL context under memory pressure.
`Experience.tsx` listens for `webglcontextlost` (preventDefault — three keeps its
resources) and `webglcontextrestored`; if the context is not restored within 3 seconds the
Canvas remounts with a fresh context (key bump), and the error boundary provides a second
remount path with `window.__pbGLFailures` / `__pbGLLastError` diagnostics.

## 2b. PROTOBEAR OS desktop shell

The site's primary shell (brief §4): after the cold boot the visitor lands on a
**desktop** over the same fixed 3D backdrop — no scroll page by default.

- `os/osStore.ts` — dependency-free window manager (`useSyncExternalStore`): open,
  focus, minimize, maximize, drag positions, z-order, staggered cascade; session-scoped.
- `os/apps.tsx` — the registry: nine apps (Command Deck, Threat Intel, MK1 Profile,
  Training Sims, Sentinel Archive, Field Manual, Terminal, Uplink, Settings) are rendered as app
  windows — mostly the *same* section components the scroll page uses, rescaled by the
  `.os-app` CSS overrides in `index.css`.
- `os/OSWindow.tsx` — window chrome: manual pointer-drag title bar (positions live in
  the store), focus-on-touch, min/max/close, Escape closes the focused window (suppressed
  while a fullscreen sim owns Escape).
- `os/OSDesktop.tsx` — desktop icons, the hero identity widget, and the taskbar
  (open-window chips, sound/music toggles, UTC clock, SCROLL toggle). The desktop lands
  with COMMAND DECK open. Under 820px wide, windows open maximized (single-app feel).
- Shell modes: `pbmk1:mode` persists `os` (default) or `scroll`; the scroll page is the
  classic escape hatch, and `[ OS ]` in the nav returns. Windows survive the round-trip.

## 3. State management

Deliberately dependency-free:

- **Refs for per-frame values** — scroll progress (`useScrollProgress`), pointer
  (`useMouse`), quality (`useAdaptiveQuality`), reduced motion (`useReducedMotion`).
- **Module store for selections** — `state/showcase.ts` exposes the active character,
  environment and view mode via `useSyncExternalStore`; both canvases (backdrop and
  showcase) subscribe without prop drilling. Selecting a sentinel carries its home sector
  theme along. Selections persist to `localStorage` and are validated against the catalogs.
- **Achievements store** — `state/achievements.ts` persists the unlocked set and
  announces new unlocks; `components/ui/AchievementToasts.tsx` renders the queue.
- **Progression stores** — `state/progress.ts` (XP, clearance, mission completion,
  best-run-per-session score XP), `state/daily.ts` (daily directive completion, one
  grant per UTC date) and `state/bestiary.ts` (signatures cataloged from confirmed
  sweeper kills). All `useSyncExternalStore` module stores persisting to `localStorage`.
- **Commendations** — `state/commendations.ts` computes medal tiers from persisted high
  scores (no extra persistence).
- **Custom events** — arcade high scores broadcast `pbmk1:hs` (see `games/engine.ts`);
  the arcade cabinets listen and re-read `localStorage`.
- **Context** — `useMouse` provides a normalized pointer to 3D components.

### Tests

`npm test` runs vitest (node environment) over the pure core systems: clearance
thresholds and XP anti-farm rules (`state/progress.test.ts`), daily-directive
determinism and UTC boundaries (`lib/daily.test.ts`), the sweeper spawn pool
(`games/void-sweeper/bestiary.test.ts`) and medal tiers
(`state/commendations.test.ts`).

## 4. Arcade engine

`games/engine.ts` is a dependency-free Canvas 2D engine:

- `startCanvasGame(canvas, factory, onHud)` wires a DPR-crisp resize observer, pointer and
  keyboard input, visibility-aware rAF loop with clamped delta time, screen shake, and a
  HUD callback (diffed by the React overlay to avoid per-frame renders).
- Games implement `GameFactory` → `{ tick(frame) }` and receive a `Frame`
  (canvas ctx, size, `dt`, key states, tap edges, pointer, typed characters, sfx, shake).
- High scores: `getHighScore` / `submitScore` (`localStorage`, `pbmk1:hs:<id>` keys) and a
  `pbmk1:hs` window event.
- Games live in per-game folders (`games/<name>/index.ts` — void-sweeper additionally
  splits into `sprites.ts`, `bestiary.ts` and `items.ts`) and are registered in
  `content/games.ts` (metadata) + the `FACTORIES` map in
  `components/arcade/GameOverlay.tsx`. `Arcade.tsx` renders the cabinet grid and mounts
  the fullscreen overlay (React portal, so it stacks above nav/HUD).
- The engine exposes a theme `palette` (primary/secondary/hostile) read from the sentinel
  CSS variables at mount, so canvas colors follow the sector theme.

```mermaid
sequenceDiagram
  participant U as User
  participant O as GameOverlay (React)
  participant E as engine loop (rAF)
  participant G as Game.tick
  U->>O: click LAUNCH SIM
  O->>E: startCanvasGame(canvas, factory, onHud)
  loop every frame
    E->>G: tick(Frame)
    G-->>O: onHud(partial GameHud) - only on change
  end
  U->>O: ESC / EXIT
  O->>E: cleanup (cancel rAF, remove listeners)
```

## 5. Audio

`audio/miniAudio.ts` is a zero-asset Web Audio synth:

- Lazily creates the `AudioContext` on the first pointer/key gesture (autoplay policy),
  routes through buses into a master gain with a compressor limiter.
- ~20 cues (UI blips, weapon, impacts, radar, mascot growl, boss-intro hit, victory
  fanfare…) defined as oscillator/noise recipes in one `play(cue, vol)` switch.
- **Environment ambience beds** — layered oscillator/noise voices cross-fading per sector
  theme (grid hum / frost wind / stealth pulse / forge rumble).
- **Per-sim music stems** — a 16-step lookahead sequencer schedules a data-defined
  pattern (bass/arp/hat/pad) per arcade sim; distinct key and tempo per game. Runs
  gapless in hidden tabs (extended lookahead under `document.hidden`).
- Mute state persists to `localStorage` (`pbmk1:muted`); music has its own persisted
  preference (`pbmk1:music`) with a Nav toggle; unmuting restores both the ambience bed
  and the music stem.
- All systems call `audio.play(...)`; nothing is sound-only — visual twins exist for cues.

## 5b. Boot sequence, cursor and command menu

- `components/ui/BootSequence.tsx` — session-once cold boot (typewriter OS log, progress
  rail, radar-sweep backdrop) ending at an ENTER THE GRID gate that unlocks the
  AudioContext on a real gesture. ESC/Enter skips; App owns the session flag and mounts
  the pixel companion only after the gate.
- `components/ui/CustomCursor.tsx` — desktop-pointer cursor: exact dot + eased reticle
  ring that expands over interactive elements (reduced-motion disables the easing).
- `components/ui/GridCommands.tsx` — right-click GRID COMMAND menu: SPAWN ARMY BEAR
  (a self-cleaning canvas swarm of tinted mini-bears), CHANGE VIEW ▸ (backdrop dressing
  modes persisted through the showcase store), DISPERSE THE BEARS.
- `components/ui/CanvasErrorBoundary.tsx` + the Experience watchdog keep the site usable
  if the WebGL context is lost (see the watchdog note above).

## 6. Pixel mascot

`components/mascot/`:

- `bearSprite.ts` — hand-authored pixel frames (string grids + palette) rasterized to
  offscreen canvases at device-appropriate scale (3× mobile / 4× desktop).
- `PixelBearLayer.tsx` — a fixed, `pointer-events-none` layer running one small canvas +
  ref-based state machine (`enter → cruise → seek → perch → windup → fire → recover`).
  The bear cruises, lands (and rides) elements marked `data-bear-card`, chats, and after
  ~6 s of input idleness hunts cards (shake + damage chips + sfx). It stands down the
  moment the user interacts and ducks out while a game overlay is open
  (`body[data-arcade-open]`). Reduced motion renders a designed still instead.

## 7. Content and configuration modules

- `lib/constants.ts` — hero/final copy, threats, kit, stats.
- `content/games.ts` — arcade metadata (`GameId`, titles, controls).
- `content/characters.ts` — `CharacterDefinition` catalog (four variants).
- `content/environments.ts` — `EnvironmentDefinition` catalog (four themes).

## 8. Assets and bundling

- Fonts: `src/assets/fonts/*.woff2` imported from CSS (bundled, hashed, base-aware).
- 3D typeface: `src/assets/fonts/helvetiker_bold.typeface.json` imported with `?url`.
- Everything else is generated at runtime. `public/` is effectively empty.
- Vite splits `three` and `@react-three/fiber`/`drei` chunks (`vite.config.ts`).

## 9. Build and deployment

- `npm run build` = `tsc -b && vite build` (type-check is part of the build).
- `vite.config.ts` sets base to `/protobearmk1/` when `GITHUB_PAGES=1` is present, so the
  GitHub Actions workflow (`.github/workflows/deploy.yml`) builds with the correct
  sub-path while local development stays at `/`.
- Deployment target: GitHub Pages at `https://motebaya.github.io/protobearmk1/`, deployed
  by the workflow on push to `main` (requires Pages source set to "GitHub Actions").

## 10. Performance model

- Single source of truth for capability: `useAdaptiveQuality` — DPR, particle/debris
  counts, shadow casting, holo panels.
- Per-frame code avoids allocations (refs + reused temp objects); DOM overlays diff HUD
  updates instead of re-rendering every frame.
- The showcase canvas is a second, smaller renderer that mounts only near the viewport and
  runs without shadow maps at capped DPR.
- Declarative Three.js objects are disposed by the reconciler; materials created in
  `useMemo` (e.g. the fur material) are released manually in cleanup effects.
