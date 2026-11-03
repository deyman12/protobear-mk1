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
| `Lights.tsx` | Ambient + hemisphere + breathing amber key (shadow-casting above `low`) + two point lights + floor rect light. Colors/intensities lerp toward the active environment. |
| `EnvironmentRig.tsx` | Damps `scene.background`, `scene.fog` and light targets to the selected environment definition. |
| `Atmosphere.tsx` | Inside-out sphere with a custom GLSL fresnel/gradient shader (`shaders/atmosphereShader.ts`). Uniforms lerp per environment. |
| `Protobear.tsx` | The procedural bear assembly. Consumes a `CharacterDefinition`; ref-driven idle animation in `useFrame`. |
| `weapons.tsx` | Weapon assemblies selected by the definition (`ak-cyber`, `energy-katana`, `dual-blades`, `titan-hammer`). |
| `HoloPanels.tsx` | Floating holographic panels (drei `Float` + `RoundedBox`), count gated by quality. |
| `CyberSymbols.tsx` | `Text3D` glyphs; the typeface JSON is bundled via `?url` import. |
| `ParticleField.tsx` | Instanced `Points` with a custom shader; 900 / 2 400 / 4 200 particles by quality. |
| `DebrisField.tsx` | Instanced tetrahedra (8 / 18 / 30 by quality). |
| `EnvironmentDecor.tsx` | Per-environment set dressing (ice shards / shadow arcs / forge pillars), mounted only for the active theme. |
| `CameraRig.tsx` | Six scroll waypoints; Y/Z + look-target damped per frame, constrained mouse parallax. |

Communication with the DOM happens without React re-renders: scroll progress and pointer
position live in refs (`useScrollProgress`, `useMouse`) that `useFrame` reads every frame.

## 3. State management

Deliberately dependency-free:

- **Refs for per-frame values** — scroll progress (`useScrollProgress`), pointer
  (`useMouse`), quality (`useAdaptiveQuality`), reduced motion (`useReducedMotion`).
- **Module store for selections** — `state/showcase.ts` exposes the active character and
  environment via `useSyncExternalStore`; both canvases (backdrop and showcase) subscribe
  without prop drilling. Selections persist to `localStorage` and are validated against
  the catalogs.
- **Custom events** — arcade high scores broadcast `pbmk1:hs` (see `games/engine.ts`);
  the arcade cabinets listen and re-read `localStorage`.
- **Context** — `useMouse` provides a normalized pointer to 3D components.

## 4. Arcade engine

`games/engine.ts` is a dependency-free Canvas 2D engine:

- `startCanvasGame(canvas, factory, onHud)` wires a DPR-crisp resize observer, pointer and
  keyboard input, visibility-aware rAF loop with clamped delta time, screen shake, and a
  HUD callback (diffed by the React overlay to avoid per-frame renders).
- Games implement `GameFactory` → `{ tick(frame) }` and receive a `Frame`
  (canvas ctx, size, `dt`, key states, tap edges, pointer, typed characters, sfx, shake).
- High scores: `getHighScore` / `submitScore` (`localStorage`, `pbmk1:hs:<id>` keys) and a
  `pbmk1:hs` window event.
- Games are registered in `content/games.ts` (metadata) and
  `components/arcade/GameOverlay.tsx` (factory map). `Arcade.tsx` renders the cabinet grid
  and mounts the fullscreen overlay (React portal, so it stacks above nav/HUD).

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
- ~18 cues (UI blips, weapon, impacts, radar, mascot growl…) defined as oscillator/noise
  recipes in one `play(cue, vol)` switch.
- Mute state persists to `localStorage` (`pbmk1:muted`); the Nav toggle controls it.
- All systems call `audio.play(...)`; nothing is sound-only — visual twins exist for cues.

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
