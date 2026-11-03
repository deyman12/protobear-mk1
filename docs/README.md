# PROTOBEAR MK1 — Documentation

**PROTOBEAR MK1** is a cinematic, fully offline 3D cyber-warfare website built around an
original mascot: an anthropomorphic bear in tactical cybernetic armor — the guardian of the
Grid. The page pairs a scroll-driven Three.js scene with a five-game offline arcade, a
living pixel-art companion that patrols the page, synthesized sound, and a character
showcase with switchable guardian variants and environment themes.

Everything runs in the browser. There is no backend, no account system, and no runtime
network traffic — fonts, art, and audio are either bundled or generated procedurally.

## Highlights

- **Cinematic 3D scene** — React Three Fiber scene with a procedurally assembled bear
  character (idle breathing, blinking, head tracking, weapon sway), holographic panels,
  atmosphere shader, instanced particles/debris, and scroll-choreographed camera moves.
- **Offline arcade** — five playable sims: PACKET STORM, GRIDRUNNER, PURGE PROTOCOL,
  VOID SWEEPER and FIREWALL ROUTING, with persisted high scores and mobile support.
- **Living pixel companion** — a pixel-art MK1 that flies around the page, perches on
  cards, and hunts them while you are idle.
- **Sentinel Archive** — a character showcase with four guardian variants and four
  environment themes; rotate the character 360°, inspect the loadout, and crack the
  viewport glass if you click it too much (it self-repairs). Picking a sentinel carries
  its home sector theme along — **the whole site re-colors to match**.
- **PROTOBEAR OS boot** — a cold-boot opening sequence (once per session, living radar
  backdrop) that brings the sound online, plus **achievements** for real actions: running
  a sim, inspecting variants, changing sectors, returning to the Grid.
- **Custom operative cursor + GRID COMMAND** — a right-click menu with SPAWN ARMY BEAR
  (a swarm of tinted mini-bears) and CHANGE VIEW backdrop dressing (WARFRONT,
  CITADEL SKYLINE).
- **Synthesized audio** — every sound effect is generated with the Web Audio API at
  runtime. No audio files exist.

## Technology stack

| Layer | Choice |
|-------|--------|
| UI | React 18 + TypeScript + Vite |
| 3D | Three.js via @react-three/fiber + @react-three/drei |
| Styling | Tailwind CSS |
| Animation (DOM) | Framer Motion |
| Audio | Web Audio API (synthesized, zero files) |
| Games | Custom Canvas 2D engine (`src/games/engine.ts`) |

## Documentation

| Document | Contents |
|----------|----------|
| [Architecture](architecture.md) | How the app, scene, games, audio and mascot systems fit together |
| [Installation](installation.md) | Prerequisites, local setup, production build, GitHub Pages |
| [Development](development.md) | Conventions, adding games, engine interfaces, verification workflow |
| [Games](games.md) | Complete playable guide for all five arcade sims |
| [Mascot & characters](mascot-and-characters.md) | Character identity, the 3D assembly, pixel companion, variant system |
| [Visual system](visual-system.md) | Palette, typography, HUD language, motion and accessibility rules |
| [FAQ](faq.md) | Offline behavior, scores, browsers, audio control, contributing |

## Quick start

```bash
git clone https://github.com/motebaya/protobearmk1.git
cd protobearmk1
npm install
npm run dev        # http://localhost:5173
```

Production build and preview:

```bash
npm run build
npm run preview
```

See [Installation](installation.md) for requirements and GitHub Pages deployment.

## Offline-first philosophy

The site makes **zero runtime network requests**:

- Fonts are vendored into the repository and bundled by Vite.
- All game and mascot art is procedural (pixel grids and Canvas/Three.js primitives).
- All sound is synthesized at runtime with the Web Audio API.
- High scores and preferences live in `localStorage`.

Once the page is loaded it keeps working with the network unplugged — including every game.

## License and credits

Created and maintained by **[motebaya](https://github.com/motebaya)**.

The project is released under the [MIT License](../LICENSE).

Note: the MIT license covers this project's source code. Third-party runtime dependencies
(React, Three.js, Vite, Tailwind and the rest of `package.json`) remain under their own
licenses, and the vendored fonts carry their respective upstream licenses (both JetBrains
Mono and Space Grotesk are SIL Open Font License 1.1).
