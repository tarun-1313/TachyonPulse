import React from "react";
import { Link } from "react-router-dom";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight, Layers } from "lucide-react";
import { MOTION_EASE } from "./MotionPrimitives";
import { CyberNetworkCanvas } from "./CyberBackground";
import HeroTopology from "./HeroTopology";

const GRADIENT_PHRASE = "Every Layer";

export default function HeroSection() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 110, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 110, damping: 22 });

  const deckRotateY = useTransform(smoothX, [-0.5, 0.5], [-4.5, 4.5]);
  const deckRotateX = useTransform(smoothY, [-0.5, 0.5], [3.5, -3.5]);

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

        {/* Right: Organized Interactive Application Topology */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.16, ease: MOTION_EASE }}
          style={{
            rotateX: deckRotateX,
            rotateY: deckRotateY,
            transformPerspective: 1100,
          }}
          className="relative lg:col-span-7"
        >
          <HeroTopology onResetPerspective={handleMouseLeave} />
        </motion.div>
      </div>
    </section>
  );
}
