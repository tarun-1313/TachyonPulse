import React, { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

export const MOTION_EASE = [0.22, 1, 0.36, 1];

/**
 * Scroll-triggered fade-up / scale reveal with once-only viewport observation.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  y = 20,
  scale = 1,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Orchestrated stagger wrapper for grids and lists.
 */
export function StaggerContainer({
  children,
  className = "",
  staggerDelay = 0.07,
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = "" }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.5, ease: MOTION_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Interactive card with pointer-following radial glow and desktop-only subtle 3D tilt.
 */
export function InteractiveGlowCard({
  children,
  className = "",
  glowColor = "rgba(100, 140, 255, 0.12)",
  tilt = true,
}) {
  const cardRef = useRef(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [3.5, -3.5]), {
    stiffness: 220,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-3.5, 3.5]), {
    stiffness: 220,
    damping: 22,
  });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    // Skip tilt & pointer glow on touch/coarse pointer devices
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches
    ) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    setSpot({ x: relX, y: relY, active: true });
    if (tilt) {
      mouseX.set(relX / rect.width - 0.5);
      mouseY.set(relY / rect.height - 0.5);
    }
  };

  const handleMouseLeave = () => {
    setSpot((prev) => ({ ...prev, active: false }));
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        tilt
          ? {
              rotateX,
              rotateY,
              transformPerspective: 1000,
            }
          : undefined
      }
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: MOTION_EASE }}
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111C2D] transition-colors duration-300 hover:border-white/[0.15] hover:bg-[#142136] hover:shadow-xl hover:shadow-black/40 focus-within:ring-2 focus-within:ring-[#648CFF]/50 ${className}`}
    >
      {/* Pointer-tracking radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}px ${spot.y}px, ${glowColor}, transparent 70%)`,
        }}
      />
      {/* Top hairline gradient highlight on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#648CFF]/45 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/**
 * Shared atmospheric background grid + subtle noise overlay for the landing page.
 */
export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Fine architectural grid */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(30, 41, 59, 0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(30, 41, 59, 0.55) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, #000 50%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, #000 50%, transparent 100%)",
        }}
      />
    </div>
  );
}
