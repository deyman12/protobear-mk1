import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { useMouseRef } from "@/hooks/useMouse";
import { clamp, damp } from "@/lib/utils";

/** Camera waypoints keyed to page scroll progress. */
const WAYPOINTS: { y: number; z: number; look: number }[] = [
  { y: 0.2, z: 6.6, look: 0.15 },   // hero — bear centered
  { y: 1.4, z: 5.2, look: 0.45 },   // mission control — slight push in
  { y: 2.6, z: 5.6, look: 0.85 },   // threat intel — pan up-left
  { y: 1.0, z: 4.4, look: 0.35 },   // character profile — close profile
  { y: 2.0, z: 5.4, look: 0.7 },    // arcade — look up toward the sims
  { y: 0.3, z: 6.2, look: 0.1 },    // final — pull back
];

export function CameraRig({
  scroll,
  reduced,
}: {
  scroll: MutableRefObject<number>;
  reduced: boolean;
}) {
  const { camera, size } = useThree();
  const mouse = useMouseRef();
  const target = useRef(new THREE.Vector3());

  useFrame((_, dt) => {
    if (reduced) return;
    const p = clamp(scroll.current, 0, 1) * (WAYPOINTS.length - 1);
    const i = Math.min(Math.floor(p), WAYPOINTS.length - 2);
    const t = p - i;
    const a = WAYPOINTS[i];
    const b = WAYPOINTS[i + 1];

    const targetY = a.y + (b.y - a.y) * t;
    const targetZ = a.z + (b.z - a.z) * t;
    const lookY = a.look + (b.look - a.look) * t;

    // narrow viewports frame the bear out entirely (audit 02) — pull the camera
    // back so the character stays the centerpiece on phones
    const narrowBoost = size.width < 820 ? 1.55 : 1;

    // mouse parallax — constrained so orbit never spins wildly
    const px = clamp(mouse.x, -1, 1) * 0.55;
    const py = clamp(mouse.y, -1, 1) * 0.35;

    camera.position.x = damp(camera.position.x, px, 1.6, dt);
    camera.position.y = damp(camera.position.y, targetY + py, 1.6, dt);
    camera.position.z = damp(camera.position.z, targetZ * narrowBoost, 1.6, dt);

    target.current.set(px * 0.25, 0.9 + lookY, 0);
    camera.lookAt(target.current);
  });

  return null;
}
