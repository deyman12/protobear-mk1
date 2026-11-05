import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CharacterDefinition } from "@/content/characters";
import { LifeController, type LifeOutput } from "./characterLife";
import { lifePrefs } from "@/state/lifePrefs";
import { useMouseRef } from "@/hooks/useMouse";
import warbearUrl from "@/assets/models/warbear.glb";
import frostUrl from "@/assets/models/frost.glb";
import shadowUrl from "@/assets/models/shadow.glb";
import titanUrl from "@/assets/models/titan.glb";

/**
 * The authored MK1 — a rigged, skinned GLB from the Blender character
 * pipeline (tools/blender/build_bear.py) with a baked idle animation,
 * replacing the procedural primitive build in the scenes. The procedural
 * bear remains the fallback while the model streams (and lives on as the
 * MK0 hologram concept).
 *
 * LIFE PASS: a LifeController runs after the AnimationMixer every frame and
 * is the single writer of all procedural offsets — blink (eye meshes),
 * ear twitch (ear meshes), clamped head tracking, weapon-inspect and deploy
 * modes on the arm bones. Reduced-motion keeps the baked breath + blink and
 * drops tracking/inspect.
 */

const URLS: Record<string, string> = {
  warbear: warbearUrl,
  frost: frostUrl,
  shadow: shadowUrl,
  titan: titanUrl,
};

function GLBInstance({ url, reduced, emissive }: { url: string; reduced: boolean; emissive: string }) {
  // skeleton-safe clone so the backdrop and the Archive can mount instances
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => skeletonClone(scene), [scene]);
  const group = useRef<THREE.Group>(null);
  const { actions, names } = useAnimations(cloned.animations, group);
  const mouse = useMouseRef();

  // ---- life-layer targets, resolved once per instance ----
  const rig = useMemo(() => {
    const bones: Record<string, THREE.Bone> = {};
    const meshes: Record<string, THREE.Mesh> = {};
    const eyeBase: Record<string, number> = {};
    cloned.traverse((o) => {
      const sk = o as THREE.SkinnedMesh;
      if (sk.isSkinnedMesh && sk.skeleton && !bones.head) {
        for (const b of sk.skeleton.bones) bones[b.name] = b;
      }
      const m = o as THREE.Mesh;
      if (m.isMesh && /^(eyeL|eyeR|earL|earR)$/.test(m.name)) {
        meshes[m.name] = m;
        if (/^eye/.test(m.name)) eyeBase[m.name] = m.scale.y; // authored node scale
      }
    });
    return { bones, meshes, eyeBase };
  }, [cloned]);

  const life = useMemo(() => new LifeController(), []);

  // emissive armor accents follow the variant's identity color
  useEffect(() => {
    cloned.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const mat = m as THREE.MeshStandardMaterial;
        if (mat?.name?.toLowerCase().includes("emit")) {
          mat.emissive.setStyle(emissive);
          mat.color.setStyle(emissive);
        }
      }
    });
  }, [cloned, emissive]);

  // base idle
  useEffect(() => {
    const idle = names.find((n) => /idle/i.test(n)) ?? names[0];
    const action = idle ? actions[idle] : undefined;
    if (action) {
      action.reset().fadeIn(0.4).play();
      if (reduced) action.paused = true;
    }
    return () => {
      if (action) action.stop();
    };
  }, [actions, names, reduced]);

  // deploy trigger comes from the arcade's launch flow
  useEffect(() => {
    const onDeploy = () => life.deploy();
    window.addEventListener("pbmk1:deploy-pose", onDeploy);
    return () => window.removeEventListener("pbmk1:deploy-pose", onDeploy);
  }, [life]);

  // ---- the life layer: runs after the mixer, one writer per bone ----
  const out = useRef<LifeOutput | null>(null);
  useFrame((_, dt) => {
    const wq = window as unknown as Record<string, number>;
    wq.__pbLifeFrames = (wq.__pbLifeFrames ?? 0) + 1;
    const d = Math.min(dt, 1 / 20);
    if (d <= 0) return;
    const o = life.update({
      pointerX: mouse.x, // already normalized -1..1 by MouseProvider
      pointerY: mouse.y,
      reduced,
      tracking: lifePrefs.get(),
      gameOpen: document.body.dataset.arcadeOpen === "1",
      dt: d,
      t: 0,
    });
    out.current = o; // persistent object from the controller

    // head bone — additive on top of the baked idle
    const head = rig.bones["head"];
    if (head) {
      head.rotation.y += o.headYaw;
      head.rotation.x += o.headPitch;
    }
    // inspect/deploy: right arm raises the weapon, left arm counter-leans
    const ua = rig.bones["upArmR"];
    const fa = rig.bones["foreArmR"];
    const w = o.inspectWeight;
    if (ua) {
      ua.rotation.z -= w * 0.85;
      ua.rotation.x -= w * 0.35;
    }
    if (fa) {
      fa.rotation.x += w * 1.5;
      fa.rotation.y += w * 0.2;
    }
    const deploy = o.deployWeight;
    if (ua && deploy > 0.01) {
      ua.rotation.x -= deploy * 0.25;
      ua.rotation.z += deploy * 0.15;
    }
    // blink + ear twitch on the separate face meshes (scale multiplies the
    // authored node scale — never replaces it)
    const eyeL = rig.meshes["eyeL"];
    const eyeR = rig.meshes["eyeR"];
    if (eyeL) eyeL.scale.y = rig.eyeBase.eyeL * Math.max(0.06, o.blink);
    if (eyeR) eyeR.scale.y = rig.eyeBase.eyeR * Math.max(0.06, o.blink);
    const earL = rig.meshes["earL"];
    const earR = rig.meshes["earR"];
    if (earL) earL.rotation.z = o.earL;
    if (earR) earR.rotation.z = o.earR;
  });

  // QA hooks — live life-layer state for runtime verification probes
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__pbLife = life.output;
    w.__pbLifeBones = rig.bones;
    w.__pbLifeMeshes = rig.meshes;
    w.__pbLifeForceBlink = () => life.forceBlink();
    return () => {
      delete w.__pbLife;
      delete w.__pbLifeBones;
      delete w.__pbLifeMeshes;
      delete w.__pbLifeForceBlink;
    };
  }, [rig, life]);

  return (
    <group ref={group}>
      <primitive object={cloned} />
    </group>
  );
}

export function ProtobearGLB({
  character,
  reduced,
}: {
  character: CharacterDefinition;
  reduced: boolean;
}) {
  const url = URLS[character.id] ?? URLS.warbear;
  // pipeline models stand ~1.9 m on z=0 — the same footprint as the
  // procedural build, so scene placement is unchanged. The authored face
  // points −Z after the glTF export; the scenes stage the operative on +Z,
  // so turn him around to face the camera.
  return (
    <group scale={character.scale ?? 1}>
      <group rotation-y={Math.PI}>
        <Suspense fallback={null}>
          <GLBInstance key={character.id} url={url} reduced={reduced} emissive={character.emissive} />
        </Suspense>
      </group>
    </group>
  );
}

// prewarm every variant's loader once
Object.values(URLS).forEach((u) => useGLTF.preload(u));
