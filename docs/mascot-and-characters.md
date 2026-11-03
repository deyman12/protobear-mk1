# Mascot & characters

## The original: PROTOBEAR MK1

PROTOBEAR MK1 ("prototype bear, mark 1") is an original anthropomorphic bear mascot —
the self-appointed guardian of the Grid. Personality: a stoic, oversized, tactical bear
with glowing eyes and a mischievous streak; the site's copy treats him as the operative
on duty ("Not in my house.").

He appears in three places: the 3D backdrop scene (always on duty), the Sentinel Archive
(inspectable in 360°), and as a pixel-art companion flying around the page.

## The 3D character assembly

`src/components/canvas/Protobear.tsx` builds the character from procedural primitives
(capsules, spheres, boxes, cones) — there is no authored model file. The current build
(the "MK1 armor kit" redesign) layers **deliberate equipment** over the body: a ballistic
vest with front/back plates and emissive seams, shoulder straps, a utility belt with
pouches and holster, knee pads, boots with toe caps and glowing soles, a proper helmet
(dome + rim + ear pods + visor band), and visible fists — with the AK-CYBER held across
the chest in a ready pose, reaching into a visible grip. Colors flow from a
`CharacterDefinition` (`src/content/characters.ts`), and the weapon is a separate
assembly selected by `character.weapon` (`src/components/canvas/weapons.tsx`).

The idle rig is ref-driven inside a single `useFrame` (no React re-renders):

- breathing (chest scale), irregular blinking (eye scaleY), ear micro-wiggle
- head tracking toward the pointer (neutral inside the Archive canvas, which is
  orbit-controlled instead)
- weapon idle sway, root weight shift, muzzle sway
- **per-variant body language** (`idle` profile on each definition): breathing cadence,
  sway amplitude and a ready-vs-low weapon pose — FROST breathes quick and shallow,
  SHADOW holds a minimal lowered stance, TITAN sways slow and heavy

A soft radial contact shadow grounds the character in the backdrop scene.

This is a **stylized primitive** character language by design. It does not attempt
realistic fur, cloth or facial rigging — the visual identity comes from silhouette,
palette and glow. An authored GLB model (Blender sculpt + rig + baked clips) is the
planned upgrade path for photoreal-quality variants; the definition schema and the
Archive viewport are built so a `model` field can slot in without a rewrite.

## Weapon assemblies

| Weapon | Variant | Build |
|--------|---------|-------|
| AK-CYBER energy rifle | WARBEAR MK1 | box frame + magazine + emissive muzzle block + suppressor |
| Energy katana | FROST SENTINEL | wrapped grip, disc guard, emissive blade slab with white-hot core and cone tip |
| Dual energy blades | SHADOW PROTOCOL | two crossed sabers on a center hub |
| Titan hammer | TITAN BEAR | heavy shaft + massive head with emissive seams and pommel ring |

All assemblies are declarative JSX (materials disposed by the reconciler on switch) and
share the parent group's idle sway.

## Guardian variants

Selected in the **// 05 — SENTINEL ARCHIVE** sector; the choice persists in
`localStorage`. Every variant is visibly distinct — palette *and* silhouette (weapon)
differ:

| Variant | Designation | Frame | Weapon | Emissive | Home sector |
|---------|-------------|-------|--------|----------|-------------|
| WARBEAR MK1 | SENTINEL-01 | brown | AK-CYBER | cyan `#3ef0ff` | CYBER GRID |
| FROST SENTINEL | SENTINEL-02 | polar white | energy katana | ice `#7fd8ff` | FROST ZONE |
| SHADOW PROTOCOL | SENTINEL-03 | black | dual blades | violet `#b366ff` | SHADOW DOMAIN |
| TITAN BEAR | SENTINEL-00 | bronze (scale ×1.06) | titan hammer | gold `#ffb347` | TITAN FORGE |

The fixed backdrop scene always shows WARBEAR MK1 — he is the operative on duty; the
variants live in the Archive.

## Environment themes

Environment definitions (`src/content/environments.ts`) drive background color, fog,
ambient/hemisphere/key/point/rect lights, atmosphere-shader colors, particle colors,
debris colors, hologram palette, platform colors and a per-theme set-dressing layer:

| Theme | Identity | Set dressing |
|-------|----------|--------------|
| CYBER GRID | the default cyan/amber Grid | — |
| FROST ZONE | ice blues, cold key light | floating ice shards |
| SHADOW DOMAIN | violet, dimmed key, shorter fog | slowly rotating scanning arcs |
| TITAN FORGE | gold amber, strongest key light | flickering foundry pillars |

Switching environments damps the whole scene over ~1 second (fog, lights, shader
uniforms — no hard cuts) and mounts the new dressing layer. The choice applies to both
the backdrop scene and the Archive viewport, and persists across visits.

Selecting a sentinel **carries its home sector theme along** — sentinel, sector theme
and backdrop always share one palette. The theme can still be switched independently
afterwards from the Archive (the dossier links each sentinel's home sector with a
one-click switch).

## The pixel companion

Alongside the 3D bear, a 20×16 pixel-art MK1 (`components/mascot/`) lives on the page:

- cruises the margins, lands on elements marked `data-bear-card`, rides them while you
  scroll, and comments in speech bubbles
- after ~6 seconds of input idleness it starts hunting cards — windup, muzzle flash,
  screen shake, floating damage chips — and stands down the instant you interact
  ("..you saw nothing.")
- ducks out while an arcade game is open; reduced-motion visitors get a designed still

It is purely decorative (`pointer-events: none`) and never blocks interaction.

## Planned (not yet implemented)

- **Authored GLB models** — sculpted/rigged variants with baked animation clips; the
  definition schema leaves room for a model path, and the Archive already lazy-mounts.
- **Unlock progression** — the schema has no unlock field yet; all variants are available.
- **MK2** — the archive dossier deliberately leaves a gap in the designation sequence.
- Character-specific idle animations (per-weapon handling poses).
