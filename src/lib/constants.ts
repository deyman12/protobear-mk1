export const USERNAME = "protobearmk1";

export const HERO = {
  headline: "DEFENDING THE DIGITAL FRONTIER.",
  subtitle: "Small bear. Massive firewall.",
  cta: "ENTER THE CYBER ZONE",
};

export const FINAL = {
  headline: "THE INTERNET IS OUR TERRITORY.",
};

export interface Threat {
  id: string;
  name: string;
  code: string;
  severity: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  origin: string;
  vector: string;
  status: "TRACKING" | "CONTAINED" | "NEUTRALIZED";
}

export const THREATS: Threat[] = [
  { id: "T-019", name: "GhostPhish Swarm", code: "PHISH-9X", severity: "HIGH", origin: "10.44.7.19", vector: "Credential Harvest", status: "TRACKING" },
  { id: "T-023", name: "ColdRelay Botnet", code: "BOT-4C1", severity: "CRITICAL", origin: "185.203.114.6", vector: "DDoS Reflect", status: "CONTAINED" },
  { id: "T-031", name: "MirrorCraft Ransom", code: "CRY-7DR", severity: "HIGH", origin: "91.214.88.12", vector: "Payload Drop", status: "NEUTRALIZED" },
  { id: "T-047", name: "ZeroLatch Worm", code: "WORM-2Z", severity: "MODERATE", origin: "203.0.113.44", vector: "Lateral Move", status: "TRACKING" },
];

export interface KitItem {
  id: string;
  label: string;
  detail: string;
  specs: string[];
  origin: string;
}

export const KIT: KitItem[] = [
  {
    id: "helm",
    label: "MK1 Neuro-Helm",
    detail: "Threat-prediction optical canopy, 340° awareness.",
    specs: ["340° OPTICAL CANOPY", "0.2MS PREDICTION", "FUR-SEALED GRADE A"],
    origin: "Forged from Byte-Frost debris during the first cycle. The visor has never been cracked.",
  },
  {
    id: "plate",
    label: "Kevlar-Weave Chestplate",
    detail: "Reactive armor rated against intrusion payloads.",
    specs: ["REACTIVE WEAVE", "PAYLOAD-RATED", "HUG-CERTIFIED"],
    origin: "Reinforced after the ColdRelay siege — the dent above the core is a souvenir.",
  },
  {
    id: "belt",
    label: "Tactical Utility Belt",
    detail: "Field repo: ciphers, signal jammers, backup comms.",
    specs: ["6 CIPHER SLOTS", "SIGNAL JAMMER", "HONEY COMPARTMENT"],
    origin: "Standard Grid issue, modified: the sixth cipher slot was traded for honey storage.",
  },
  {
    id: "boots",
    label: "GRIDWALK Combat Boots",
    detail: "Magnetic tread for vertical server-cage traversal.",
    specs: ["MAG TREAD", "SILENT PROWL", "CYAN SOLE GLOW"],
    origin: "The soles glow because MK1 refuses to walk in the dark. Morale equipment.",
  },
  {
    id: "ak",
    label: "AK-CYBER Stylized Rifle",
    detail: "Fictional non-firing props. Idle-safe. Zero threat.",
    specs: ["DATA ROUNDS ONLY", "NEVER JAMMED", "COMPILED JUSTICE"],
    origin: "Assembled from a decommissioned firewall's remains. Fires compiled justice only.",
  },
];

export interface StatBlock {
  label: string;
  value: number;
  suffix?: string;
  detail: string;
}

export const STATS: StatBlock[] = [
  { label: "Threats Neutralized", value: 14832, suffix: "+", detail: "Hostile incursions resolved in the last cycle." },
  { label: "Systems Defended", value: 972, detail: "Edge, cloud and on-prem fleets under watch." },
  { label: "Mean Response", value: 340, suffix: "ms", detail: "From detection signal to automated counter." },
  { label: "Uptime", value: 99.99, suffix: "%", detail: "Continuous perimeter monitoring." },
];
