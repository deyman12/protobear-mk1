# PROTOBEAR MK1 — Defending the Digital Frontier

An immersive, cinematic 3D cyber-warfare website featuring an original anthropomorphic
bear mascot. PROTOBEAR is a **rigged, authored model** produced in Blender
(`tools/blender/`) and loaded as a GLB at runtime; the procedural Three.js bear remains
the fallback while the model streams and the base for the MK0 hologram. Every other
visual — environments, HUD, arcade art, mascot sprite, audio — is generated in code.
Nothing is fetched from a network.

## Stack
React 18 · TypeScript · Three.js · @react-three/fiber · @react-three/drei · scroll-choreographed
camera waypoints · Framer Motion · custom GLSL shaders (atmosphere + particle field) · Tailwind.

## Documentation

Full public documentation lives in [`docs/`](docs/README.md):

| | |
|---|---|
| [Architecture](docs/architecture.md) | how the app, scene, games and audio systems fit together |
| [Installation](docs/installation.md) | setup, builds, GitHub Pages deployment |
| [Development](docs/development.md) | conventions, adding games, engine interfaces |
| [Games](docs/games.md) | playable guide to all five arcade sims |
| [Mascot & characters](docs/mascot-and-characters.md) | character identity, variants, pixel companion |
| [Visual system](docs/visual-system.md) | palette, typography, motion and accessibility |
| [FAQ](docs/faq.md) | offline behavior, scores, browsers, audio |

## Features
- **PROTOBEAR OS** — the site is a desktop: cold boot drops you onto a windowed OS over
  the living 3D world. Eight apps (Command Deck, Threat Intel, MK1 Profile, Training
  Sims, Sentinel Archive, Field Manual, Terminal, Uplink) open as draggable/minimizable
  windows with a taskbar, dock icons and a UTC clock; the classic scroll page remains as
  an escape hatch.
- Full-screen 3D hero scene with the PROTOBEAR MK1 character (breathing, blinking, ear
  micro-movement, head tracking, idle weapon sway, weight shift).
- **Sentinel Archive** — four switchable guardian variants (WARBEAR MK1, FROST SENTINEL,
  SHADOW PROTOCOL, TITAN BEAR) with distinct weapon assemblies, inspectable in 360°, plus
  four environment themes that re-color the whole scene (fog, lights, particles, dressing).
- Mouse-follow interaction and scroll-driven camera transitions.
- Volumetric atmosphere shell, instanced particle field, instanced digital debris.
- Floating holographic panels and glowing glyph environment.
- Functional HUD: animated terminal, live radar sweep, interactive threat scanner,
  hover-reactive equipment inspection, animated counters, live telemetry + threat ticker.
- **PROTOBEAR OS cold boot** — a session-once opening sequence that brings sound online.
- **Progression** — missions with XP rewards, clearance levels, a per-sim **daily
  directive** (deterministic, UTC-seeded, one reward per day), a **weekly contract**
  (three directive days, three sims, ten runs — one payout per ISO week), and a
  CLEARED/ADEPT/ELITE mastery ladder per sim driven by runs plus real score thresholds.
- **Achievements** — eleven secure-channel commendations for real actions, with toast
  announcements and persistent tracking; inspectable roster in the Archive.
- **Service record** — medal tiers per sim from your best scores, plus a locally
  rendered **operative service card** (downloadable PNG).
- **Hostile index** — bestiary intel in the Archive that unlocks from confirmed
  VOID SWEEPER kills (12 signatures).
- **Custom operative cursor** — reticle ring that expands over interactive elements.
- **GRID COMMAND right-click menu** — SPAWN ARMY BEAR (a swarm of tinted mini-bears),
  CHANGE VIEW (WARFRONT tanks + jet flyby / CITADEL SKYLINE palace dressing).
- **Draggable UI sheets** — mission cards and the archive dossier can be picked up and
  spring back; the Archive viewport cracks under repeated clicks (and self-repairs).
- **Arcade**: five fully offline canvas training sims — PACKET STORM, GRIDRUNNER,
  PURGE PROTOCOL (selectable threat levels), VOID SWEEPER and FIREWALL ROUTING — each
  with its own procedural **music stem**, synthesized SFX, high scores persisted per
  terminal, score→XP conversion, and mobile support.
- **Living mascot**: a pixel-art MK1 that flies around the page, perches (and rides)
  cards, chats, and hunts cards while the visitor is idle (6s+). He stops the moment
  you move and pretends nothing happened.
- Fully offline: fonts are vendored (`src/assets/fonts/`), all audio is synthesized via
  Web Audio (zero audio files), all game art is procedural. No network requests.
- Sound toggle in the nav (`[SND ON]`), muted state persisted; `prefers-reduced-motion`
  disables the mascot's motion and the site still works fully muted.
- Adaptive quality (DPR + particle counts), `prefers-reduced-motion` support.
- Proper Three.js disposal of geometry/materials on unmount.

## Setup
```bash
npm install
npm run dev        # http://localhost:5173
```

### Verify / build
```bash
npm run typecheck
npm run build
npm run preview

# serve exactly what GitHub Pages ships (base baked in by CI)
GITHUB_PAGES=1 npm run build
npm run preview:pages   # http://localhost:4173/protobearmk1/
```

## Notes
- `CyberSymbols.tsx` (Text3D glyphs) reads `public/fonts/helvetiker_bold.typeface.json`, vendored
  from `node_modules/three/examples/fonts/`. That typeface only covers `0`, `1` and `λ`, so the
  other glyphs in `GLYPHS` extrude as nothing — swap in a font with symbol coverage if you want
  them visible, or remove the `<CyberSymbols />` line in `src/components/canvas/Experience.tsx`
  (the particle + debris fields already provide the floating-symbol atmosphere procedurally).
- All pixel/material tuning is centralized in each canvas component; nothing is faked.
- Target 60 FPS on modern desktop; quality auto-downgrades on mobile / low-core devices.
