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

## Postmortem: head spinning + arm flailing (owner report, fixed 6373a47)

**What broke.** The first life layer applied offsets as euler addition
(rotation.y += yaw) per frame. Two failure modes:
1. upArmR/foreArmR have NO keyframes in the baked idle — the mixer never
   rewrote them, so every frame's += accumulated forever: infinite flailing.
2. head IS driven, but the mixed quaternion→euler→quaternion round-trip
   landed offsets on flipping euler decompositions: continuous 360° spins.

**Why verification missed it.** The probes read the controller's OUTPUT
(intended offsets — correct by construction) instead of the resulting BONE
transforms, and the screenshots were too dark/small to show the chaos.

**The fix.** Blender-animation skill rule applied: game bones use
QUATERNION, never euler accumulation. Rest quaternions captured at mount;
driven-bone set derived from the action's track names; driven bones get
base.multiply(offset) (idempotent — mixer rewrites base each frame),
undriven bones get copy(rest).multiply(offset) (idempotent by
construction). Verified on bone state: head quaternion bounded and stable
across idle frames; pointer left/right → bounded damped yaw ±0.31; visual:
composed standing pose.
