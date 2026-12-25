import React, { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

const BENCHMARK_PAIRS = [
  { metric: "RPS (x100)", baseline: 18.4, attached: 18.1, unit: "1,840 vs 1,810 RPS (-1.6%)" },
  { metric: "Avg ms", baseline: 5.4, attached: 5.5, unit: "5.4 ms vs 5.5 ms" },
  { metric: "p95 ms", baseline: 9.8, attached: 10.0, unit: "9.8 ms vs 10.0 ms" },
  { metric: "p99 ms", baseline: 14.2, attached: 14.5, unit: "14.2 ms vs 14.5 ms" },
];

function BenchmarkBarsScene({ onHoverBar }) {
  const groupRef = useRef(null);
  const [hoveredKey, setHoveredKey] = useState(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.25) * 0.1;
  });

  return (
    <group ref={groupRef}>
      <gridHelper args={[7.5, 10, "#24344D", "#152136"]} position={[0, -1.1, 0]} />

      {BENCHMARK_PAIRS.map((item, idx) => {
        const xBase = -2.25 + idx * 1.5;
        const hBase = Math.max(0.25, (item.baseline / 20) * 2.2);
        const hAtt = Math.max(0.25, (item.attached / 20) * 2.2);
        const baseKey = `${item.metric}-base`;
        const attKey = `${item.metric}-att`;

        return (
          <group key={item.metric}>
            {/* Baseline Bar */}
            <mesh
              position={[xBase - 0.2, -1.1 + hBase / 2, -0.15]}
              scale={hoveredKey === baseKey ? 1.08 : 1}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredKey(baseKey);
                onHoverBar(`${item.metric} Baseline: ${item.unit}`);
              }}
              onPointerOut={() => {
                setHoveredKey(null);
                onHoverBar(null);
              }}
            >
              <boxGeometry args={[0.36, hBase, 0.48]} />
              <meshStandardMaterial
                color="#64748B"
                emissive="#334155"
                emissiveIntensity={0.35}
                roughness={0.3}
              />
            </mesh>

            {/* TachyonPulse Attached Bar */}
            <mesh
              position={[xBase + 0.22, -1.1 + hAtt / 2, 0.2]}
              scale={hoveredKey === attKey ? 1.08 : 1}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredKey(attKey);
                onHoverBar(`${item.metric} TachyonPulse: ${item.unit}`);
              }}
              onPointerOut={() => {
                setHoveredKey(null);
                onHoverBar(null);
              }}
            >
              <boxGeometry args={[0.36, hAtt, 0.48]} />
              <meshStandardMaterial
                color="#45D6C5"
                emissive="#25998B"
                emissiveIntensity={0.42}
                roughness={0.22}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function Benchmark2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#080E1A] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">Overhead Comparison (Demo)</span>
        <span className="font-mono text-emerald-400">&lt; 2% Overhead</span>
      </div>
      <div className="my-2 space-y-2 text-[11px]">
        {BENCHMARK_PAIRS.map((item) => (
          <div key={item.metric} className="flex items-center justify-between rounded-lg bg-[#0D1526] px-3 py-1.5">
            <span className="font-medium text-slate-300">{item.metric}</span>
            <span className="font-mono text-cyan-300">{item.unit}</span>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-400">
        Illustrative benchmark: Baseline vs TachyonPulse attached
      </p>
    </div>
  );
}

export default function Benchmark3DChart({ inView = true }) {
  const [hoverInfo, setHoverInfo] = useState(null);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221]">
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-10 flex items-center justify-between text-[11px]">
        <div>
          <span className="font-semibold text-[#E5ECF5]">3D Overhead Benchmark</span>
          <span className="ml-2 rounded border border-[#45D6C5]/25 bg-[#45D6C5]/10 px-1.5 py-0.5 text-[9px] text-[#45D6C5]">
            Demo &lt;2%
          </span>
        </div>
        <span className="font-mono text-[#45D6C5]">
          {hoverInfo || "Slate: Baseline · Mint: Attached"}
        </span>
      </div>

      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [0.8, 1.6, 5.2], fov: 42 }}
      >
        <ambientLight intensity={0.7} />
        <pointLight position={[4, 5, 4]} intensity={1.2} color="#45D6C5" />
        <BenchmarkBarsScene onHoverBar={setHoverInfo} />
        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>
    </div>
  );
}
