import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { RotateCcw, Search } from "lucide-react";

const TOTAL_SAMPLES = 1130;

/**
 * Accurate flame-graph hierarchy:
 * xStart & width strictly reflect sample weight (samples / TOTAL_SAMPLES).
 * level strictly reflects stack depth (0 = root, 1..3 = child frames).
 */
export const DEMO_FLAME_BLOCKS = [
  {
    id: "root",
    name: "root (all samples)",
    file: "uvicorn/server.py",
    line: 82,
    samples: 1130,
    level: 0,
    xStart: 0,
    width: 1,
    color: "#334155",
  },
  {
    id: "task1",
    name: "[async] Task-1: handle_request",
    file: "app/routes.py",
    line: 14,
    samples: 791,
    level: 1,
    xStart: 0,
    width: 791 / 1130,
    color: "#648CFF",
  },
  {
    id: "main_thread",
    name: "[thread] MainThread: _run_once",
    file: "asyncio/base_events.py",
    line: 1922,
    samples: 339,
    level: 1,
    xStart: 791 / 1130,
    width: 339 / 1130,
    color: "#45D6C5",
  },
  {
    id: "process_req",
    name: "process_request",
    file: "app/services.py",
    line: 45,
    samples: 497,
    level: 2,
    xStart: 0,
    width: 497 / 1130,
    color: "#7FA0FF",
  },
  {
    id: "cache_get",
    name: "cache_lookup",
    file: "app/cache.py",
    line: 29,
    samples: 294,
    level: 2,
    xStart: 497 / 1130,
    width: 294 / 1130,
    color: "#A78BFA",
  },
  {
    id: "select_poll",
    name: "selectors.select",
    file: "selectors.py",
    line: 446,
    samples: 339,
    level: 2,
    xStart: 791 / 1130,
    width: 339 / 1130,
    color: "#66E0D1",
  },
  {
    id: "db_query",
    name: "await database_query",
    file: "app/db.py",
    line: 108,
    samples: 310,
    level: 3,
    xStart: 0,
    width: 310 / 1130,
    color: "#93B1FF",
  },
  {
    id: "blocking_sleep",
    name: "time.sleep (50ms stall)",
    file: "app.py",
    line: 20,
    samples: 187,
    level: 3,
    xStart: 310 / 1130,
    width: 187 / 1130,
    color: "#F5B85B",
  },
];

function FlameScene({ search, selectedId, onHover, onSelect, controlsRef }) {
  const groupRef = useRef(null);
  const [hoveredId, setHoveredId] = useState(null);
  const query = search.trim().toLowerCase();

  useFrame(({ clock }) => {
    if (!groupRef.current || hoveredId || selectedId) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.22) * 0.07;
  });

  const sceneWidth = 6.8;
  const blockHeight = 0.44;
  const gap = 0.04;

  const blocks = useMemo(
    () =>
      DEMO_FLAME_BLOCKS.map((b) => {
        const w = Math.max(0.12, b.width * sceneWidth - gap);
        const x = -sceneWidth / 2 + (b.xStart + b.width / 2) * sceneWidth;
        const y = -0.85 + b.level * (blockHeight + 0.08);
        return { ...b, w, x, y };
      }),
    []
  );

  return (
    <>
      <group ref={groupRef}>
        <gridHelper args={[8.5, 14, "#24344D", "#152136"]} position={[0, -1.12, 0]} />
        {blocks.map((block) => {
          const isHovered = hoveredId === block.id;
          const isSelected = selectedId === block.id;
          const matchesQuery =
            !query || block.name.toLowerCase().includes(query);

          return (
            <mesh
              key={block.id}
              position={[block.x, block.y, 0]}
              scale={isHovered || isSelected ? [1, 1.08, 1.18] : [1, 1, 1]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(block.id);
                onHover(block);
              }}
              onPointerOut={() => {
                setHoveredId(null);
                onHover(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(block);
              }}
            >
              <boxGeometry args={[block.w, blockHeight, 0.72]} />
              <meshStandardMaterial
                color={block.color}
                emissive={isHovered || isSelected ? block.color : "#000000"}
                emissiveIntensity={isHovered || isSelected ? 0.65 : 0.15}
                transparent
                opacity={matchesQuery ? 0.94 : 0.25}
                roughness={0.28}
                metalness={0.18}
              />
            </mesh>
          );
        })}
      </group>
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        minDistance={3.6}
        maxDistance={9.0}
        maxPolarAngle={Math.PI / 2.02}
      />
    </>
  );
}

