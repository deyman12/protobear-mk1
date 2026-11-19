/**
 * Character catalog — data-driven guardian variants.
 *
 * The procedural assembly (`components/canvas/Protobear.tsx`) and the weapon
 * modules (`components/canvas/weapons.tsx`) render entirely from these definitions:
 * identity (name/lore) is separated from presentation (palettes, weapon).
 *
 * The authored GLB models (`src/assets/models/*.glb`, exported from
 * `tools/blender/`) are the runtime art source; the procedural assembly in
 * `components/canvas/Protobear.tsx` is the streaming fallback and the MK0
 * hologram. The schema stays palette/lore-only so both renderers can share a
 * single definition.
 */

export type WeaponId = "ak-cyber" | "energy-katana" | "dual-blades" | "titan-hammer";

/** Per-variant idle body language — identity through movement, not just color. */
export interface IdleProfile {
  /** breathing frequency multiplier */
  breath: number;
  /** weapon/arm sway amplitude multiplier */
  sway: number;
  /** ready = weapon up across the chest; low = weapon lowered at the side */
  pose: "ready" | "low";
}

export interface CharacterDefinition {
  id: string;
  name: string;
  designation: string;
  description: string;
  /** fur palettes */
  fur: string;
  furShade: string; // ears
  innerEar: string;
  muzzle: string;
  /** suit */
  armor: string; // chestplate, limb guards, helm canopy
  belt: string;
  /** glow identity */
  emissive: string; // visor, eyes, chest core, weapon energy
  accent: string; // mischief-eye glints, pouch details
  weapon: WeaponId;
  /** default environment pairing (switchable in the archive) */
  envId: string;
  /** body scale — heavy frames run slightly larger */
  scale?: number;
  /** idle body language */
  idle: IdleProfile;
}

export const CHARACTERS: CharacterDefinition[] = [
  {
    id: "warbear",
    name: "WARBEAR MK1",
    designation: "SENTINEL-01",
    description:
      "The original guardian. Brown fur, tactical cybernetic armor and the AK-CYBER — " +
      "compiled justice, data rounds only. Heavy guardian personality: nothing gets past him.",
    fur: "#6b5748",
    furShade: "#59473a",
    innerEar: "#d9a5c4",
    muzzle: "#e8ceb0",
    armor: "#39424f",
    belt: "#8a6a2f",
    emissive: "#3ef0ff",
    accent: "#ffb347",
    weapon: "ak-cyber",
    envId: "cyber-grid",
    idle: { breath: 1, sway: 1, pose: "ready" },
  },
  {
    id: "frost",
    name: "FROST SENTINEL",
    designation: "SENTINEL-02",
    description:
      "Polar-line frame tuned for cold sectors. Ice-blue energy katana, arctic plating, " +
      "frost protocols. Speaks rarely; the temperature drop announces him.",
    fur: "#e8eef2",
    furShade: "#cdd8de",
    innerEar: "#d9a5c4",
    muzzle: "#f4f7f9",
    armor: "#2b3d4d",
    belt: "#5a7a8a",
    emissive: "#7fd8ff",
    accent: "#bfeaff",
    weapon: "energy-katana",
    envId: "frost-zone",
    idle: { breath: 2.1, sway: 0.6, pose: "ready" },
  },
  {
    id: "shadow",
    name: "SHADOW PROTOCOL",
    designation: "SENTINEL-03",
    description:
      "Black-ops build for the dark sectors. Twin energy blades, minimal signature, " +
      "violet telemetry. Officially, this unit does not exist.",
    fur: "#26282e",
    furShade: "#1c1e23",
    innerEar: "#5a4450",
    muzzle: "#4a4438",
    armor: "#14161b",
    belt: "#3a2a4a",
    emissive: "#b366ff",
    accent: "#8a5cf6",
    weapon: "dual-blades",
    envId: "shadow-domain",
    idle: { breath: 1.15, sway: 0.35, pose: "low" },
  },
  {
    id: "titan",
    name: "TITAN BEAR",
    designation: "SENTINEL-00",
    description:
      "Bronze exoskeleton prototype that predates MK1 — the wall the Grid was built " +
      "behind. Carries the titan hammer; deploys it rarely, which is usually enough.",
    fur: "#b98a3a",
    furShade: "#8f6728",
    innerEar: "#d9a5c4",
    muzzle: "#d9b06a",
    armor: "#3a2f1c",
    belt: "#a67c2a",
    emissive: "#ffb347",
    accent: "#ffd58a",
    weapon: "titan-hammer",
    envId: "titan-forge",
    scale: 1.06,
    idle: { breath: 0.75, sway: 1.5, pose: "low" },
  },
];

export const DEFAULT_CHARACTER_ID = CHARACTERS[0].id;

export function getCharacter(id: string): CharacterDefinition {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}
