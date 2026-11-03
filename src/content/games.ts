export type GameId =
  | "packet-storm"
  | "grid-runner"
  | "purge-protocol"
  | "void-sweeper"
  | "firewall-routing";

export interface GameMeta {
  id: GameId;
  title: string;
  tagline: string;
  controls: string;
  training: string;
}

export const GAMES: GameMeta[] = [
  {
    id: "packet-storm",
    title: "PACKET STORM",
    tagline: "Hostile packets inbound. The datacore is yours to lose.",
    controls: "AIM mouse/touch · HOLD to fire",
    training: "Reflex + target priority",
  },
  {
    id: "grid-runner",
    title: "GRIDRUNNER",
    tagline: "Thread the firewall at full burn. Bank every shard.",
    controls: "TAP / SPACE to fly · hold for sustained thrust",
    training: "Rhythm under pressure",
  },
  {
    id: "purge-protocol",
    title: "PURGE PROTOCOL",
    tagline: "Type hostile payloads out of existence.",
    controls: "TYPE the payloads · first key locks target · 1/2/3 = threat level",
    training: "Clean hands, clean entries",
  },
  {
    id: "void-sweeper",
    title: "VOID SWEEPER",
    tagline: "Ten hostiles, two bosses, ten pickups. Sweep it.",
    controls: "MOVE pointer/WASD · HOLD to fire · glyphs = different pickups",
    training: "Target tracking under swarm pressure",
  },
  {
    id: "firewall-routing",
    title: "FIREWALL ROUTING",
    tagline: "The routing matrix is scrambled. Feed the servers before the rot wins.",
    controls: "CLICK tiles to rotate · energize all 3 servers in time",
    training: "Spatial reasoning against the clock",
  },
];
