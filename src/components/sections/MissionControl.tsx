import { motion } from "framer-motion";
import { RadarChart } from "./RadarChart";
import { STATS } from "@/lib/constants";
import { DecodeText } from "@/components/ui/DecodeText";
import { audio } from "@/audio/miniAudio";
import { useProgress, clearanceProgress } from "@/state/progress";
import { activeMission } from "@/content/missions";
import { dailyChallenge, utcDateKey } from "@/lib/daily";
import { dailyStore } from "@/state/daily";
import { useUnlockedAchievements, ACHIEVEMENTS } from "@/state/achievements";
import { useDiscovered } from "@/state/bestiary";
import { medalSummary } from "@/state/commendations";
import { getHighScore } from "@/games/engine";
import { GAMES } from "@/content/games";
import { useShowcaseSelection } from "@/state/showcase";
import { CHARACTERS } from "@/content/characters";
import { ENVIRONMENTS } from "@/content/environments";
import { ServiceCardButton } from "@/components/ui/ServiceCard";
import { useShell } from "@/os/shell";
import { launchIntent } from "@/state/launchIntent";

/**
 * // 01 — COMMAND DECK
 *
 * Real operative state first (brief §8.3): who you are, your clearance, the
 * active mission, the daily directive, your records. World statistics appear
 * only as clearly-labeled lore — never as fake live telemetry.
 */

/** Compact real-state cell. */
function StatCell({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded border border-white/10 bg-void/40 px-3 py-2.5">
      <div className="font-mono text-[10px] tracking-[0.25em] text-white/55">{label}</div>
      <div className={`mt-1 font-display text-xl font-bold ${accent ? "text-amber" : "text-white/90"}`}>{value}</div>
    </div>
  );
}