export function FlameGraph2DFallback({ search = "", onSelect, selectedId }) {
  const query = search.trim().toLowerCase();
  const levels = [3, 2, 1, 0];

  return (
    <div className="space-y-1.5 rounded-xl border border-slate-800 bg-[#060B14] p-3.5 font-mono text-[10px]">
      {levels.map((lvl) => (
        <div key={lvl} className="relative flex h-7 w-full gap-1">
          {DEMO_FLAME_BLOCKS.filter((b) => b.level === lvl).map((block) => {
            const matches = !query || block.name.toLowerCase().includes(query);
            return (
              <button
                key={block.id}
                type="button"
                onClick={() => onSelect?.(block)}
                style={{
                  width: `${(block.samples / TOTAL_SAMPLES) * 100}%`,
                  backgroundColor: block.color,
                }}
                className={`truncate rounded px-2 py-1 text-left font-semibold text-slate-950 transition-opacity ${
                  matches ? "opacity-100" : "opacity-30"
                } ${selectedId === block.id ? "ring-2 ring-white" : ""}`}
              >
                {block.name}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function FlameGraph3D({ inView = true, canRender3D = true }) {
  const controlsRef = useRef(null);
  const [search, setSearch] = useState("");
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(DEMO_FLAME_BLOCKS[7]);

  const active = hovered || selected;
  const pct = active
    ? ((active.samples / TOTAL_SAMPLES) * 100).toFixed(1)
    : null;

  const handleReset = () => {
    setSearch("");
    setSelected(DEMO_FLAME_BLOCKS[0]);
    controlsRef.current?.reset?.();
  };

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#111C2D] p-4 shadow-2xl shadow-black/50">
      {/* Top Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#E5ECF5]">
            Interactive 3D Flame Graph
          </span>
          <span className="rounded-md border border-[#648CFF]/25 bg-[#648CFF]/10 px-2 py-0.5 text-[10px] font-medium text-[#648CFF]">
            Demonstration Profile (Collected Samples)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9FB8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search function..."
              aria-label="Search flame graph function"
              className="w-40 rounded-lg border border-white/[0.08] bg-[#080D18] py-1.5 pl-8 pr-2.5 text-xs text-[#E5ECF5] placeholder-[#6F829E] focus:border-[#648CFF] focus:outline-none sm:w-48"
            />
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#1D2B40] px-2.5 py-1.5 text-xs font-medium text-[#E5ECF5] transition-colors hover:bg-[#243650]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#45D6C5]" />
            Reset
          </button>
        </div>
      </div>

      {/* 3D Canvas or 2D Fallback */}
      <div className="relative h-64 w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221] sm:h-72">
        {canRender3D ? (
          <Canvas
            frameloop={inView ? "always" : "never"}
            dpr={[1, 1.75]}
            camera={{ position: [0.4, 1.35, 5.9], fov: 44 }}
          >
            <ambientLight intensity={0.75} />
            <pointLight position={[5, 6, 5]} intensity={1.2} color="#648CFF" />
            <pointLight position={[-5, 3, -3]} intensity={0.7} color="#A78BFA" />
            <FlameScene
              search={search}
              selectedId={selected?.id}
              onHover={setHovered}
              onSelect={setSelected}
              controlsRef={controlsRef}
            />
          </Canvas>
        ) : (
          <div className="flex h-full items-center justify-center p-3">
            <div className="w-full">
              <FlameGraph2DFallback
                search={search}
                selectedId={selected?.id}
                onSelect={setSelected}
              />
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-2.5 left-3 rounded-md border border-white/[0.07] bg-[#111C2D]/90 px-2.5 py-1 text-[10px] text-[#8E9FB8]">
          Width = sample weight · Height = stack depth · Drag to rotate, scroll to zoom
        </div>
      </div>

      {/* Selected / Hovered Frame Details */}
      {active && (
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-white/[0.07] bg-[#1D2B40]/60 px-4 py-2.5 text-xs sm:grid-cols-4">
          <div>
            <span className="block text-[10px] text-[#8E9FB8]">Function</span>
            <span className="font-mono font-semibold text-[#648CFF]">
              {active.name}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#8E9FB8]">Source</span>
            <span className="font-mono text-[#E5ECF5]">
              {active.file}:{active.line}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#8E9FB8]">Sample Weight</span>
            <span className="font-mono text-[#E5ECF5]">
              {active.samples} / {TOTAL_SAMPLES}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#8E9FB8]">Share of Total</span>
            <span className="font-mono font-semibold text-[#45D6C5]">
              {pct}% (Depth {active.level})
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
