import type { GameId } from "@/content/games";

/**
 * Mission definitions — the bridge between the world (threats, lore) and the
 * arcade sims. The Command Deck surfaces the active mission; DEPLOY launches
 * the linked sim; completion is evaluated from the sim's HUD metrics.
 */

export interface MissionDef {
  id: string;
  code: string;
  name: string;
  sim: GameId;
  simName: string;
  objective: string;
  /** HUD metric key + threshold that completes the mission */
  metric: string;
  target: number;
  metricLabel: string;
  threat: string;
  recommended: string; // sentinel name
  xp: number;
}

export const MISSIONS: MissionDef[] = [
  {
    id: "m-packet-purge",
    code: "OP-01",
    name: "PACKET PURGE",
    sim: "packet-storm",
    simName: "PACKET STORM",
    objective: "Intercept hostile packets before they breach the datacore. Score 1,500.",
    metric: "score",
    target: 1500,
    metricLabel: "SCORE",
    threat: "T-019 · GhostPhish Swarm",
    recommended: "WARBEAR MK1",
    xp: 150,
  },
  {
    id: "m-grid-run",
    code: "OP-02",
    name: "GRID RUN",
    sim: "grid-runner",
    simName: "GRIDRUNNER",
    objective: "Run the firewall at full burn and bank 12 data shards.",
    metric: "shards",
    target: 12,
    metricLabel: "SHARDS",
    threat: "T-047 · ZeroLatch Worm",
    recommended: "FROST SENTINEL",
    xp: 180,
  },
  {
    id: "m-cipher-sweep",
    code: "OP-03",
    name: "CIPHER SWEEP",
    sim: "purge-protocol",
    simName: "PURGE PROTOCOL",
    objective: "Type 12 hostile payloads out of existence before the shield drops.",
    metric: "purged",
    target: 12,
    metricLabel: "PURGED",
    threat: "T-031 · MirrorCraft Ransom",
    recommended: "SHADOW PROTOCOL",
    xp: 200,
  },
  {
    id: "m-void-sweep",
    code: "OP-04",
    name: "SWEEP THE VOID",
    sim: "void-sweeper",
    simName: "VOID SWEEPER",
    objective: "Hold the swarm until wave 3. Bosses included. No excuses.",
    metric: "wave",
    target: 3,
    metricLabel: "WAVE",
    threat: "T-023 · ColdRelay Botnet",
    recommended: "TITAN BEAR",
    xp: 240,
  },
  {
    id: "m-route-grid",
    code: "OP-05",
    name: "ROUTE THE GRID",
    sim: "firewall-routing",
    simName: "FIREWALL ROUTING",
    objective: "Rebuild the routing matrix and hold level 2 against the rot.",
    metric: "level",
    target: 2,
    metricLabel: "LEVEL",
    threat: "T-049 · NullSaint Vanguard",
    recommended: "WARBEAR MK1",
    xp: 260,
  },
];

/** The active mission is the first one not yet completed. */
export function activeMission(completed: string[]): MissionDef | null {
  return MISSIONS.find((m) => !completed.includes(m.id)) ?? null;
}
