import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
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

  const { tubeGeo, dropLinesGeo, nodes } = useMemo(() => {
    const xSpan = 6.2;
    const pts = LATENCY_POINTS.map((d, i) => {
      const x = -xSpan / 2 + (i / (LATENCY_POINTS.length - 1)) * xSpan;
      const y = (d.ms / 150) * 2.4 - 1.0;
      const z = Math.sin(i * 0.8) * 0.65;
      return { vec: new THREE.Vector3(x, y, z), ...d };
    });

    const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.vec));
    const geo = new THREE.TubeGeometry(curve, 56, 0.055, 14, false);

    // Vertical spatial drop-stems from each node to the floor grid
    const stemVerts = [];
    pts.forEach((p) => {
      stemVerts.push(p.vec.x, p.vec.y, p.vec.z);
      stemVerts.push(p.vec.x, -1.07, p.vec.z);
    });
    const stems = new THREE.BufferGeometry();
    stems.setAttribute("position", new THREE.Float32BufferAttribute(stemVerts, 3));

    return { tubeGeo: geo, dropLinesGeo: stems, nodes: pts };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current || hoveredIdx !== null) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.25) * 0.09;
  });

  return (
    <group ref={groupRef}>
      <gridHelper args={[8.2, 12, "#24344D", "#142034"]} position={[0, -1.07, 0]} />

      <lineSegments geometry={dropLinesGeo}>
        <lineBasicMaterial color="#648CFF" transparent opacity={0.28} />
      </lineSegments>

      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color="#648CFF"
          emissive="#3B5CCC"
          emissiveIntensity={0.55}
          roughness={0.22}
          metalness={0.3}
        />
      </mesh>

      {nodes.map((node, idx) => {
        const isHovered = hoveredIdx === idx;
        const isSpike = node.ms > 120;
        const nodeColor = isHovered ? "#45D6C5" : isSpike ? "#F16D83" : "#45D6C5";
        return (
          <group key={node.time} position={node.vec}>
            <mesh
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
              <sphereGeometry args={[0.11, 18, 18]} />
              <meshStandardMaterial
                color={nodeColor}
                emissive={nodeColor}
                emissiveIntensity={0.8}
              />
            </mesh>
            {isHovered && (
              <Html distanceFactor={8} position={[0, 0.28, 0]} center>
                <div className="pointer-events-none whitespace-nowrap rounded-lg border border-white/15 bg-[#111C2D]/95 px-2.5 py-1 font-mono text-[10px] text-[#E5ECF5] shadow-xl">
                  {node.time} · {node.ms} ms ({node.status})
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

export default function ResponseTime3DGraph({ inView = true }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221]">
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-10 flex items-center justify-between text-[11px]">
        <div>
          <span className="font-semibold text-[#E5ECF5]">3D Response Trajectory</span>
          <span className="ml-2 rounded border border-[#648CFF]/25 bg-[#648CFF]/10 px-1.5 py-0.5 text-[9px] text-[#648CFF]">
            Demo Data
          </span>
        </div>
        <span className="font-mono text-[#648CFF]">
          {hovered
            ? `${hovered.time} · ${hovered.ms} ms (${hovered.status})`
            : "Hover nodes · Drag to rotate"}
        </span>
      </div>

      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [1.0, 1.8, 5.4], fov: 40 }}
      >
        <ambientLight intensity={0.65} />
        <directionalLight position={[4, 6, 4]} intensity={1.0} color="#E5ECF5" />
        <pointLight position={[-3, 3, 2]} intensity={0.9} color="#648CFF" />
        <ResponseTubeScene onHoverPoint={setHovered} />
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
