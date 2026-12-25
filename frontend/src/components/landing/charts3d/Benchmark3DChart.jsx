import React, { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";

const BENCHMARK_PAIRS = [
  { metric: "RPS (x100)", baseline: 18.4, attached: 18.1, unit: "1,840 vs 1,810 RPS (-1.6%)" },
  { metric: "Avg ms", baseline: 5.4, attached: 5.5, unit: "5.4 ms vs 5.5 ms" },
  { metric: "p95 ms", baseline: 9.8, attached: 10.0, unit: "9.8 ms vs 10.0 ms" },
  { metric: "p99 ms", baseline: 14.2, attached: 14.5, unit: "14.2 ms vs 14.5 ms" },
];

function BenchmarkBarsScene({ onHoverBar }) {
  const groupRef = useRef(null);
  const riseRef = useRef(0);
  const [hoveredKey, setHoveredKey] = useState(null);

  useFrame(({ clock }, delta) => {
    if (riseRef.current < 1) {
      riseRef.current = Math.min(1, riseRef.current + delta * 1.4);
    }
    if (!groupRef.current || hoveredKey) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.22) * 0.1;
  });

  const rise = riseRef.current || 1;

  return (
    <group ref={groupRef}>
      <gridHelper args={[7.8, 10, "#24344D", "#142034"]} position={[0, -1.07, 0]} />

      {BENCHMARK_PAIRS.map((item, idx) => {
        const xBase = -2.25 + idx * 1.5;
        const hBase = Math.max(0.28, (item.baseline / 20) * 2.2) * rise;
        const hAtt = Math.max(0.28, (item.attached / 20) * 2.2) * rise;
        const baseKey = `${item.metric}-base`;
        const attKey = `${item.metric}-att`;

        return (
          <group key={item.metric}>
            {/* Architectural Plinth */}
            <mesh position={[xBase, -1.04, 0.02]}>
              <boxGeometry args={[1.05, 0.06, 0.95]} />
              <meshStandardMaterial color="#1D2B40" roughness={0.5} metalness={0.3} />
            </mesh>

            {/* Baseline Column */}
            <mesh
              position={[xBase - 0.21, -1.01 + hBase / 2, -0.14]}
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
              <boxGeometry args={[0.34, hBase, 0.42]} />
              <meshStandardMaterial
                color="#64748B"
                emissive="#334155"
                emissiveIntensity={0.25}
                roughness={0.25}
                metalness={0.25}
              />
            </mesh>

            {/* TachyonPulse Attached Column */}
            <mesh
              position={[xBase + 0.21, -1.01 + hAtt / 2, 0.16]}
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
              <boxGeometry args={[0.34, hAtt, 0.42]} />
              <meshStandardMaterial
                color="#45D6C5"
                emissive="#25998B"
                emissiveIntensity={0.4}
                roughness={0.2}
                metalness={0.25}
              />
            </mesh>

            <Html distanceFactor={9} position={[xBase, -1.25, 0.5]} center>
              <span className="pointer-events-none whitespace-nowrap font-mono text-[9px] text-[#8E9FB8]">
                {item.metric}
              </span>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export default function Benchmark3DChart({ inView = true }) {
  const [hoverInfo, setHoverInfo] = useState(null);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221]">
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-10 flex items-center justify-between text-[11px]">
        <div>
          <span className="font-semibold text-[#E5ECF5]">3D Overhead Columns</span>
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
        camera={{ position: [1.0, 1.8, 5.2], fov: 40 }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 6, 4]} intensity={1.0} color="#E5ECF5" />
        <pointLight position={[-3, 3, 2]} intensity={0.8} color="#45D6C5" />
        <BenchmarkBarsScene onHoverBar={setHoverInfo} />
        <OrbitControls
          enablePan={false}
          minDistance={3.8}
          maxDistance={8.2}
          maxPolarAngle={Math.PI / 2.08}
        />
      </Canvas>
    </div>
  );
}
