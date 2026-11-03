# Development guide

Conventions and recipes for working inside PROTOBEAR MK1. The contributor-facing rules in
[`AGENTS.md`](../AGENTS.md) at the repository root are authoritative; this document
explains the how.

## Repository conventions

- **Palette discipline** — void `#08090c`, charcoal `#12141a`, cyan `#3ef0ff`,
  amber `#ffb347`, hostile red `#ff5b5b`. New colors need a reason.
- **Sectors** — page sections are numbered Grid sectors (`// 0N — NAME`) sharing one
  `mx-auto max-w-7xl` container.
- **Content lives in data** — copy and catalogs belong in `src/content/*` or
  `src/lib/constants.ts`, not inline in components.
- **Offline-first** — no runtime network requests, ever. Fonts are bundled, art is
  procedural, audio is synthesized.
- **Nothing fake** — every visible control must do something real.

## Component organization

```
src/
├── audio/miniAudio.ts          # Web Audio synth (cues, mute, unlock)
├── assets/fonts/               # vendored woff2 + 3D typeface (bundled)
├── components/
│   ├── arcade/                 # cabinet grid + fullscreen GameOverlay
│   ├── canvas/                 # the 3D scene (one component per concern)
│   ├── mascot/                 # pixel companion sprite + behavior
│   ├── sections/               # scrollable page sectors
│   └── ui/                     # Nav, HUD, Terminal, text primitives
├── content/                    # games / characters / environments catalogs
├── games/                      # engine + one module per arcade sim
├── hooks/                      # adaptive quality, mouse, scroll, reduced motion
├── shaders/                    # GLSL for atmosphere + particles
└── state/showcase.ts           # character/environment selection store
```

## Adding an arcade game

1. **Create the module** — `src/games/<my-game>/index.ts`, exporting a `GameFactory`.
   Keep everything the game needs (sprites, bestiary, item tables) inside its own folder;
   shared code lives in `../engine.ts`:

   ```ts
   import { type Frame, type GameFactory } from "./engine";

   export const createMyGame: GameFactory = (onHud) => {
     let score = 0;
     const push = () => onHud({ score, status: "READY", over: false, record: false });

     return {
       tick(f: Frame) {
         // update + draw every frame; f.dt is clamped seconds
         push();
       },
     };
   };
   ```

   The `Frame` object provides `ctx`, `w`/`h` (CSS pixels), `dt`, `t`, `keys` (held),
   `taps` (pressed-this-frame edge), `pointer` (`x/y/down/pressed`), `typed`
   (printable characters typed this frame), `sfx` (the audio module) and `shake(px)`.
   Render at CSS-pixel scale — the engine applies the DPR transform.

2. **Register metadata** in `src/content/games.ts` (id, title, tagline, controls).

3. **Register the factory** in the `FACTORIES` map of
   `src/components/arcade/GameOverlay.tsx`.

4. **If the game needs typing input** (like PURGE PROTOCOL), consume `f.typed`; the
   overlay already renders a mobile keyboard host for games that declare it — see
   `GameOverlay.tsx`.

### Engine lifecycle and rules

- `startCanvasGame` attaches listeners and returns a cleanup function; the overlay calls
  it on unmount/Escape. Never start your own rAF loop — use `tick`.
- The loop pauses while the tab is hidden and clamps `dt` to 1/30 s — do not reintroduce
  time explosions.
- Emit HUD updates only when values change (`onHud` is diffed downstream, but pushing
  less is still kinder).
- High scores: call `submitScore("my-game", score)` on game over; it persists and
  broadcasts the `pbmk1:hs` event so the cabinet grid refreshes. Read the best score with
  `getHighScore`.

### Audio

Import `audio` from `@/audio/miniAudio` (or use `f.sfx` inside `tick`) and play existing
cues — `blip`, `click`, `zap`, `boom`, `pickup`, `purge`, `chime`, `alert`, `deny`,
`gameover`, and others. Add new cues to `miniAudio.ts` rather than synthesizing ad hoc;
keep volumes subtle and remember every cue needs a visual twin.

### Asset requirements

There are none by default: sprites are pixel grids or canvas paths, and the project has
no image files at runtime. If you truly need a binary asset, it must be bundled from
`src/assets/` (never fetched from `public/` by absolute path) and justified in the PR.

### Quality and performance expectations

- Target 60 FPS on a mid-range laptop; respect `useAdaptiveQuality` tiers for anything
  counted or expensive.
- No per-frame allocations in hot loops (reuse objects).
- Games must be playable with pointer alone on touch devices, or provide a keyboard path
  plus the mobile keyboard host for typing games.

## Verification workflow

1. `npm run lint` — must pass (ESLint 9 flat config: TypeScript + react-hooks rules).
2. `npx tsc --noEmit` — must pass.
3. `npm run build` — must pass; it type-checks again.
3. Browser-verify gameplay/UI changes against a **single known-good** `npm run dev`
   server (stale duplicate servers have caused false bugs before).
4. Check `prefers-reduced-motion` behavior for anything animated.

## Git conventions

From `AGENTS.md`: commit completed work in small, conventional commits
(`feat:`, `fix:`, `chore:`, `docs:`, `ci:`) grouped by concern; the working tree should
not be left dirty at the end of a task. `planning/` and `reports/` are gitignored
internal artifacts and must never be committed. Do not push or deploy without explicit
authorization from the repository owner.
