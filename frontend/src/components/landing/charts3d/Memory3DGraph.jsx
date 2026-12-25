import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

const MEM_SERIES = [
  { time: "10:00", rss: 54, heap: 36 },
  { time: "10:05", rss: 58, heap: 40 },
  { time: "10:10", rss: 66, heap: 49 },
  { time: "10:15", rss: 72, heap: 55 },
  { time: "10:20", rss: 84, heap: 66 },
  { time: "10:25", rss: 62, heap: 42 },
  { time: "10:30", rss: 64, heap: 44 },
];

function buildRibbon(series, key, zOffset) {
  const shape = new THREE.Shape();
  const xSpan = 6.0;
  const pts = series.map((d, i) => ({
    x: -xSpan / 2 + (i / (series.length - 1)) * xSpan,
    y: (d[key] / 100) * 2.4,
    ...d,
  }));
  shape.moveTo(pts[0].x, 0);
  pts.forEach((p) => shape.lineTo(p.x, p.y));
  shape.lineTo(pts[pts.length - 1].x, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: false });
  geo.translate(0, -1.1, zOffset);
  return { geo, pts };
}

function MemoryLayersScene({ onHoverPoint }) {
  const groupRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const { rssGeo, heapGeo, rssPts } = useMemo(() => {
    const rss = buildRibbon(MEM_SERIES, "rss", -0.65);
    const heap = buildRibbon(MEM_SERIES, "heap", 0.15);
    return { rssGeo: rss.geo, heapGeo: heap.geo, rssPts: rss.pts };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.3) * 0.08;
  });

  return (
    <group ref={groupRef}>
      <gridHelper args={[8, 12, "#24344D", "#152136"]} position={[0, -1.12, 0]} />

      {/* Back Layer: Process RSS (Violet) */}
      <mesh geometry={rssGeo}>
        <meshStandardMaterial
          color="#A78BFA"
          emissive="#7C3AED"
          emissiveIntensity={0.28}
          transparent
          opacity={0.74}
          roughness={0.3}
        />
      </mesh>

      {/* Front Layer: Python Heap (Aurora Blue) */}
      <mesh geometry={heapGeo}>
        <meshStandardMaterial
          color="#648CFF"
          emissive="#3B5CCC"
          emissiveIntensity={0.32}
          transparent
          opacity={0.8}
          roughness={0.28}
        />
      </mesh>

      {rssPts.map((pt, idx) => {
        const isHovered = hoveredIdx === idx;
        return (
          <mesh
            key={pt.time}
            position={[pt.x, pt.y - 1.1, -0.22]}
            scale={isHovered ? 1.5 : 1}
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
            <sphereGeometry args={[0.095, 16, 16]} />
            <meshStandardMaterial
              color={isHovered ? "#45D6C5" : "#C4B5FD"}
              emissive={isHovered ? "#45D6C5" : "#A78BFA"}
              emissiveIntensity={0.75}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function Memory2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#080E1A] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">Memory Usage (Demo)</span>
        <span className="font-mono text-teal-300">RSS 64 MB · Heap 44 MB</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <path
          d="M0 50 L46 46 L92 38 L138 30 L184 18 L230 42 L280 40 L280 90 L0 90 Z"
          fill="#14B8A6"
          fillOpacity="0.25"
        />
        <path
          d="M0 64 L46 60 L92 52 L138 46 L184 34 L230 58 L280 56 L280 90 L0 90 Z"
          fill="#38BDF8"
          fillOpacity="0.3"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-slate-400">
        <span>RSS (Teal)</span>
        <span>Heap (Sky)</span>
        <span>Cleanup @ 10:25</span>
      </div>
    </div>
  );
}

export default function Memory3DGraph({ inView = true }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221]">
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-10 flex items-center justify-between text-[11px]">
        <div>
          <span className="font-semibold text-[#E5ECF5]">3D Memory Layers</span>
          <span className="ml-2 rounded border border-[#A78BFA]/25 bg-[#A78BFA]/10 px-1.5 py-0.5 text-[9px] text-[#A78BFA]">
            Demo Data
          </span>
        </div>
        <span className="font-mono text-[#A78BFA]">
          {hovered
            ? `${hovered.time} · RSS ${hovered.rss}MB / Heap ${hovered.heap}MB`
            : "RSS (Violet) & Heap (Blue)"}
        </span>
      </div>

      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [1.1, 1.5, 5.4], fov: 42 }}
      >
        <ambientLight intensity={0.7} />
        <pointLight position={[4, 5, 4]} intensity={1.2} color="#A78BFA" />
        <pointLight position={[-4, 3, 2]} intensity={0.7} color="#648CFF" />
        <MemoryLayersScene onHoverPoint={setHovered} />
        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>
    </div>
  );
}
