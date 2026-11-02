export type GameId = "packet-storm" | "grid-runner" | "purge-protocol";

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
    controls: "HOLD / SPACE to thrust · release to fall",
    training: "Fine motor control under load",
  },
  {
    id: "purge-protocol",
    title: "PURGE PROTOCOL",
    tagline: "Type hostile payloads out of existence.",
    controls: "TYPE the payloads · first key locks target",
    training: "Clean hands, clean entries",
  },
];
