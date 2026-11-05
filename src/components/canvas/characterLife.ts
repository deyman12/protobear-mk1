import * as THREE from "three";

/**
 * Character life controller — the single writer for every procedural pose
 * offset on the authored bear. The baked GLB idle (AnimationMixer) owns the
 * base pose; this layer runs AFTER the mixer each frame and adds:
 *
 *   blink        eye meshes scale.y envelope (random 2.4-5.6s, double-blinks)
 *   ear twitch   ear mesh rotation pulse (random 4-9s, on pet-feed too)
 *   head track   clamped, damped yaw/pitch toward the pointer
 *   inspect      intentional weapon-inspect on a slow scheduler (20-38s)
 *   deploy       event-driven ready-pose snap (sim launch)
 *
 * Coordination contract: inspect and deploy are exclusive MODES (deploy
 * preempts inspect); tracking/blink/twitch keep running but their head
 * contribution is scaled by (1 - modeWeight) so nothing fights the pose.
 * Reduced-motion disables tracking + inspect (blink and the baked breath
 * stay — they are imperceptible-motion, not movement).
 */

export interface LifeInput {
  pointerX: number; // normalized -1..1
  pointerY: number;
  reduced: boolean;
  tracking: boolean;
  gameOpen: boolean;
  dt: number;
  t: number;
}

export interface LifeOutput {
  headYaw: number;
  headPitch: number;
  blink: number; // 1 = open … 0 = closed
  earL: number; // additive rotation.z
  earR: number;
  inspectWeight: number;
  deployWeight: number;
  armVariant: "inspect" | null; // arms move ONLY for the inspect variant
}

type Mode = "idle" | "variant" | "deploy";
type Variant = "inspect" | "scanWide" | "lookUp";

const pickVariant = (last: Variant | null, rng: () => number): Variant => {
  // never the same variant twice in a row (constraint 3: non-repetitive)
  const all: Variant[] = ["inspect", "scanWide", "lookUp"];
  const pool: Variant[] = all.filter((v) => v !== last);
  const weights = [0.45, 0.3, 0.25];
  let roll = rng();
  for (let i = 0; i < pool.length; i++) {
    if (roll < weights[i]) return pool[i];
    roll -= weights[i];
  }
  return pool[pool.length - 1];
};

const VARIANT_DURATION: Record<Variant, number> = {
  inspect: 2.8,
  scanWide: 3.4,
  lookUp: 2.2,
};

