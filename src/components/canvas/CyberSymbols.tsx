import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text3D } from "@react-three/drei";
import * as THREE from "three";
import { seededRandom } from "@/lib/utils";
// bundled via ?url so it resolves under any deploy base (GitHub Pages subpath)
import helvetikerFontUrl from "@/assets/fonts/helvetiker_bold.typeface.json?url";

// The helvetiker typeface only contains 0/1/λ — every other glyph renders as
// garbage "?"s (audit 02). Binary + lambda is the Grid's written language anyway.
const GLYPHS = ["0", "1", "λ", "01", "10", "110", "0λ", "101", "λ0", "1λ"];

/** Glowing glyphs floating in the environment. */
export function CyberSymbols() {
  const group = useRef<THREE.Group>(null);

  const items = useMemo(() => {
    const rnd = seededRandom(1337);
    return Array.from({ length: 12 }, (_, i) => ({
      id: i,
      glyph: GLYPHS[Math.floor(rnd() * GLYPHS.length)],
      x: (rnd() - 0.5) * 18,
      y: rnd() * 8 - 2,
      z: -4 - rnd() * 12,
      speed: 0.15 + rnd() * 0.3,
      color: rnd() > 0.7 ? "#ffb347" : "#3ef0ff",
    }));
  }, []);

  useFrame((_, dt) => {
    if (!group.current) return;
    group.current.children.forEach((c, i) => {
      const item = items[i];
      if (!item) return;
      c.position.y += item.speed * dt;
      if (c.position.y > 7) c.position.y = -3;
    });
  });

  return (
    <group ref={group}>
      {items.map((it) => (
        <Text3D
          key={it.id}
          font={helvetikerFontUrl}
          size={0.4}
          height={0.05}
          bevelEnabled={false}
          position={[it.x, it.y, it.z]}
          rotation={[0, Math.PI, 0]}
        >
          {it.glyph}
          <meshBasicMaterial color={it.color} transparent opacity={0.5} toneMapped={false} />
        </Text3D>
      ))}
    </group>
  );
}
