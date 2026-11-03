# Visual system

The visual language is "military terminal inside a neon Grid": monospaced telemetry,
sector numbering, one cyan system voice, one amber warm accent, and red reserved for
hostility.

## Color palette

| Token | Value | Role |
|-------|-------|------|
| void | `#08090c` | page background, canvas clear color |
| charcoal | `#12141a` | card and panel surfaces |
| cyan | `#3ef0ff` | primary system color — HUD, glow, links, friendly effects |
| cyan/dim | `#0a3a44` | deep emissive bases |
| amber | `#ffb347` | warm accent — warnings, highlights, CTAs |
| amber/dim | `#3a2a10` | deep warm bases |
| hostile red | `#ff5b5b` | damage, CRITICAL threats, defeat states |
| text | `#e8ecf1` and white opacity ramps | copy |

Gradients are avoided except for scan-sweeps and vignettes. Glow is produced by emissive
materials + shadowBlur, not by blurred images.

## Typography

- **Space Grotesk** (display, 300–700) — headlines, card titles. Vendored as a variable
  woff2 in `src/assets/fonts/`.
- **JetBrains Mono** (100–800) — everything terminal-flavored: HUD, labels, buttons,
  games. Also vendored.
- Labels use uppercase mono with wide tracking (`tracking-[0.25em]`–`[0.4em]`) at 10–12 px.

Both fonts are bundled by Vite — nothing loads from a CDN (see
[Architecture](architecture.md#8-assets-and-bundling)).

## Interface conventions

- **Sector headers** — `// 0N — NAME` mono label + a display-font headline that resolves
  through a scramble-decode animation (`components/ui/DecodeText.tsx`).
- **HUD frame** — corner brackets fixed to the viewport, live telemetry (top-right),
  rotating threat ticker (bottom-left), secure-channel tag (bottom-center). The HUD layer
  is `pointer-events-none` and purely informational.
- **Cards** — `charcoal` surfaces with thin cyan borders, corner brackets on inspection
  panels, and `data-bear-card` attributes so the pixel companion can land on them.
- **Buttons** — mono uppercase, thin borders, glow on hover; every control performs a real
  action.
- **Game overlay** — fullscreen portal with a top status bar (title / status / score /
  best / exit), a hairline HP bar when applicable, CRT scanlines, and a controls footer.

## Character presentation

- **3D MK1** — stylized procedural assembly (capsules, spheres, boxes) with a breathing
  idle, blinking emissive eyes, head tracking, and weapon sway. Colors come from
  `CharacterDefinition` configs (see [Mascot & characters](mascot-and-characters.md)).
- **Pixel companion** — 20×16 hand-authored frames, `image-rendering: pixelated`, scaled
  ×3 (mobile) or ×4 (desktop). Speech bubbles and damage chips reuse the mono/HUD
  language.
- **Sentinel Archive** — dedicated viewport with orbit rotation, a platform disc tinted by
  the active environment, and per-variant palettes (fur, armor, emissive).

## Environment themes

Four environment definitions re-skin fog, background, lights, atmosphere/particle colors
and set dressing: **CYBER GRID** (cyan/amber), **FROST ZONE** (ice blues), **SHADOW
DOMAIN** (violet darks) and **TITAN FORGE** (gold ambers). Transitions are damped (~1 s)
rather than instant cuts.

The theme is also the site's **single palette source**: the Tailwind cyan/amber tokens
read CSS variables (`--pb-cyan`, `--pb-amber`) that the active theme overrides, so every
UI accent — headings, buttons, HUD, toasts, game canvas colors — follows the sector.
Picking a sentinel carries its home theme along. Details in
[Mascot & characters](mascot-and-characters.md#environment-themes).

## VFX and animation principles

- Additive blending for particles, beams and glows; trail-fade clears for motion.
- Emissive materials are the only bloom source (no post-processing pass).
- Motion is damped, never linear-snapped (`damp()` helper, frame-rate independent).
- Screen shake is brief, capped and reserved for impacts.

## Responsive behavior

- Single-column layouts under `lg`; the arcade grid reflows 5 → 2 → 1 columns.
- DPR caps: 1.85 max by quality tier, 2 in the 2D engine; particle counts drop to 900 on
  low tier.
- The pixel companion scales down to ×3 on small screens; the mascot stays decorative
  (`pointer-events: none`) at every size.

## Reduced motion

With `prefers-reduced-motion: reduce`:

- The 3D backdrop drops to `frameloop="demand"` (still frame) and the mascot renders a
  designed still instead of flying.
- Character auto-rotation in the Sentinel Archive is disabled (manual orbit still works).
- CSS animations are effectively disabled by a global rule; the HUD stops ticking.
- Audio still works but nothing relies on motion to be understood.
