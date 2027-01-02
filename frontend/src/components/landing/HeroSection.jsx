import React, { lazy } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Cpu,
  Layers,
} from "lucide-react";
import { MOTION_EASE } from "./MotionPrimitives";
import { CyberNetworkCanvas } from "./CyberBackground";
import Canvas3DWrapper from "./charts3d/Canvas3DWrapper";

const HeroTopology3D = lazy(() => import("./HeroTopology3D"));

function HeroTopology2DFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B1221]/90 p-6">
      <svg viewBox="0 0 420 280" className="h-full w-full max-w-[440px]">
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
            <text x={n.x} y={n.y + n.r + 13} textAnchor="middle" fill="#E5ECF5" fontSize="10" fontFamily="monospace">{n.label}</text>
            <text x={n.x} y={n.y + 3} textAnchor="middle" fill={n.color} fontSize="8" fontFamily="monospace">{n.sub}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

const GRADIENT_PHRASE = "Every Layer";

export default function HeroSection() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 110, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 110, damping: 22 });

  const deckRotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const deckRotateX = useTransform(smoothY, [-0.5, 0.5], [5, -5]);

  const panelTopX = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);
  const panelTopY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);
  const panelBottomX = useTransform(smoothX, [-0.5, 0.5], [14, -14]);
  const panelBottomY = useTransform(smoothY, [-0.5, 0.5], [10, -10]);

  const handleMouseMove = (e) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden border-b border-white/[0.06] bg-[#080D18] py-16 sm:py-24 lg:py-28"
    >
      {/* Subtle Cyber Network Mesh + Grid */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-75">
        <CyberNetworkCanvas density="medium" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #648CFF 1px, transparent 1px), linear-gradient(to bottom, #648CFF 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Volumetric Aurora */}
      <div
        className="tp-aurora pointer-events-none absolute -top-40 left-1/2 h-[440px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#648CFF]/15 via-[#A78BFA]/10 to-[#45D6C5]/10 blur-[130px]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Editorial Copy & CTAs */}
        <div className="lg:col-span-5">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#111C2D]/80 px-3.5 py-1 text-[11px] font-semibold tracking-wider text-[#45D6C5] backdrop-blur-md"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#45D6C5] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#45D6C5]" />
            </span>
            UNIFIED APM COMMAND CENTER
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: MOTION_EASE }}
            className="mt-6 text-4xl font-bold tracking-tight text-[#E5ECF5] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]"
          >
            Understand{" "}
            <span className="bg-gradient-to-r from-[#45D6C5] via-[#648CFF] to-[#A78BFA] bg-clip-text text-transparent">
              {GRADIENT_PHRASE}
            </span>{" "}
            of Your Application.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: MOTION_EASE }}
            className="mt-5 max-w-lg text-base leading-relaxed text-[#94A3B8] sm:text-lg"
          >
            Monitor websites, profile Python applications, trace requests and
            discover performance bottlenecks through one unified observability
            platform.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.28, ease: MOTION_EASE }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/dashboard"
                className="group inline-flex items-center gap-2 rounded-xl bg-[#45D6C5] px-6 py-3.5 text-sm font-semibold text-[#080D18] shadow-lg shadow-[#45D6C5]/20 transition-all hover:bg-[#5DE0D1]"
              >
                Explore Platform
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <a
                href="#architecture"
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#111C2D]/75 px-6 py-3.5 text-sm font-semibold text-[#E5ECF5] backdrop-blur-md transition-colors hover:border-[#648CFF]/40 hover:bg-[#18263A]"
              >
                <Layers className="h-4 w-4 text-[#648CFF]" />
                View Architecture
              </a>
            </motion.div>
          </motion.div>

          {/* Capability Labels */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.36 }}
            className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#94A3B8]"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#45D6C5]" />
              Website Monitoring
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#648CFF]" />
              Python Profiling
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" />
              Distributed Tracing
            </span>
          </motion.div>
        </div>

        {/* Right: Lightweight 3D Observability Network Topology + Floating Telemetry */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.16, ease: MOTION_EASE }}
          className="relative lg:col-span-7"
        >
          {/* Floating Panel: CPU & Memory Telemetry */}
          <motion.div
            style={{ x: panelTopX, y: panelTopY }}
            className="tp-float pointer-events-none absolute -right-2 -top-4 z-30 hidden rounded-xl border border-white/[0.12] bg-[#18263A]/90 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl sm:flex sm:items-center sm:gap-2.5"
          >
            <Cpu className="h-4 w-4 text-[#45D6C5]" />
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#E5ECF5]">
                CPU 18.4% &middot; RSS 64 MB
              </p>
              <p className="text-[9px] text-[#94A3B8]">
                Python 3.11 Agent (Demo)
              </p>
            </div>
          </motion.div>

          {/* Floating Panel: Event-Loop Stall */}
          <motion.div
            style={{ x: panelBottomX, y: panelBottomY }}
            className="tp-float pointer-events-none absolute -bottom-4 -left-2 z-30 hidden rounded-xl border border-[#F5B85B]/30 bg-[#18263A]/90 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl sm:flex sm:items-center sm:gap-2.5"
          >
            <AlertTriangle className="h-4 w-4 text-[#F5B85B]" />
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#E5ECF5]">
                50ms Event-Loop Stall
              </p>
              <p className="text-[9px] text-[#94A3B8]">
                time.sleep() detected (Demo)
              </p>
            </div>
          </motion.div>

          {/* 3D Network Container */}
          <motion.div
            style={{
              rotateX: deckRotateX,
              rotateY: deckRotateY,
              transformPerspective: 1200,
            }}
            className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111C2D]/85 p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl"
          >
            <div className="mb-2 flex items-center justify-between border-b border-white/[0.06] px-2 pb-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-mono text-[#E5ECF5]">
                <Activity className="h-3.5 w-3.5 text-[#45D6C5]" />
                live-topology / 6-node mesh
              </span>
              <span className="rounded border border-[#648CFF]/30 bg-[#648CFF]/10 px-2 py-0.5 text-[10px] font-medium text-[#648CFF]">
                Illustrative Demo
              </span>
            </div>

            <Canvas3DWrapper
              heightClass="h-[320px] sm:h-[360px]"
              fallback={<HeroTopology2DFallback />}
            >
              {({ inView, tier }) => (
                <HeroTopology3D inView={inView} tier={tier} />
              )}
            </Canvas3DWrapper>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