const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class LifeController {
  private mode: Mode = "idle";
  private variant: Variant | null = null;
  private lastVariant: Variant | null = null;
  private modeT = 0; // seconds since mode start
  private inspectWeight = 0;
  private deployWeight = 0;
  private nextVariantAt = rand(18, 30);

  private blinkT = rand(2.4, 5.6);
  private blinkAge = -1; // -1 = not blinking
  private blinkDouble = false;
  private blinkSecond = false;

  private twitchT = rand(4, 9);
  private twitchSide: 0 | 1 | 2 = 0; // 0 none, 1 L, 2 R
  private twitchAge = -1;

  private yaw = 0;
  private pitch = 0;

  // persistent output — mutated in place, never reallocated (no per-frame GC)
  private readonly _out: LifeOutput = { headYaw: 0, headPitch: 0, blink: 1, earL: 0, earR: 0, inspectWeight: 0, deployWeight: 0, armVariant: null };

  private onFeed = () => {
    // feeding always earns an ear reaction
    this.twitchSide = Math.random() < 0.5 ? 1 : 2;
    this.twitchAge = 0;
  };

  constructor() {
    window.addEventListener("pbmk1:pet-feed", this.onFeed);
  }

  dispose() {
    window.removeEventListener("pbmk1:pet-feed", this.onFeed);
  }

  /** External trigger (sim launch) — preempts any running inspect. */
  deploy() {
    this.mode = "deploy";
    this.modeT = 0;
  }

  get output(): LifeOutput {
    return this._out;
  }

  /** QA/integration hook — deterministically trigger a blink now. */
  forceBlink() {
    this.blinkAge = 0;
    this.blinkDouble = false;
    this.blinkSecond = false;
  }

  update(input: LifeInput): LifeOutput {
    const { dt } = input;
    this.modeT += dt;

    const lifeless = input.reduced;
    const canTrack = input.tracking && !input.gameOpen && !lifeless;
    const canInspect = !lifeless;

    // ---------- mode scheduler ----------
    if (this.mode === "idle" && canInspect && this.modeT > this.nextVariantAt) {
      this.variant = pickVariant(this.lastVariant, Math.random);
      this.lastVariant = this.variant;
      this.mode = "variant";
      this.modeT = 0;
      this.nextVariantAt = rand(24, 40);
    }
    if (this.mode === "variant" && this.variant && this.modeT > VARIANT_DURATION[this.variant]) {
      this.mode = "idle";
      this.variant = null;
      this.modeT = 0;
    }
    if (this.mode === "deploy" && this.modeT > 1.5) {
      this.mode = "idle";
      this.modeT = 0;
    }

    // ---------- mode weights ----------
    const inspectTarget = this.mode === "variant" && this.variant === "inspect" ? 1 : 0;
    const deployTarget = this.mode === "deploy" ? 1 : 0;
    this.inspectWeight = damp(this.inspectWeight, inspectTarget, 6, dt);
    this.deployWeight = damp(this.deployWeight, deployTarget, 10, dt);

    // ---------- head tracking (damped, clamped, context-aware) ----------
    const trackTargetYaw = canTrack ? input.pointerX * 0.34 : 0;
    const trackTargetPitch = canTrack ? -input.pointerY * 0.2 : 0;
    this.yaw = damp(this.yaw, THREE.MathUtils.clamp(trackTargetYaw, -0.34, 0.34), 4.5, dt);
    this.pitch = damp(this.pitch, THREE.MathUtils.clamp(trackTargetPitch, -0.2, 0.18), 4.5, dt);
    // modes own the head while active
    const headOwn = Math.max(this.inspectWeight, this.deployWeight);
    const yaw = this.yaw * (1 - headOwn);
    const pitch = this.pitch * (1 - headOwn);

    // ---------- variant pose curves (each intentional, none a demo loop) ----------
    const dur = this.variant ? VARIANT_DURATION[this.variant] : 1;
    const phase = this.mode === "variant" ? Math.min(1, this.modeT / dur) : 0;
    const bell = Math.sin(Math.min(1, phase) * Math.PI) ** 0.7; // ease in-out, hold-shape
    let inspectPose = 0;
    let scanYaw = 0;
    let lookPitch = 0;
    if (this.mode === "variant") {
      if (this.variant === "inspect") {
        inspectPose = bell;
      } else if (this.variant === "scanWide") {
        // perimeter sweep: left → right → center, damped by the bell
        scanYaw = bell * Math.sin(phase * Math.PI * 2 - Math.PI / 2) * 0.55;
      } else {
        // lookUp: brief sky check with a small settle overshoot
        lookPitch = bell * 0.3 * (phase < 0.85 ? 1 : 0.6);
      }
    }

    // ---------- blink ----------
    this.blinkT -= dt;
    if (this.blinkT <= 0 && this.blinkAge < 0) {
      this.blinkAge = 0;
      this.blinkDouble = Math.random() < 0.3;
    }
    let blink = 1;
    if (this.blinkAge >= 0) {
      this.blinkAge += dt;
      const dur = 0.13;
      blink = 1 - Math.sin(Math.min(1, this.blinkAge / dur) * Math.PI);
      if (this.blinkAge >= dur) {
        if (this.blinkDouble && !this.blinkSecond) {
          this.blinkSecond = true; // gap-free second blink of a double
          this.blinkAge = 0;
        } else {
          this.blinkAge = -1;
          this.blinkDouble = false;
          this.blinkSecond = false;
          this.blinkT = rand(2.4, 5.6);
        }
      }
    }

    // ---------- ear twitch ----------
    this.twitchT -= dt;
    if (this.twitchT <= 0 && this.twitchAge < 0) {
      this.twitchSide = Math.random() < 0.5 ? 1 : 2;
      this.twitchAge = 0;
      this.twitchT = rand(4, 9);
    }
    let earL = 0;
    let earR = 0;
    if (this.twitchAge >= 0) {
      this.twitchAge += dt;
      const pulse = Math.sin(Math.min(1, this.twitchAge / 0.28) * Math.PI) * 0.22;
      if (this.twitchSide === 1) earL = pulse;
      else earR = -pulse;
      if (this.twitchAge >= 0.28) this.twitchAge = -1;
    }

    const o = this._out;
    o.headYaw = yaw + this.inspectWeight * inspectPose * -0.25 + scanYaw * 0.5; // weapon look-down + perimeter sweep
    o.headPitch = pitch + this.inspectWeight * inspectPose * 0.12 + lookPitch * 0.8;
    o.blink = blink;
    o.earL = earL;
    o.earR = earR;
    o.inspectWeight = this.variant === "inspect" ? inspectPose : 0;
    o.deployWeight = this.deployWeight;
    o.armVariant = o.inspectWeight > 0.001 ? "inspect" : null;
    return o;
  }
}
