/**
 * miniAudio — zero-asset synthesized SFX via Web Audio.
 * Everything is generated from oscillators + noise bursts, so the site stays
 * fully offline. The AudioContext is created lazily on the first user gesture
 * (autoplay policy); a global mute persists to localStorage.
 */

export type Cue =
  | "blip"        // UI hover
  | "click"       // UI press
  | "toggle"      // switch
  | "clack"       // terminal key / typing hit
  | "tick"        // tiny tick
  | "zap"         // weapon fire
  | "pop"         // small target destroyed
  | "boom"        // impact / explosion
  | "purge"       // word purged (asc arp)
  | "chime"       // achievement / record
  | "pickup"      // shard collected
  | "alert"       // wave / critical warning
  | "deny"        // invalid action
  | "land"        // mascot touchdown
  | "whoosh"      // fly-by
  | "growl"       // MK1 leitmotif
  | "gameover";   // run ended

const STORE_KEY = "pbmk1:muted";

interface ToneOpts {
  vol?: number;
  delay?: number;
  filter?: { type: BiquadFilterType; freq: number };
}

class MiniAudio {
  muted = false;
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  constructor() {
    if (typeof localStorage !== "undefined") {
      this.muted = localStorage.getItem(STORE_KEY) === "1";
    }
  }

  /** Create/resume the context. Safe to call repeatedly; call from a user gesture. */
  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const master = this.ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.5;
    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -18;
    limiter.ratio.value = 8;
    master.connect(limiter);
    limiter.connect(this.ctx.destination);
    this.out = master;