function CommandDeckBody() {
  const progress = useProgress();
  const clearance = clearanceProgress(progress.xp);
  const mission = activeMission(progress.missions);
  const unlocked = useUnlockedAchievements();
  const discovered = useDiscovered();
  const { characterId, environmentId } = useShowcaseSelection();
  const character = CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0];
  const environment = ENVIRONMENTS.find((e) => e.id === environmentId) ?? ENVIRONMENTS[0];
  const { embedded } = useShell();

  const ch = dailyChallenge(utcDateKey());
  const dailyDone = dailyStore.isDone();
  const medals = medalSummary(Object.fromEntries(GAMES.map((g) => [g.id, getHighScore(g.id)])));
  const pct = Math.min(100, Math.round(((progress.xp - clearance.floor) / Math.max(1, clearance.ceil - clearance.floor)) * 100));

  const deploy = () => {
    audio.play("deploy", 0.9);
    // "DEPLOY TO SIM" means the mission's sim, not the arcade's front page.
    // The intent covers the case where the arcade window is not mounted yet.
    if (mission) {
      launchIntent.set(mission.sim);
      window.dispatchEvent(new CustomEvent("pbmk1:launch-sim", { detail: mission.sim }));
    }
    if (embedded) {
      // OS mode: bring the arcade app up on top
      void import("@/os/osStore").then(({ osStore }) => osStore.open("arcade"));
    } else {
      document.getElementById("arcade")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="space-y-5">
      {/* operative line — who you are right now */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan/25 bg-charcoal/70 px-5 py-4">
        <div className="flex items-center gap-3">
          <span
            className="h-3 w-3 rounded-full"
            style={{ background: character.emissive, boxShadow: `0 0 12px ${character.emissive}` }}
          />
          <div>
            <div className="font-display text-base font-bold text-white/95">{character.name}</div>
            <div className="font-mono text-[10px] tracking-[0.25em] text-white/55">
              {character.designation} · SECTOR: {environment.name}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <ServiceCardButton />
        </div>
      </div>

      {/* clearance */}
      <div className="rounded-lg border border-white/10 bg-charcoal/50 px-5 py-4">
        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.25em]">
          <span className="text-cyan">CLEARANCE LVL {clearance.level}</span>
          <span className="text-white/55">
            {progress.xp.toLocaleString("en-US")} XP · NEXT AT {clearance.ceil.toLocaleString("en-US")}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
          <div className="h-full rounded-full bg-cyan shadow-[0_0_10px_rgb(var(--pb-cyan))]" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* active mission — the one real next action */}
      {mission ? (
        <div className="relative overflow-hidden rounded-lg border border-amber/40 bg-charcoal/70 p-5">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-14 animate-sweep bg-gradient-to-b from-amber/10 to-transparent" />
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.3em]">
            <span className="text-amber">ACTIVE MISSION — {mission.code}</span>
            <span className="text-white/55">THREAT: {mission.threat}</span>
          </div>
          <h3 className="mt-2 font-display text-lg font-bold text-white/95">{mission.name}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-white/55">{mission.objective}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 font-mono text-[10px] tracking-[0.2em] text-white/55">
            <span>SIM: <span className="text-cyan">{mission.simName}</span></span>
            <span>OBJECTIVE: <span className="text-amber">{mission.metricLabel} ≥ {mission.target}</span></span>
            <span>REWARD: <span className="text-amber">+{mission.xp} XP</span></span>
          </div>
          <button
            onClick={deploy}
            onMouseEnter={() => audio.play("blip", 0.5)}
            className="mt-4 rounded-sm border border-amber/50 px-5 py-2 font-mono text-[10px] tracking-[0.3em] text-amber transition-all hover:bg-amber/10 hover:shadow-[0_0_22px_rgb(var(--pb-amber)/0.35)]"
          >
            ▸ DEPLOY TO SIM
          </button>
        </div>
      ) : (
        <div className="rounded-lg border border-cyan/30 bg-charcoal/50 p-5 font-mono text-[11px] tracking-[0.2em] text-cyan/80">
          ◆ ALL MISSIONS CLEAR — THE GRID IS QUIET. FOR NOW.
        </div>
      )}

      {/* daily directive — today's seeded challenge */}
      <div className={`rounded-lg border p-4 ${dailyDone ? "border-cyan/25 bg-charcoal/40" : "border-cyan/40 bg-charcoal/60"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.3em]">
          <span className="text-cyan">DAILY DIRECTIVE — {ch.simName}</span>
          <span className={dailyDone ? "text-cyan" : "text-white/55"}>{dailyDone ? "◆ CLEARED TODAY" : "PENDING"}</span>
        </div>
        <div className="mt-1.5 font-mono text-[11px] tracking-[0.15em] text-white/60">
          {ch.objective} · <span className="text-amber">+{ch.xp} XP</span>
        </div>
      </div>

      {/* real records */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCell label="MISSIONS CLEARED" value={String(progress.missions.length)} />
        <StatCell label="COMMENDATIONS" value={`${unlocked.length}/${ACHIEVEMENTS.length}`} />
        <StatCell label="HOSTILES CATALOGED" value={String(discovered.length)} accent />
        <StatCell label="MEDALS" value={`${medals.gold}◆ ${medals.silver}◈ ${medals.bronze}◇`} />
      </div>

      {/* world lore — clearly labeled, static, no fake-live pretense */}
      <div className="rounded-lg border border-white/10 bg-charcoal/40 px-5 py-4">
        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.3em] text-white/55">
          <span>GRID VITALS — RECORDED LORE · CYCLE 7741</span>
          <span className="text-white/55">NOT TELEMETRY</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label}>
              <div className="font-mono text-[10px] tracking-[0.2em] text-white/55">{s.label.toUpperCase()}</div>
              <div className="font-display text-base font-bold text-white/60">
                {s.value.toLocaleString("en-US")}
                {s.suffix}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ambient radar */}
      <div className="grid place-items-center pb-2">
        <RadarChart />
      </div>
    </div>
  );
}

/** Page section (scroll shell) vs app body (OS shell). */
export function MissionControl() {
  const { embedded } = useShell();

  if (embedded) {
    return (
      <section id="mission" className="relative px-5 py-6">
        <div className="mx-auto max-w-3xl">
          <CommandDeckBody />
        </div>
      </section>
    );
  }

  return (
    <section id="mission" className="relative px-5 py-28">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >
          <p className="font-mono text-xs tracking-[0.4em] text-cyan">// 01 — MISSION CONTROL</p>
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
            <DecodeText text="Threat grid online." delay={0.15} />
          </h2>
        </motion.div>
        <div className="mt-14">
          <CommandDeckBody />
        </div>
      </div>
    </section>
  );
}
