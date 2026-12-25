import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

const CPU_SERIES = [
  { time: "10:00", cpu: 14 },
  { time: "10:05", cpu: 19 },
  { time: "10:10", cpu: 28 },
  { time: "10:15", cpu: 22 },
  { time: "10:20", cpu: 44 },
  { time: "10:25", cpu: 68 },
  { time: "10:30", cpu: 41 },
  { time: "10:35", cpu: 24 },
];

function sampleCpuAt(tNorm) {
  const scaled = tNorm * (CPU_SERIES.length - 1);
  const idx = Math.min(CPU_SERIES.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const smooth = frac * frac * (3 - 2 * frac);
  return CPU_SERIES[idx].cpu * (1 - smooth) + CPU_SERIES[idx + 1].cpu * smooth;
}

function VolumetricCpuScene({ onHoverPoint }) {
  const groupRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const { surfaceGeo, ridgePoints } = useMemo(() => {
    const segX = 36;
    const segZ = 14;
    const width = 6.4;
    const depth = 2.8;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const lowColor = new THREE.Color("#111C2D");
    const midColor = new THREE.Color("#648CFF");
    const peakColor = new THREE.Color("#45D6C5");
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const tNorm = (x + width / 2) / width;
      const zNorm = 1 - Math.abs(z) / (depth / 2);
      const envelope = 0.35 + 0.65 * Math.pow(Math.max(0, zNorm), 1.3);
      const cpuVal = sampleCpuAt(tNorm) * envelope;
      const height = (cpuVal / 100) * 2.5;
      pos.setY(i, height - 1.05);

      const intensity = Math.min(1, cpuVal / 68);
      if (intensity < 0.55) {
        tmpColor.lerpColors(lowColor, midColor, intensity / 0.55);
      } else {
        tmpColor.lerpColors(midColor, peakColor, (intensity - 0.55) / 0.45);
      }
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const pts = CPU_SERIES.map((d, i) => {
      const x = -width / 2 + (i / (CPU_SERIES.length - 1)) * width;
      const y = (d.cpu / 100) * 2.5 - 1.05;
      return { x, y, z: 0, ...d };
    });

    return { surfaceGeo: geo, ridgePoints: pts };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current || hoveredIdx !== null) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.25) * 0.1;
  });

  return (
    <group ref={groupRef}>
      <gridHelper args={[8.4, 14, "#24344D", "#142034"]} position={[0, -1.07, 0]} />

      {/* Volumetric Vertex-Colored Surface */}
      <mesh geometry={surfaceGeo}>
        <meshStandardMaterial
          vertexColors
          roughness={0.32}
          metalness={0.22}
          transparent
          opacity={0.92}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Subtle Wireframe Topology Overlay */}
      <mesh geometry={surfaceGeo} position={[0, 0.005, 0]}>
        <meshBasicMaterial
          color="#648CFF"
          wireframe
          transparent
          opacity={0.16}
        />
      </mesh>

      {/* Interactive Ridge Data Nodes */}
      {ridgePoints.map((pt, idx) => {
        const isHovered = hoveredIdx === idx;
        return (
          <group key={pt.time} position={[pt.x, pt.y + 0.06, pt.z]}>
            <mesh
              scale={isHovered ? 1.65 : 1}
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
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshStandardMaterial
                color={isHovered ? "#45D6C5" : "#E5ECF5"}
                emissive={isHovered ? "#45D6C5" : "#648CFF"}
                emissiveIntensity={isHovered ? 1.1 : 0.65}
              />
            </mesh>
            {isHovered && (
              <Html distanceFactor={8} position={[0, 0.28, 0]} center>
                <div className="pointer-events-none whitespace-nowrap rounded-lg border border-white/15 bg-[#111C2D]/95 px-2.5 py-1 font-mono text-[10px] text-[#E5ECF5] shadow-xl">
                  {pt.time} · <span className="text-[#45D6C5]">{pt.cpu}% CPU</span>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

export default function Cpu3DGraph({ inView = true }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221]">
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-10 flex items-center justify-between text-[11px]">
        <div>
          <span className="font-semibold text-[#E5ECF5]">3D CPU Utilization Surface</span>
          <span className="ml-2 rounded border border-[#648CFF]/25 bg-[#648CFF]/10 px-1.5 py-0.5 text-[9px] text-[#648CFF]">
            Demo Data
          </span>
        </div>
        <span className="font-mono text-[#648CFF]">
          {hovered ? `${hovered.time} · ${hovered.cpu}% CPU` : "Drag to rotate · Scroll to zoom"}
        </span>
      </div>

      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [1.4, 2.2, 5.4], fov: 40 }}
      >
        <ambientLight intensity={0.65} />
        <directionalLight position={[4, 6, 4]} intensity={1.1} color="#E5ECF5" />
        <pointLight position={[-4, 3, -2]} intensity={0.8} color="#648CFF" />
        <pointLight position={[2, 2, 3]} intensity={0.6} color="#45D6C5" />
        <VolumetricCpuScene onHoverPoint={setHovered} />
        <OrbitControls
          enablePan={false}
          minDistance={3.8}
          maxDistance={8.5}
          maxPolarAngle={Math.PI / 2.08}
        />
      </Canvas>
    </div>
  );
}
