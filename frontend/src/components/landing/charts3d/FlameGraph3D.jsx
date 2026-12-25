import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Edges, OrbitControls } from "@react-three/drei";
import { Code2, Layers, RotateCcw, Search } from "lucide-react";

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
    group: "Process Root",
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
    group: "Async Coroutine",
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
    group: "OS Thread",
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
    group: "Async Coroutine",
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
    group: "Memory / Cache",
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
    group: "OS Thread",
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
    group: "Async I/O",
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
    group: "Blocking Call",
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
  const progressRef = useRef(0);
  const [hoveredId, setHoveredId] = useState(null);
  const query = search.trim().toLowerCase();

  useFrame(({ clock }, delta) => {
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + delta * 1.25);
    }
    if (!groupRef.current || hoveredId || selectedId) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.2) * 0.08;
  });

  const sceneWidth = 7.2;
  const blockHeight = 0.44;
  const gap = 0.045;

  const blocks = useMemo(
    () =>
      DEMO_FLAME_BLOCKS.map((b) => {
        const w = Math.max(0.14, b.width * sceneWidth - gap);
        const x = -sceneWidth / 2 + (b.xStart + b.width / 2) * sceneWidth;
        const y = -0.82 + b.level * (blockHeight + 0.08);
        return { ...b, w, x, y };
      }),
    []
  );

  const buildProgress = progressRef.current || 1;

  return (
    <>
      <group ref={groupRef}>
        <gridHelper args={[9.0, 16, "#24344D", "#142034"]} position={[0, -1.1, 0]} />
        {blocks.map((block) => {
          const isHovered = hoveredId === block.id;
          const isSelected = selectedId === block.id;
          const matchesQuery =
            !query || block.name.toLowerCase().includes(query);
          const levelScale = Math.min(
            1,
            Math.max(0.12, (buildProgress - block.level * 0.14) * 2.2)
          );

          return (
            <mesh
              key={block.id}
              position={[block.x, block.y, 0]}
              scale={
                isHovered || isSelected
                  ? [1, 1.08 * levelScale, 1.18]
                  : [1, levelScale, 1]
              }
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
              <boxGeometry args={[block.w, blockHeight, 0.82]} />
              <meshStandardMaterial
                color={block.color}
                emissive={isHovered || isSelected ? block.color : "#080D18"}
                emissiveIntensity={isHovered || isSelected ? 0.55 : 0.12}
                transparent
                opacity={matchesQuery ? 0.94 : 0.22}
                roughness={0.28}
                metalness={0.22}
              />
              <Edges
                scale={1.005}
                threshold={15}
                color={isHovered || isSelected ? "#E5ECF5" : "#080D18"}
              />
            </mesh>
          );
        })}
      </group>
      <OrbitControls
        ref={controlsRef}
        enablePan
        minDistance={3.6}
        maxDistance={9.5}
        maxPolarAngle={Math.PI / 2.02}
      />
    </>
  );
}

export default function FlameGraph3D({ inView = true }) {
  const controlsRef = useRef(null);
  const [search, setSearch] = useState("");
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(DEMO_FLAME_BLOCKS[7]);

  const active = hovered || selected;
  const pct = active
    ? ((active.samples / TOTAL_SAMPLES) * 100).toFixed(1)
    : "0.0";

  const handleReset = () => {
    setSearch("");
    setSelected(DEMO_FLAME_BLOCKS[0]);
    controlsRef.current?.reset?.();
  };

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-2xl shadow-black/50">
      {/* Top Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold text-[#E5ECF5]">
            3D Stack Observatory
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
              className="w-40 rounded-lg border border-white/[0.08] bg-[#080D18] py-1.5 pl-8 pr-2.5 text-xs text-[#E5ECF5] placeholder-[#6F829E] focus:border-[#648CFF] focus:outline-none sm:w-52"
            />
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#E5ECF5] transition-colors hover:bg-[#243650]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#45D6C5]" />
            Reset View
          </button>
        </div>
      </div>

      {/* Main Split: 3D Flame Canvas + Function Inspector Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="relative h-72 overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B1221] sm:h-80 lg:col-span-8">
          <Canvas
            frameloop={inView ? "always" : "never"}
            dpr={[1, 1.75]}
            camera={{ position: [0.6, 1.5, 6.1], fov: 42 }}
          >
            <ambientLight intensity={0.65} />
            <directionalLight position={[5, 7, 5]} intensity={1.15} color="#E5ECF5" />
            <pointLight position={[-5, 3, -3]} intensity={0.85} color="#A78BFA" />
            <pointLight position={[3, 2, 4]} intensity={0.75} color="#648CFF" />
            <FlameScene
              search={search}
              selectedId={selected?.id}
              onHover={setHovered}
              onSelect={setSelected}
              controlsRef={controlsRef}
            />
          </Canvas>

          <div className="pointer-events-none absolute bottom-2.5 left-3 rounded-md border border-white/[0.07] bg-[#111C2D]/90 px-2.5 py-1 text-[10px] text-[#8E9FB8]">
            Width = sample weight · Height = stack depth · Drag to rotate, right-drag to pan, scroll to zoom
          </div>
        </div>

        {/* Function Inspector Panel */}
        <div className="flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#0B1221] p-4 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8E9FB8]">
                <Code2 className="h-3.5 w-3.5 text-[#648CFF]" />
                Function Inspector
              </span>
              {active && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-[#080D18]"
                  style={{ backgroundColor: active.color }}
                >
                  {active.group}
                </span>
              )}
            </div>

            {active && (
              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-[11px] text-[#8E9FB8]">Selected Frame</p>
                  <p className="mt-0.5 break-all font-mono text-sm font-semibold text-[#E5ECF5]">
                    {active.name}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/[0.06] bg-[#111C2D] p-3 text-xs">
                  <div>
                    <span className="block text-[10px] text-[#8E9FB8]">Source</span>
                    <span className="font-mono text-[#E5ECF5]">
                      {active.file}:{active.line}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#8E9FB8]">Stack Depth</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#648CFF]">
                      <Layers className="h-3 w-3" /> Level {active.level}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8E9FB8]">Sample Weight</span>
                    <span className="font-mono font-semibold text-[#45D6C5]">
                      {active.samples} / {TOTAL_SAMPLES} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#1D2B40]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: active.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <p className="mt-4 border-t border-white/[0.06] pt-3 text-[11px] leading-relaxed text-[#8E9FB8]">
            Click any 3D block to inspect its source location and sample share.
            Width and depth strictly preserve collected profiling semantics.
          </p>
        </div>
      </div>
    </div>
  );
}
