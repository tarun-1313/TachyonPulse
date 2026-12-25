import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

const LATENCY_POINTS = [
  { time: "12:58", ms: 72, status: "200 OK" },
  { time: "13:00", ms: 86, status: "200 OK" },
  { time: "13:02", ms: 68, status: "200 OK" },
  { time: "13:04", ms: 134, status: "200 OK (Spike)" },
  { time: "13:06", ms: 91, status: "200 OK" },
  { time: "13:08", ms: 78, status: "200 OK" },
  { time: "13:10", ms: 64, status: "200 OK" },
];

function ResponseTubeScene({ onHoverPoint }) {
  const groupRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const { tubeGeo, nodes } = useMemo(() => {
    const xSpan = 6.2;
    const pts = LATENCY_POINTS.map((d, i) => {
      const x = -xSpan / 2 + (i / (LATENCY_POINTS.length - 1)) * xSpan;
      const y = (d.ms / 160) * 2.4 - 1.05;
      const z = Math.sin(i * 0.7) * 0.45;
      return { vec: new THREE.Vector3(x, y, z), ...d };
    });

    const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.vec));
    const geo = new THREE.TubeGeometry(curve, 48, 0.055, 12, false);
    return { tubeGeo: geo, nodes: pts };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.32) * 0.09;
  });

  return (
    <group ref={groupRef}>
      <gridHelper args={[8, 12, "#24344D", "#152136"]} position={[0, -1.15, 0]} />

      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color="#648CFF"
          emissive="#3B5CCC"
          emissiveIntensity={0.5}
          roughness={0.22}
          metalness={0.25}
        />
      </mesh>

      {nodes.map((node, idx) => {
        const isHovered = hoveredIdx === idx;
        return (
          <mesh
            key={node.time}
            position={node.vec}
            scale={isHovered ? 1.65 : 1}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredIdx(idx);
              onHoverPoint(node);
            }}
            onPointerOut={() => {
              setHoveredIdx(null);
              onHoverPoint(null);
            }}
          >
            <sphereGeometry args={[0.11, 16, 16]} />
            <meshStandardMaterial
              color={isHovered ? "#45D6C5" : node.ms > 120 ? "#F16D83" : "#45D6C5"}
              emissive={isHovered ? "#45D6C5" : node.ms > 120 ? "#F16D83" : "#45D6C5"}
              emissiveIntensity={0.75}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function ResponseTime2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#080E1A] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">Response Time (Demo)</span>
        <span className="font-mono text-cyan-400">64–134 ms</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <path
          d="M0 54 L46 46 L92 58 L138 18 L184 42 L230 50 L280 60"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-slate-400">
        <span>12:58</span>
        <span>13:04 (134ms)</span>
        <span>13:10</span>
      </div>
    </div>
  );
}

export default function ResponseTime3DGraph({ inView = true }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221]">
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-10 flex items-center justify-between text-[11px]">
        <div>
          <span className="font-semibold text-[#E5ECF5]">3D Response-Time</span>
          <span className="ml-2 rounded border border-[#648CFF]/25 bg-[#648CFF]/10 px-1.5 py-0.5 text-[9px] text-[#648CFF]">
            Demo Data
          </span>
        </div>
        <span className="font-mono text-[#648CFF]">
          {hovered
            ? `${hovered.time} · ${hovered.ms} ms (${hovered.status})`
            : "Hover points for latency"}
        </span>
      </div>

      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [0.4, 1.4, 5.4], fov: 42 }}
      >
        <ambientLight intensity={0.7} />
        <pointLight position={[4, 5, 4]} intensity={1.2} color="#648CFF" />
        <ResponseTubeScene onHoverPoint={setHovered} />
        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>
    </div>
  );
}
