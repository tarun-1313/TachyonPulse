import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import * as THREE from "three";

const TOPOLOGY_NODES = [
  { id: "gateway", label: "fastapi-gateway", metric: "18% CPU", pos: [0, 0, 0], color: "#45D6C5", size: 0.42 },
  { id: "websites", label: "website-monitor", metric: "99.94% up", pos: [-2.4, 1.35, -0.5], color: "#45D6C5", size: 0.25 },
  { id: "profiler", label: "python-profiler", metric: "1.8ms lag", pos: [2.35, 1.2, 0.4], color: "#A78BFA", size: 0.27 },
  { id: "postgres", label: "postgres-db", metric: "12.4ms sql", pos: [-2.2, -1.3, 0.6], color: "#648CFF", size: 0.26 },
  { id: "agent", label: "local-agent", metric: "X-Agent-Token", pos: [2.25, -1.25, -0.4], color: "#45D6C5", size: 0.24 },
  { id: "payments", label: "payments-api", metric: "40ms HTTP", pos: [0.15, 2.05, -0.8], color: "#F5B85B", size: 0.22 },
];

const CONNECTIONS = [
  { from: 1, to: 0, color: "#45D6C5", speed: 0.55 },
  { from: 0, to: 2, color: "#A78BFA", speed: 0.72 },
  { from: 0, to: 3, color: "#648CFF", speed: 0.64 },
  { from: 4, to: 0, color: "#45D6C5", speed: 0.5 },
  { from: 0, to: 5, color: "#F5B85B", speed: 0.68 },
  { from: 2, to: 3, color: "#648CFF", speed: 0.42 },
];

function DataPacket({ start, end, color, speed, offset }) {
  const ref = useRef(null);
  const startVec = useMemo(() => new THREE.Vector3(...start), [start]);
  const endVec = useMemo(() => new THREE.Vector3(...end), [end]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.getElapsedTime() * speed + offset) % 1;
    ref.current.position.lerpVectors(startVec, endVec, t);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.07, 12, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

function TopologyScene({ inView }) {
  const groupRef = useRef(null);
  const ringRef = useRef(null);

  useFrame(({ clock, pointer }) => {
    if (!inView || !groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      pointer.x * 0.28 + Math.sin(t * 0.35) * 0.12,
      0.06
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      -pointer.y * 0.18 + Math.cos(t * 0.25) * 0.06,
      0.06
    );
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.35;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Central Orbital Ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[1.1, 0.015, 16, 64]} />
        <meshBasicMaterial color="#648CFF" transparent opacity={0.35} />
      </mesh>

      {/* Connection Edges & Traveling Packets */}
      {CONNECTIONS.map((edge, idx) => {
        const a = TOPOLOGY_NODES[edge.from].pos;
        const b = TOPOLOGY_NODES[edge.to].pos;
        return (
          <group key={`${edge.from}-${edge.to}`}>
            <Line
              points={[a, b]}
              color={edge.color}
              transparent
              opacity={0.38}
              lineWidth={1.3}
            />
            <DataPacket
              start={a}
              end={b}
              color={edge.color}
              speed={edge.speed}
              offset={idx * 0.19}
            />
          </group>
        );
      })}

      {/* Service Nodes */}
      {TOPOLOGY_NODES.map((node) => (
        <group key={node.id} position={node.pos}>
          <mesh>
            <sphereGeometry args={[node.size, 24, 24]} />
            <meshStandardMaterial
              color={node.color}
              emissive={node.color}
              emissiveIntensity={node.id === "gateway" ? 0.6 : 0.35}
              roughness={0.3}
              metalness={0.4}
            />
          </mesh>
          <Html
            position={[0, node.size + 0.24, 0]}
            center
            distanceFactor={7.5}
            style={{ pointerEvents: "none" }}
          >
            <div className="whitespace-nowrap rounded-md border border-white/15 bg-[#080D18]/90 px-2 py-0.5 text-center shadow-lg backdrop-blur-md">
              <p className="font-mono text-[10px] font-semibold text-[#E5ECF5]">
                {node.label}
              </p>
              <p className="text-[9px] text-[#45D6C5]">{node.metric}</p>
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}

export function HeroTopology2DFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B1221]/90 p-6">
      <svg viewBox="0 0 420 280" className="h-full w-full max-w-[440px]">
        <defs>
          <radialGradient id="heroNodeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#45D6C5" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#45D6C5" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="210" cy="145" r="95" fill="url(#heroNodeGlow)" />
        {[
          [75, 65, 210, 145, "#45D6C5"],
          [345, 70, 210, 145, "#A78BFA"],
          [85, 225, 210, 145, "#648CFF"],
          [340, 220, 210, 145, "#45D6C5"],
          [210, 42, 210, 145, "#F5B85B"],
        ].map(([x1, y1, x2, y2, stroke], idx) => (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={stroke}
            strokeOpacity="0.45"
            strokeWidth="1.8"
            strokeDasharray="5 4"
          />
        ))}
        {[
          { x: 210, y: 145, r: 24, label: "fastapi-gateway", sub: "18% CPU", color: "#45D6C5" },
          { x: 75, y: 65, r: 15, label: "website-monitor", sub: "99.94%", color: "#45D6C5" },
          { x: 345, y: 70, r: 16, label: "python-profiler", sub: "1.8ms lag", color: "#A78BFA" },
          { x: 85, y: 225, r: 15, label: "postgres-db", sub: "12.4ms", color: "#648CFF" },
          { x: 340, y: 220, r: 15, label: "local-agent", sub: "Connected", color: "#45D6C5" },
          { x: 210, y: 42, r: 14, label: "payments-api", sub: "40ms", color: "#F5B85B" },
        ].map((n) => (
          <g key={n.label}>
            <circle cx={n.x} cy={n.y} r={n.r} fill="#111C2D" stroke={n.color} strokeWidth="2" />
            <text
              x={n.x}
              y={n.y + n.r + 13}
              textAnchor="middle"
              fill="#E5ECF5"
              fontSize="10"
              fontFamily="monospace"
            >
              {n.label}
            </text>
            <text
              x={n.x}
              y={n.y + 3}
              textAnchor="middle"
              fill={n.color}
              fontSize="8"
              fontFamily="monospace"
            >
              {n.sub}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function HeroTopology3D({ inView = true, tier = "desktop" }) {
  return (
    <Canvas
      dpr={tier === "desktop" ? [1, 1.5] : 1}
      camera={{ position: [0, 0.2, 6.4], fov: 44 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.65} />
      <pointLight position={[5, 5, 5]} intensity={1.1} color="#45D6C5" />
      <pointLight position={[-5, -4, 4]} intensity={0.8} color="#648CFF" />
      <TopologyScene inView={inView} />
    </Canvas>
  );
}
