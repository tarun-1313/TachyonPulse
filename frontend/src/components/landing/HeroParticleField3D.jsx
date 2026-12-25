import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function ParticleNetwork({ count = 48 }) {
  const groupRef = useRef(null);

  const { positions, linePositions } = useMemo(() => {
    const pts = [];
    for (let i = 0; i < count; i += 1) {
      // Deterministic pseudo-random distribution for consistent visual polish
      const seed1 = Math.sin(i * 12.9898) * 43758.5453;
      const seed2 = Math.sin(i * 78.233) * 24634.6345;
      const seed3 = Math.sin(i * 39.425) * 19283.1234;
      const x = ((seed1 - Math.floor(seed1)) - 0.5) * 14;
      const y = ((seed2 - Math.floor(seed2)) - 0.5) * 8;
      const z = ((seed3 - Math.floor(seed3)) - 0.5) * 5;
      pts.push(new THREE.Vector3(x, y, z));
    }

    const posArray = new Float32Array(count * 3);
    pts.forEach((p, idx) => {
      posArray[idx * 3] = p.x;
      posArray[idx * 3 + 1] = p.y;
      posArray[idx * 3 + 2] = p.z;
    });

    const lines = [];
    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        if (pts[i].distanceTo(pts[j]) < 2.65) {
          lines.push(pts[i].x, pts[i].y, pts[i].z);
          lines.push(pts[j].x, pts[j].y, pts[j].z);
        }
      }
    }

    return {
      positions: posArray,
      linePositions: new Float32Array(lines),
    };
  }, [count]);

  useFrame(({ clock, pointer }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      pointer.x * 0.14 + Math.sin(t * 0.15) * 0.06,
      0.04
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      -pointer.y * 0.08 + Math.cos(t * 0.12) * 0.04,
      0.04
    );
  });

  return (
    <group ref={groupRef}>
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#22D3EE"
          size={0.075}
          transparent
          opacity={0.75}
          sizeAttenuation
        />
      </points>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={linePositions.length / 3}
            array={linePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#14B8A6" transparent opacity={0.18} />
      </lineSegments>
    </group>
  );
}

export default function HeroParticleField3D({ inView = true, tier = "desktop" }) {
  const count = tier === "tablet" ? 28 : 52;
  return (
    <Canvas
      frameloop={inView ? "always" : "never"}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 7.5], fov: 50 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
    >
      <ParticleNetwork count={count} />
    </Canvas>
  );
}
