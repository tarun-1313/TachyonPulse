import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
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

function sampleSeries(key, tNorm) {
  const scaled = tNorm * (MEM_SERIES.length - 1);
  const idx = Math.min(MEM_SERIES.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const smooth = frac * frac * (3 - 2 * frac);
  return MEM_SERIES[idx][key] * (1 - smooth) + MEM_SERIES[idx + 1][key] * smooth;
}

function createTerrainRibbon(key, zCenter, depthWidth) {
  const width = 6.0;
  const geo = new THREE.PlaneGeometry(width, depthWidth, 32, 8);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const tNorm = (x + width / 2) / width;
    const edgeFade = 0.55 + 0.45 * (1 - Math.abs(z) / (depthWidth / 2));
    const val = sampleSeries(key, tNorm) * edgeFade;
    pos.setY(i, (val / 100) * 2.4 - 1.05);
  }
  geo.translate(0, 0, zCenter);
  geo.computeVertexNormals();
  return geo;
}

function MemoryLayersScene({ onHoverPoint }) {
  const groupRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const { rssGeo, heapGeo, rssPts } = useMemo(() => {
    const width = 6.0;
    const pts = MEM_SERIES.map((d, i) => ({
      x: -width / 2 + (i / (MEM_SERIES.length - 1)) * width,
      y: (d.rss / 100) * 2.4 - 1.05,
      z: -0.65,
      ...d,
    }));
    return {
      rssGeo: createTerrainRibbon("rss", -0.65, 1.05),
      heapGeo: createTerrainRibbon("heap", 0.65, 1.05),
      rssPts: pts,
    };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current || hoveredIdx !== null) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.24) * 0.09;
  });

  return (
    <group ref={groupRef}>
      <gridHelper args={[8.2, 12, "#24344D", "#142034"]} position={[0, -1.07, 0]} />

      {/* Back Layer: Process RSS (Translucent Violet) */}
      <mesh geometry={rssGeo}>
        <meshStandardMaterial
          color="#A78BFA"
          emissive="#6D28D9"
          emissiveIntensity={0.28}
          transparent
          opacity={0.72}
          roughness={0.25}
          metalness={0.18}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={rssGeo} position={[0, 0.005, 0]}>
        <meshBasicMaterial color="#C4B5FD" wireframe transparent opacity={0.16} />
      </mesh>

      {/* Front Layer: Python Heap (Translucent Electric Blue) */}
      <mesh geometry={heapGeo}>
        <meshStandardMaterial
          color="#648CFF"
          emissive="#3B5CCC"
          emissiveIntensity={0.32}
          transparent
          opacity={0.78}
          roughness={0.22}
          metalness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={heapGeo} position={[0, 0.005, 0]}>
        <meshBasicMaterial color="#93B1FF" wireframe transparent opacity={0.15} />
      </mesh>

      {rssPts.map((pt, idx) => {
        const isHovered = hoveredIdx === idx;
        return (
          <group key={pt.time} position={[pt.x, pt.y + 0.06, pt.z]}>
            <mesh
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
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshStandardMaterial
                color={isHovered ? "#45D6C5" : "#C4B5FD"}
                emissive={isHovered ? "#45D6C5" : "#A78BFA"}
                emissiveIntensity={0.8}
              />
            </mesh>
            {isHovered && (
              <Html distanceFactor={8} position={[0, 0.28, 0]} center>
                <div className="pointer-events-none whitespace-nowrap rounded-lg border border-white/15 bg-[#111C2D]/95 px-2.5 py-1 font-mono text-[10px] text-[#E5ECF5] shadow-xl">
                  {pt.time} · RSS {pt.rss}MB · Heap {pt.heap}MB
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

export default function Memory3DGraph({ inView = true }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221]">
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-10 flex items-center justify-between text-[11px]">
        <div>
          <span className="font-semibold text-[#E5ECF5]">3D Memory Terrain</span>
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
        camera={{ position: [1.6, 2.1, 5.5], fov: 40 }}
      >
        <ambientLight intensity={0.65} />
        <directionalLight position={[4, 6, 4]} intensity={1.0} color="#E5ECF5" />
        <pointLight position={[4, 4, -2]} intensity={0.9} color="#A78BFA" />
        <pointLight position={[-4, 3, 2]} intensity={0.8} color="#648CFF" />
        <MemoryLayersScene onHoverPoint={setHovered} />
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
