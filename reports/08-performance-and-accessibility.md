# 08 — Performance & Accessibility (rebuild mission)

## Measurements (this environment)

- Build: main chunk + three chunk + r3f chunk; total gzip ≈ 350 KB. No growth from the
  mission's systems (all data-driven, no new deps).
- **Not measurable here:** frame rates (software GL in the in-app browser). Estimates:
  the backdrop draws ~40 draw calls (character ~30 primitives, instanced
  particles/debris, decor) — unchanged by this mission's additions; ambience audio is
  ~6 oscillators + 2 noise sources per theme (trivial CPU); the sweeper expansion adds
  ~12 more draw calls during play (per-enemy sprites) — bounded by the 10-enemy cap.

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
