import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Quality } from "@/hooks/useAdaptiveQuality";

export function Lights({ quality, reduced }: { quality: Quality; reduced: boolean }) {
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const pulse = useRef(0);

  useFrame((_, dt) => {
    if (reduced) return;
    pulse.current += dt;
    if (keyRef.current) {
      // amber key gently breathes
      keyRef.current.intensity = 2.1 + Math.sin(pulse.current * 0.7) * 0.18;
    }
  });

  return (
    <>
      <ambientLight intensity={0.18} color="#2b3a55" />
      <hemisphereLight intensity={0.14} color="#3ef0ff" groundColor="#140f08" />

      <directionalLight
        ref={keyRef}
        position={[5, 7, 4]}
        intensity={2.1}
        color="#ffb347"
        castShadow={quality !== "low"}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
      />

      <pointLight position={[-5, 2.5, -3]} intensity={26} color="#3ef0ff" distance={26} decay={2} />
      <pointLight position={[3.5, -1, 4]} intensity={10} color="#0a7a8f" distance={20} decay={2} />

      {/* under-glow from the holodeck floor */}
      <rectAreaLight width={9} height={9} intensity={1.4} color="#0d5f74" position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]} />
    </>
  );
}