    // shared noise buffer (1s of white noise)
    const len = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (m) this.stopAmbience();
    try {
      localStorage.setItem(STORE_KEY, m ? "1" : "0");
    } catch {
      /* private mode */
    }
    if (this.out) this.out.gain.value = m ? 0 : 0.5;
  }

  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.ctx || !this.out || this.muted) return null;
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return { ctx: this.ctx, out: this.out };
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    vol: number,
    opts: ToneOpts = {},
  ) {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (opts.filter) {
      const f = ctx.createBiquadFilter();
      f.type = opts.filter.type;
      f.frequency.value = opts.filter.freq;
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(out);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  private burst(
    dur: number,
    vol: number,
    opts: ToneOpts & { lp?: number; hp?: number } = {},
  ) {
    const r = this.ready();
    if (!r || !this.noiseBuf) return;
    const { ctx, out } = r;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    let node: AudioNode = src;
    if (opts.hp) {
      const f = ctx.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = opts.hp;
      node.connect(f);
      node = f;
    }
    if (opts.lp) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = opts.lp;
      node.connect(f);
      node = f;
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    node.connect(g);
    g.connect(out);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  // ---- environment ambience: layered synth beds per sector theme ----
  private ambienceNodes: { stop: () => void } | null = null;
  private ambienceMode = "";

  /** Cross-fades to the ambience bed for the given theme. No-op when muted
   *  or before unlock. Nodes stop cleanly on theme switch/unlock loss. */
  startAmbience(mode: "grid" | "frost" | "shadow" | "forge") {
    if (this.ambienceMode === mode) return;
    this.stopAmbience();
    this.ambienceMode = mode;
    const r = this.ready();
    if (!r || !this.noiseBuf) return;
    const { ctx, out } = r;
    const stoppables: { stop: (t: number) => void }[] = [];
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 2.4); // slow fade-in
    gain.connect(out);

    const osc = (type: OscillatorType, freq: number, vol: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = vol;
      o.connect(g);
      g.connect(gain);
      o.start();
      stoppables.push(o);
      return o;
    };
    const noise = (lp: number, vol: number, lfoRate?: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf!;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = lp;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(f);
      f.connect(g);
      g.connect(gain);
      src.start();
      stoppables.push(src);
      if (lfoRate) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = lfoRate;
        lg.gain.value = lp * 0.4;
        lfo.connect(lg);
        lg.connect(f.frequency);
        lfo.start();
        stoppables.push(lfo);
      }
    };

    if (mode === "grid") {
      osc("sine", 55, 0.06); // electrical hum
      osc("sine", 110.3, 0.025);
      noise(900, 0.012); // server air
    } else if (mode === "frost") {
      noise(520, 0.05, 0.11); // cold wind (LFO on the filter)
      osc("sine", 220.5, 0.012);
    } else if (mode === "shadow") {
      osc("sine", 41, 0.09); // low stealth pulse
      osc("triangle", 82.4, 0.018);
    } else {
      // forge: machinery rumble + periodic knock
      noise(240, 0.075);
      osc("sawtooth", 36, 0.03);
      const knock = ctx.createOscillator();
      const kg = ctx.createGain();
      knock.type = "square";
      knock.frequency.value = 0.45;
      const kg2 = ctx.createGain();
      kg2.gain.value = 0.012;
      knock.connect(kg);
      kg.connect(kg2.gain);
      kg2.connect(gain);
      knock.start();
      stoppables.push(knock);
    }

    this.ambienceNodes = {
      stop: () => {
        try {
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
          stoppables.forEach((n) => n.stop(ctx.currentTime + 1.3));
        } catch {
          /* already stopped */
        }
      },
    };
  }

  stopAmbience() {
    this.ambienceNodes?.stop();
    this.ambienceNodes = null;
    this.ambienceMode = "";
  }

  play(cue: Cue, vol = 1) {
    switch (cue) {
      case "blip":
        this.tone("sine", 900, 1400, 0.07, 0.12 * vol);
        break;
      case "click":
        this.tone("square", 260, 170, 0.05, 0.12 * vol);
        this.burst(0.03, 0.05 * vol, { hp: 3000 });
        break;
      case "toggle":
        this.tone("sine", 170, 120, 0.09, 0.16 * vol);
        break;
      case "clack":
        this.burst(0.025, 0.09 * vol, { hp: 2500 });
        this.tone("square", 640 + Math.random() * 160, 480, 0.02, 0.04 * vol);
        break;
      case "tick":
        this.tone("square", 1250, 1250, 0.015, 0.05 * vol);
        break;
      case "zap":
        this.tone("sawtooth", 950, 160, 0.13, 0.16 * vol, { filter: { type: "lowpass", freq: 3200 } });
        this.burst(0.07, 0.06 * vol, { hp: 1400 });
        break;
      case "pop":
        this.tone("sine", 420, 90, 0.1, 0.14 * vol);
        this.burst(0.06, 0.08 * vol, { lp: 2400 });
        break;
      case "boom":
        this.burst(0.3, 0.24 * vol, { lp: 900 });
        this.tone("sine", 130, 40, 0.32, 0.26 * vol);
        break;
      case "purge":
        this.tone("sine", 1318, 1318, 0.09, 0.1 * vol);
        this.tone("sine", 1760, 1760, 0.14, 0.1 * vol, { delay: 0.07 });
        break;
      case "chime":
        [523, 659, 784].forEach((f, i) =>
          this.tone("sine", f, f, 0.22, 0.09 * vol, { delay: i * 0.06 }),
        );
        break;
      case "pickup":
        this.tone("sine", 1180, 1760, 0.08, 0.1 * vol);
        break;
      case "alert":
        this.tone("square", 660, 660, 0.09, 0.07 * vol);
        this.tone("square", 520, 520, 0.12, 0.07 * vol, { delay: 0.11 });
        break;
      case "deny":
        this.tone("square", 170, 140, 0.16, 0.12 * vol);
        break;
      case "land":
        this.tone("sine", 220, 90, 0.09, 0.12 * vol);
        this.burst(0.04, 0.05 * vol, { lp: 1200 });
        break;
      case "whoosh":
        this.burst(0.16, 0.07 * vol, { lp: 1600, hp: 300 });
        break;
      case "growl":
        this.tone("sawtooth", 84, 46, 0.4, 0.2 * vol, { filter: { type: "lowpass", freq: 240 } });
        this.burst(0.32, 0.09 * vol, { lp: 400 });
        break;
      case "gameover":
        [392, 311, 233].forEach((f, i) =>
          this.tone("triangle", f, f * 0.97, 0.24, 0.12 * vol, { delay: i * 0.14 }),
        );
        break;
    }
  }
}

export const audio = new MiniAudio();

// unlock on the first gesture anywhere (autoplay policy)
if (typeof window !== "undefined") {
  const unlock = () => audio.init();
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });
}
