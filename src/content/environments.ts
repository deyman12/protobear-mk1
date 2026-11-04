/**
 * Environment catalog — data-driven scene themes.
 *
 * Every color that used to be hardcoded across Lights/Atmosphere/ParticleField/
 * DebrisField/Experience now lives here. `EnvironmentRig` damps the live scene
 * toward the active definition; `EnvironmentDecor` mounts per-theme set dressing.
 */

export type DecorId = "ice-shards" | "shadow-arcs" | "forge-pillars" | null;
export type VfxMode = 0 | 1 | 2 | 3; // grid hover · frost fall · shadow flicker · forge rise

export interface LightSpec {
  color: string;
  intensity: number;
}

export interface PointSpec extends LightSpec {
  position: [number, number, number];
}

export interface EnvironmentDefinition {
  id: string;
  name: string;
  tagline: string;
  /** particle motion identity (grid hover / frost fall / shadow flicker / forge rise) */
  vfxMode: VfxMode;
  background: string;
  fog: { color: string; near: number; far: number };
  ambient: LightSpec;
  hemi: { sky: string; ground: string; intensity: number };
  key: LightSpec;
  points: [PointSpec, PointSpec];
  rect: LightSpec;
  atmosphere: { cyan: string; amber: string; horizon: string; intensity: number };
  particles: { primary: string; secondary: string };
  debris: { color: string; emissive: string };
  holo: { primary: string; secondary: string };
  ground: { disc: string; ring: string };
  decor: DecorId;
}

export const ENVIRONMENTS: EnvironmentDefinition[] = [
  {
    id: "cyber-grid",
    name: "CYBER GRID",
    tagline: "The home sector. Cyan signals over an endless data floor.",
    background: "#08090c",
    fog: { color: "#0a0d12", near: 14, far: 46 },
    ambient: { color: "#2b3a55", intensity: 0.18 },
    hemi: { sky: "#3ef0ff", ground: "#140f08", intensity: 0.14 },
    key: { color: "#ffb347", intensity: 2.1 },
    points: [
      { position: [-5, 2.5, -3], color: "#3ef0ff", intensity: 26 },
      { position: [3.5, -1, 4], color: "#0a7a8f", intensity: 10 },
    ],
    rect: { color: "#0d5f74", intensity: 1.4 },
    atmosphere: { cyan: "#3ef0ff", amber: "#ffb347", horizon: "#0b1620", intensity: 0.55 },
  vfxMode: 0 as VfxMode,
    particles: { primary: "#3ef0ff", secondary: "#ffb347" },
    debris: { color: "#2b3a4a", emissive: "#0e2a33" },
    holo: { primary: "#3ef0ff", secondary: "#ffb347" },
    ground: { disc: "#10151d", ring: "#3ef0ff" },
    decor: null,
  },
  {
    id: "frost-zone",
    name: "FROST ZONE",
    tagline: "Cold sector. Signal frost on everything; handle with gloves.",
    background: "#070c12",
    fog: { color: "#0b1826", near: 12, far: 40 },
    ambient: { color: "#33475e", intensity: 0.2 },
    hemi: { sky: "#9fd4ff", ground: "#0a1420", intensity: 0.16 },
    key: { color: "#bfe8ff", intensity: 2.3 },
    points: [
      { position: [-5, 2.5, -3], color: "#7fd8ff", intensity: 30 },
      { position: [3.5, -1, 4], color: "#2b6f8f", intensity: 12 },
    ],
    rect: { color: "#1c4a66", intensity: 1.5 },
    atmosphere: { cyan: "#bfeaff", amber: "#7fd8ff", horizon: "#0a1a28", intensity: 0.6 },
  vfxMode: 1 as VfxMode,
    particles: { primary: "#bfeaff", secondary: "#7fd8ff" },
    debris: { color: "#7fa8c0", emissive: "#1c4a66" },
    holo: { primary: "#bfeaff", secondary: "#7fd8ff" },
    ground: { disc: "#0d151d", ring: "#7fd8ff" },
    decor: "ice-shards",
  },
  {
    id: "shadow-domain",
    name: "SHADOW DOMAIN",
    tagline: "Black-ops sector. Low signature, violet telemetry only.",
    background: "#060409",
    fog: { color: "#0d0812", near: 11, far: 36 },
    ambient: { color: "#241a33", intensity: 0.2 },
    hemi: { sky: "#6a4a9a", ground: "#08050c", intensity: 0.14 },
    key: { color: "#9a7fd4", intensity: 1.7 },
    points: [
      { position: [-5, 2.5, -3], color: "#b366ff", intensity: 22 },
      { position: [3.5, -1, 4], color: "#4a2a7a", intensity: 12 },
    ],
    rect: { color: "#3a1f5e", intensity: 1.0 },
    atmosphere: { cyan: "#b366ff", amber: "#6a4a9a", horizon: "#0a0612", intensity: 0.5 },
  vfxMode: 2 as VfxMode,
    particles: { primary: "#b366ff", secondary: "#6a4a9a" },
    debris: { color: "#3a2f4a", emissive: "#2a1a44" },
    holo: { primary: "#b366ff", secondary: "#8a5cf6" },
    ground: { disc: "#0d0a13", ring: "#b366ff" },
    decor: "shadow-arcs",
  },
  {
    id: "titan-forge",
    name: "TITAN FORGE",
    tagline: "Foundry sector. Molten amber, heavy structures, heavier footsteps.",
    background: "#0b0805",
    fog: { color: "#1a1208", near: 13, far: 42 },
    ambient: { color: "#3a2c14", intensity: 0.22 },
    hemi: { sky: "#ffb347", ground: "#140c04", intensity: 0.16 },
    key: { color: "#ffcf7a", intensity: 2.5 },
    points: [
      { position: [-5, 2.5, -3], color: "#ffb347", intensity: 30 },
      { position: [3.5, -1, 4], color: "#8a5c1a", intensity: 14 },
    ],
    rect: { color: "#6a4410", intensity: 1.6 },
    atmosphere: { cyan: "#ffd58a", amber: "#ffb347", horizon: "#140c04", intensity: 0.6 },
  vfxMode: 3 as VfxMode,
    particles: { primary: "#ffd58a", secondary: "#ffb347" },
    debris: { color: "#4a3a22", emissive: "#6a4410" },
    holo: { primary: "#ffd58a", secondary: "#ffb347" },
    ground: { disc: "#151007", ring: "#ffb347" },
    decor: "forge-pillars",
  },
];

export const DEFAULT_ENVIRONMENT_ID = ENVIRONMENTS[0].id;

export function getEnvironment(id: string): EnvironmentDefinition {
  return ENVIRONMENTS.find((e) => e.id === id) ?? ENVIRONMENTS[0];
}
