import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

const CPU_SERIES = [
  { time: "10:00", cpu: 14 },
  { time: "10:05", cpu: 19 },
  { time: "10:10", cpu: 26 },
  { time: "10:15", cpu: 22 },
  { time: "10:20", cpu: 38 },
  { time: "10:25", cpu: 64 },
  { time: "10:30", cpu: 41 },
  { time: "10:35", cpu: 24 },
];

function CpuSurfaceScene({ onHoverPoint }) {
  const groupRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const { areaGeo, topPoints } = useMemo(() => {
    const shape = new THREE.Shape();
    const xSpan = 6.2;
    const pts = CPU_SERIES.map((d, i) => {
      const x = -xSpan / 2 + (i / (CPU_SERIES.length - 1)) * xSpan;
      const y = (d.cpu / 100) * 2.6;
      return { x, y, ...d };
    });

    shape.moveTo(pts[0].x, 0);
    pts.forEach((p) => shape.lineTo(p.x, p.y));
    shape.lineTo(pts[pts.length - 1].x, 0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.75,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    geo.translate(0, -1.1, -0.375);

    return { areaGeo: geo, topPoints: pts };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.35) * 0.08;
  });

  return (
    <group ref={groupRef}>
      {/* Grid Floor */}
      <gridHelper args={[8, 12, "#24344D", "#152136"]} position={[0, -1.12, 0]} />

      {/* Aurora Blue Extruded Area */}
      <mesh geometry={areaGeo}>
        <meshStandardMaterial
          color="#648CFF"
          emissive="#3B5CCC"
          emissiveIntensity={0.32}
          transparent
          opacity={0.78}
          roughness={0.28}
          metalness={0.2}
        />
      </mesh>

      {/* Interactive Data Points */}
      {topPoints.map((pt, idx) => {
        const isHovered = hoveredIdx === idx;
        return (
          <mesh
            key={pt.time}
            position={[pt.x, pt.y - 1.1, 0.42]}
            scale={isHovered ? 1.55 : 1}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredIdx(idx);
              onHoverPoint(pt);
            }}
            onPointerOut={() => {
              setHoveredIdx(null);
              onHoverPoint(null);
            }}
          >
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshStandardMaterial
              color={isHovered ? "#45D6C5" : "#93B1FF"}
              emissive={isHovered ? "#45D6C5" : "#648CFF"}
              emissiveIntensity={0.75}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function Cpu2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#080E1A] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">CPU Utilization (Demo)</span>
        <span className="font-mono text-cyan-400">Peak: 64%</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <defs>
          <linearGradient id="cpu2dGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path
          d="M0 72 L40 65 L80 56 L120 62 L160 40 L200 18 L240 44 L280 60 L280 90 L0 90 Z"
          fill="url(#cpu2dGrad)"
        />
        <path
          d="M0 72 L40 65 L80 56 L120 62 L160 40 L200 18 L240 44 L280 60"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="2.5"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-slate-400">
        <span>10:00</span>
        <span>10:15</span>
        <span>10:25 (Spike)</span>
        <span>10:35</span>
      </div>
    </div>
  );
}

export default function Cpu3DGraph({ inView = true }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221]">
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-10 flex items-center justify-between text-[11px]">
        <div>
          <span className="font-semibold text-[#E5ECF5]">3D CPU Utilization</span>
          <span className="ml-2 rounded border border-[#648CFF]/25 bg-[#648CFF]/10 px-1.5 py-0.5 text-[9px] text-[#648CFF]">
            Demo Data
          </span>
        </div>
        <span className="font-mono text-[#648CFF]">
          {hovered ? `${hovered.time} · ${hovered.cpu}% CPU` : "Drag to orbit · Hover nodes"}
        </span>
      </div>

      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [0.6, 1.4, 5.4], fov: 42 }}
      >
        <ambientLight intensity={0.7} />
        <pointLight position={[4, 5, 4]} intensity={1.2} color="#648CFF" />
        <pointLight position={[-4, 2, -2]} intensity={0.6} color="#45D6C5" />
        <CpuSurfaceScene onHoverPoint={setHovered} />
        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>
    </div>
  );
}
