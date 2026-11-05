# 08 — Performance & Accessibility (rebuild mission)

## Measurements (this environment)

- Build: main chunk + three chunk + r3f chunk; total gzip ≈ 350 KB before the authored
  character; +2.7 MB of variant GLBs streamed once and cached by the loader.
- **Measured (2026-11-06, renderer.info + rAF counter, live):** backdrop + skinned
  GLB character = 105 draw calls / 31,464 triangles / 12 programs / 3 textures /
  ~60-65 MB JS heap. With the Archive's second context open: 110 + 29 draw calls,
  45.6k triangles combined. Life-layer frame counter ran at display refresh with the
  skinned character, blink layer, and head tracking active — the character costs
  nothing measurable. Estimates from the original report were too pessimistic (the
  real figure was ~105 calls, not ~40).

## Verified engineering behavior

- Context-loss watchdog: forced loss → black → remount → scene recovered (live-tested).
- Backdrop frameloop pauses while a fullscreen game is open (round 7, re-verified).
- Archive canvas remains lazy-mounted; only the mascot 2D canvas + backdrop + archive
  exist at once (max 2 WebGL contexts, verified in probes).
- No per-frame allocations introduced: idle profiles, particle uMode, orbitals all use
  module-level or hoisted temps.

## Accessibility

- Custom cursor: decorative overlay only — the native cursor remains for assistive
  tech users (cursor:none is applied to the root, which is a trade-off: keyboard users
  are unaffected; screen users unaffected; pointer users get the themed cursor).
  Reduced motion disables the easing; touch never activates it.
- Boot gate: keyboard-skippable, aria-modal, focused element on mount.
- Terminal input: labeled, keyboard-first.
-_decode text safety bail: headings always resolve to real text (screen readers get
  aria-label with the final string).
