# 02 — Character & 3D Audit (rebuild mission)

## Character v2 status (from round 7, re-verified)
- Layered ballistic vest, helmet v2, fists, knee pads, AK-CYBER v2 across the chest in a
  ready pose — a real equipment read, verified from multiple camera angles.
- Per-variant idle body language shipped this round: breath cadence, sway amplitude,
  ready-vs-low pose per `CharacterDefinition.idle`.

## The honest ceiling
- Proportions remain stylized-primitive: sphere head, capsule torso. The brief is right
  that this is not the final quality target, and material/lighting upgrades cannot fix
  anatomy.
- **Authored pipeline status (exhaustive, two rounds):** Blender not installed; no
  fetchable CC0/CC-BY rigged+animated bear exists across OGA (White Bear = unrigged CC0;
  Animated Wild Animals = 2D sprites), Quaternius (12-animal Drive folder listed — no
  bear), poly.pizza (unrigged CC-BY statics), Sketchfab (OAuth-gated), Kenney (static).
- **Documented path forward:** owner installs Blender (original production pipeline) or
  sources a rigged model; the GLB integration slot (Suspense + useAnimations + per-variant
  palette) is designed and ready. This is a genuine external blocker, not a roadmap skip.

## 3D scene status (this round)
- CYBER GRID is now a place: platform + contact shadow, 14 server towers with pulsing
  windows, arch gate framing the sentinel (quality-gated 6/10/14 towers).
- Particle shader: uMode per theme — grid signal drift, frost snowfall, shadow flicker,
  forge embers (verified titan-forge embers rising).
- WARFRONT/CITADEL content pulled out of undocumented right-click-only: now reachable
  via CHANGE VIEW, persisted.
