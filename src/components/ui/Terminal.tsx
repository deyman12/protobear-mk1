import { useEffect, useRef, useState } from "react";
import { USERNAME } from "@/lib/constants";
import { useProgress, clearanceFor } from "@/state/progress";
import { activeMission, MISSIONS } from "@/content/missions";
import { getCharacter } from "@/content/characters";
import { useCharacterSelection } from "@/state/showcase";
import { audio } from "@/audio/miniAudio";
import { announce } from "@/state/announcer";
import { launchIntent } from "@/state/launchIntent";

const BOOT_LINES = [
  { text: `> connecting to grid://${USERNAME}.mk1 ...`, kind: "" },
  { text: "> auth handshake ......... OK", kind: "" },
  { text: "> firewall: MASSIVE (compressed, cute)", kind: "" },
  { text: "> scanning perimeter for malicious actors ...", kind: "" },
  { text: "> 4 threats detected — deploying countermeasures.", kind: "" },
  { text: "> status: DEFENDING THE DIGITAL FRONTIER.", kind: "text-amber" },
];

interface Entry {
  text: string;
  done: boolean;
  kind?: string;
}

interface CmdLine {
  text: string;
  kind?: string;
}

export function Terminal() {
  const [lines, setLines] = useState<Entry[]>([]);
  const [progress, setProgress] = useState(0);
  const idx = useRef(0);
  const timer = useRef<number | null>(null);
  const [cmdLog, setCmdLog] = useState<CmdLine[]>([]);
  const [input, setInput] = useState("");
  const character = getCharacter(useCharacterSelection().id);
  const progressState = useProgress();
  const clearance = clearanceFor(progressState.xp);
  const mission = activeMission(progressState.missions);

  // scripted cold-boot log
  useEffect(() => {
    let char = 0;
    const tick = () => {
      const line = BOOT_LINES[idx.current];
      if (char <= line.text.length) {
        setLines((prev) => {
          const next = [...prev];
          next[idx.current] = { text: line.text.slice(0, char), done: false, kind: line.kind };
          return next;
        });
        char++;
        timer.current = window.setTimeout(tick, 16 + Math.random() * 26);
      } else {
        setLines((prev) => {
          const next = [...prev];
          next[idx.current] = { text: line.text, done: true, kind: line.kind };
          return next;
        });
        idx.current++;
        if (idx.current < BOOT_LINES.length) {
          char = 0;
          setProgress(idx.current / BOOT_LINES.length);
          timer.current = window.setTimeout(tick, 220);
        } else {
          setProgress(1);
        }
      }
    };
    timer.current = window.setTimeout(tick, 300);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    audio.play("clack", 0.6);
    const out: CmdLine[] = [{ text: `> ${trimmed}`, kind: "text-white/55" }];
    const [cmd] = trimmed.toLowerCase().split(/\s+/);
    switch (cmd) {
      case "help":
        out.push({ text: "status · missions · sentinel · deploy · clear", kind: "text-cyan" });
        break;
      case "status":
        out.push({ text: `clearance ${clearance} · xp ${progressState.xp}`, kind: "text-cyan" });
        out.push({ text: `sentinel on duty: ${character.name} (${character.designation})`, kind: "" });
        break;
      case "missions":
        for (const m of MISSIONS) {
          const done = progressState.missions.includes(m.id);
          out.push({
            text: `${done ? "[✓]" : "[ ]"} ${m.code} ${m.name} — ${m.metricLabel} ≥ ${m.target}`,
            kind: done ? "text-cyan" : "",
          });
        }
        break;
      case "sentinel":
        out.push({
          text: `${character.name} — on duty. feed schedule: never. honey reserves: classified.`,
          kind: "",
        });
        break;
      case "deploy": {
        if (mission) {
          out.push({ text: `deploying to ${mission.simName}…`, kind: "text-amber" });
          // Same deep-launch path the Command Deck and Threat Intel use: the
          // intent survives if the arcade window is closed, the event lands
          // if it is already open. A terminal command must never do nothing.
          launchIntent.set(mission.sim);
          window.dispatchEvent(new CustomEvent("pbmk1:launch-sim", { detail: mission.sim }));
          void import("@/os/osStore").then(({ osStore }) => osStore.open("arcade"));
        } else {
          out.push({ text: "all missions complete. the Grid is quiet.", kind: "text-cyan" });
        }
        break;
      }
      case "clear":
        setCmdLog([]);
        return;
      default:
        out.push({ text: `unknown command: ${cmd} — try 'help'`, kind: "text-amber" });
    }
    setCmdLog((prev) => [...prev, ...out]);
    // Speak the outcome, not the transcript: the visual log is aria-live=off.
    announce(out.map((l) => l.text.replace(/^> /, "")).join(". "));
  };

  const booted = progress >= 1;

  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-cyan/25 bg-black/60 shadow-[0_0_40px_rgb(var(--pb-cyan)/0.12)]">
      <div className="flex items-center gap-2 border-b border-cyan/20 px-4 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-amber" />
        <span className="h-2.5 w-2.5 rounded-full bg-cyan" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="ml-2 font-mono text-[11px] tracking-widest text-white/55">
          {USERNAME}@grid:~$
        </span>
      </div>
      <div className="min-h-[11rem] px-4 py-4 font-mono text-[12px] leading-6 sm:text-sm" aria-live="off">
        {lines.map((l, i) => (
          <div key={i} className={l.done ? l.kind || "text-white/60" : "text-cyan text-glow"}>
            {l.text}
            {i === lines.length - 1 && !l.done && <span className="animate-blink">▊</span>}
          </div>
        ))}
        {booted && (
          <>
            <div className="text-amber">{">"} system ready. type `help` for commands.</div>
            {cmdLog.map((c, i) => (
              <div key={`c${i}`} className={c.kind || "text-white/55"}>
                {c.text}
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const raw = input;
                setInput("");
                runCommand(raw);
              }}
            >
              <input
                aria-label="Grid terminal command"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="mt-1 w-full bg-transparent font-mono text-[12px] text-cyan outline-none placeholder:text-white/55"
                placeholder="> type a command… (help)"
                enterKeyHint="send"
              />
            </form>
          </>
        )}
      </div>
      <div className="h-px w-full bg-cyan/10">
        <div
          className="h-px bg-cyan transition-[width] duration-300"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}
