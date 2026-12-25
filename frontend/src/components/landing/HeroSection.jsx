import React, { lazy } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Cpu, Globe } from "lucide-react";
import { MOTION_EASE } from "./MotionPrimitives";
import Canvas3DWrapper from "./charts3d/Canvas3DWrapper";

const HeroParticleField3D = lazy(() => import("./HeroParticleField3D"));

const GRADIENT_PHRASE = "One Clear Picture.";

export default function HeroSection() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 22 });

  // True 3D perspective tilt on the floating hero dashboard
  const cardRotateY = useTransform(smoothX, [-0.5, 0.5], [-7, 7]);
  const cardRotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);
  const cardX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const cardY = useTransform(smoothY, [-0.5, 0.5], [-8, 8]);

  const badgeLeftX = useTransform(smoothX, [-0.5, 0.5], [16, -16]);
  const badgeLeftY = useTransform(smoothY, [-0.5, 0.5], [12, -12]);
  const badgeRightX = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);
  const badgeRightY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);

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
      {/* 3D Particle Network Background (Desktop/Tablet WebGL) */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-75">
        <Canvas3DWrapper heightClass="h-full" fallback={null}>
          {({ inView, tier }) => (
            <HeroParticleField3D inView={inView} tier={tier} />
          )}
        </Canvas3DWrapper>
      </div>

      {/* Animated aurora & data-stream ambience */}
      <div
        className="tp-aurora pointer-events-none absolute -top-36 left-1/2 h-[440px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#648CFF]/15 via-[#A78BFA]/10 to-[#45D6C5]/10 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-1/3 h-px overflow-hidden opacity-40"
        aria-hidden="true"
      >
        <div className="tp-stream h-px w-1/3 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Copy & CTAs */}
        <div className="lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-[#648CFF]/25 bg-[#648CFF]/10 px-3.5 py-1 text-[11px] font-semibold tracking-wider text-[#648CFF] shadow-sm shadow-cyan-500/10 backdrop-blur-sm"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#45D6C5] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#45D6C5]" />
            </span>
            APPLICATION OBSERVABILITY PLATFORM
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: MOTION_EASE }}
            className="mt-5 text-4xl font-bold tracking-tight text-[#E5ECF5] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1]"
          >
            Your Applications. Every Signal.{" "}
            <span className="inline-block bg-gradient-to-r from-[#45D6C5] via-[#648CFF] to-[#A78BFA] bg-clip-text text-transparent">
              {GRADIENT_PHRASE.split("").map((ch, idx) => (
                <motion.span
                  key={`${ch}-${idx}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: 0.25 + idx * 0.022,
                    ease: MOTION_EASE,
                  }}
                  className="inline-block whitespace-pre"
                >
                  {ch}
                </motion.span>
              ))}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: MOTION_EASE }}
            className="mt-5 max-w-xl text-base leading-relaxed text-[#C5D1E3] sm:text-lg"
          >
            Monitor website health, understand Python application behaviour, and
            uncover performance bottlenecks with powerful observability and
            profiling capabilities.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3, ease: MOTION_EASE }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/dashboard"
                className="group inline-flex items-center gap-2 rounded-xl bg-[#45D6C5] px-6 py-3.5 text-sm font-semibold text-[#080D18] shadow-lg shadow-[#45D6C5]/20 transition-all hover:bg-[#5DE0D1] hover:shadow-[#45D6C5]/30"
              >
                Explore Dashboard
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-slate-900/70 px-6 py-3.5 text-sm font-semibold text-[#E5ECF5] backdrop-blur-sm transition-colors hover:border-[#648CFF]/35 hover:bg-slate-800/80 hover:text-[#E5ECF5]"
              >
                Discover Features
              </a>
            </motion.div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-6 text-xs font-medium text-[#8E9FB8]"
          >
            Built for developers who want to understand what is happening inside
            their applications.
          </motion.p>
        </div>

        {/* Right: Floating 3D Product Interface Preview with Energy Rings */}
        <motion.div
          initial={{ opacity: 0, y: 26, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.18, ease: MOTION_EASE }}
          className="relative lg:col-span-6"
        >
          {/* Animated Cyan Energy Rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 hidden items-center justify-center lg:flex"
          >
            <div className="h-[380px] w-[380px] animate-pulse rounded-full border border-[#648CFF]/15 shadow-[0_0_80px_rgba(100,140,255,0.08)]" />
            <div className="absolute h-[450px] w-[450px] rounded-full border border-teal-500/10" />
          </div>

          {/* Floating Telemetry Pill - Top Right (desktop) */}
          <motion.div
            style={{ x: badgeRightX, y: badgeRightY }}
            className="tp-float pointer-events-none absolute -right-3 -top-5 z-20 hidden rounded-xl border border-[#45D6C5]/25 bg-[#111C2D]/90 px-3 py-2 shadow-xl shadow-black/50 backdrop-blur-md xl:flex xl:items-center xl:gap-2"
          >
            <CheckCircle2 className="h-4 w-4 text-[#45D6C5]" />
            <div>
              <p className="text-[10px] font-semibold text-[#E5ECF5]">
                99.94% Availability
              </p>
              <p className="text-[9px] text-[#8E9FB8]">Sample HTTP Checks</p>
            </div>
          </motion.div>

          {/* Floating Telemetry Pill - Bottom Left (desktop) */}
          <motion.div
            style={{ x: badgeLeftX, y: badgeLeftY }}
            className="tp-float pointer-events-none absolute -bottom-5 -left-4 z-20 hidden rounded-xl border border-[#F5B85B]/25 bg-[#111C2D]/90 px-3 py-2 shadow-xl shadow-black/50 backdrop-blur-md xl:flex xl:items-center xl:gap-2"
          >
            <AlertTriangle className="h-4 w-4 text-[#F5B85B]" />
            <div>
              <p className="text-[10px] font-semibold text-[#E5ECF5]">
                50ms Stall Detected
              </p>
              <p className="text-[9px] text-[#8E9FB8]">time.sleep (demo)</p>
            </div>
          </motion.div>

          <motion.div
            style={{
              x: cardX,
              y: cardY,
              rotateX: cardRotateX,
              rotateY: cardRotateY,
              transformPerspective: 1100,
            }}
            className="relative rounded-2xl border border-[#648CFF]/20 bg-[#111C2D]/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-md"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.07] pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#F5B85B]/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-2 font-mono text-[11px] text-[#8E9FB8]">
                  tachyonpulse / overview
                </span>
              </div>
              <span className="rounded-md border border-[#648CFF]/25 bg-[#648CFF]/10 px-2 py-0.5 text-[10px] font-medium text-[#648CFF]">
                Demo Preview
              </span>
            </div>

            {/* Mini Summary Strip */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-3">
                <div className="flex items-center justify-between text-[11px] text-[#8E9FB8]">
                  <span>Websites</span>
                  <Globe className="h-3.5 w-3.5 text-[#45D6C5]" />
                </div>
                <p className="mt-1 text-base font-semibold text-[#E5ECF5]">
                  12 / 12
                </p>
                <p className="text-[10px] text-[#45D6C5]">All Online</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-3">
                <div className="flex items-center justify-between text-[11px] text-[#8E9FB8]">
                  <span>Avg Latency</span>
                  <Activity className="h-3.5 w-3.5 text-[#A78BFA]" />
                </div>
                <p className="mt-1 text-base font-semibold text-[#E5ECF5]">84 ms</p>
                <p className="text-[10px] text-[#8E9FB8]">Sample HTTP</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-3">
                <div className="flex items-center justify-between text-[11px] text-[#8E9FB8]">
                  <span>CPU / Mem</span>
                  <Cpu className="h-3.5 w-3.5 text-[#45D6C5]" />
                </div>
                <p className="mt-1 text-base font-semibold text-[#E5ECF5]">
                  18% &middot; 64MB
                </p>
                <p className="text-[10px] text-[#648CFF]">Agent Active</p>
              </div>
            </div>

            {/* Animated Response-Time SVG Trend */}
            <div className="mt-3 rounded-xl border border-white/[0.07] bg-[#0B1221] p-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#C5D1E3]">
                  Response-Time Trend
                </span>
                <span className="font-mono text-[#45D6C5]">p95: 112 ms</span>
              </div>
              <svg viewBox="0 0 320 60" className="h-14 w-full overflow-visible">
                <defs>
                  <linearGradient id="heroLineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#648CFF" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#648CFF" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <motion.path
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.9, delay: 0.45 }}
                  d="M0 44 Q40 36 80 38 T160 28 T240 34 T320 18 L320 60 L0 60 Z"
                  fill="url(#heroLineGrad)"
                />
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, delay: 0.35, ease: MOTION_EASE }}
                  d="M0 44 Q40 36 80 38 T160 28 T240 34 T320 18"
                  fill="none"
                  stroke="#648CFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <motion.circle
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: 1.4 }}
                  cx="320"
                  cy="18"
                  r="3.5"
                  fill="#45D6C5"
                />
              </svg>
            </div>

            {/* Mini Flame Graph Bars */}
            <div className="mt-3 rounded-xl border border-white/[0.07] bg-[#0B1221] p-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#C5D1E3]">
                  Async Flame Graph Preview
                </span>
                <span className="text-[#8E9FB8]">1,130 samples (demo)</span>
              </div>
              <div className="space-y-1 font-mono text-[10px]">
                <motion.div
                  initial={{ opacity: 0, scaleX: 0.85 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  transition={{ duration: 0.45, delay: 0.5, ease: MOTION_EASE }}
                  className="flex origin-left gap-1"
                >
                  <div className="w-7/12 rounded bg-cyan-500/85 px-2 py-0.5 font-semibold text-[#080D18]">
                    request_handler
                  </div>
                  <div className="w-5/12 rounded bg-teal-500/75 px-2 py-0.5 font-semibold text-[#080D18]">
                    background_loop
                  </div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, scaleX: 0.85 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  transition={{ duration: 0.45, delay: 0.62, ease: MOTION_EASE }}
                  className="flex origin-left gap-1"
                >
                  <div className="w-4/12 rounded bg-sky-400/85 px-2 py-0.5 font-semibold text-[#080D18]">
                    database_query
                  </div>
                  <div className="w-3/12 rounded bg-[#F5B85B]/90 px-2 py-0.5 font-semibold text-[#080D18]">
                    time.sleep (50ms)
                  </div>
                  <div className="w-5/12 rounded bg-indigo-400/75 px-2 py-0.5 font-semibold text-[#080D18]">
                    _poll
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
