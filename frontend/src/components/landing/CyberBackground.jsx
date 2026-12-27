import React, { useEffect, useRef } from "react";

/**
 * Global SOC-inspired backdrop: midnight radial gradients, fine cyber grid,
 * subtle digital noise texture, and zero-rerender cursor-reactive ambient glow (desktop only).
 */
export function GlobalCyberBackdrop() {
  const glowRef = useRef(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(pointer: coarse)").matches ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }

    const onPointerMove = (e) => {
      if (!glowRef.current) return;
      glowRef.current.style.setProperty("--cx", `${e.clientX}px`);
      glowRef.current.style.setProperty("--cy", `${e.clientY}px`);
      glowRef.current.style.opacity = "1";
    };

    const onPointerLeave = () => {
      if (glowRef.current) glowRef.current.style.opacity = "0";
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Deep midnight atmospheric washes */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 85% 55% at 50% -10%, rgba(100,140,255,0.12), transparent 65%), radial-gradient(ellipse 65% 45% at 85% 30%, rgba(167,139,250,0.07), transparent 60%), radial-gradient(ellipse 60% 45% at 15% 75%, rgba(69,214,197,0.06), transparent 60%)",
        }}
      />

      {/* Fine cyber grid */}
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(100, 140, 255, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(100, 140, 255, 0.14) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(ellipse 90% 80% at 50% 35%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 90% 80% at 50% 35%, #000 35%, transparent 100%)",
        }}
      />

      {/* Fine digital noise texture */}
      <div className="tp-cyber-noise absolute inset-0" />

      {/* Cursor-reactive ambient spotlight (desktop only) */}
      <div
        ref={glowRef}
        className="absolute inset-0 opacity-0 transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(520px circle at var(--cx, 50%) var(--cy, 30%), rgba(69, 214, 197, 0.055), rgba(100, 140, 255, 0.03) 40%, transparent 70%)",
        }}
      />
    </div>
  );
}

/**
 * Lightweight HTML5 Canvas animated network mesh with glowing nodes,
 * thin connecting edges, and occasional data-packet pulses.
 * Pauses automatically when scrolled out of view and respects reduced-motion.
 */
export function CyberNetworkCanvas({ density = "high", className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return undefined;

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return undefined;

    let ctx = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return undefined;
    }
    if (!ctx) return undefined;

    let animId = 0;
    let isVisible = true;
    let width = 0;
    let height = 0;

    const isMobile = window.innerWidth < 768;
    const nodeCount =
      density === "high" ? (isMobile ? 16 : 34) : isMobile ? 10 : 18;
    const maxDist = density === "high" ? 165 : 140;

    const nodes = Array.from({ length: nodeCount }, (_, i) => ({
      x: ((Math.sin(i * 19.37) * 43758.54) % 1 + 1) % 1,
      y: ((Math.cos(i * 47.13) * 24634.63) % 1 + 1) % 1,
      vx: (Math.sin(i * 7.1) * 0.00022) || 0.00015,
      vy: (Math.cos(i * 11.3) * 0.00022) || -0.00014,
      phase: i * 0.9,
      isMint: i % 3 === 0,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width || window.innerWidth;
      height = rect.height || 500;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    let observer = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          isVisible = Boolean(entry?.isIntersecting);
        },
        { threshold: 0.02 }
      );
      observer.observe(canvas);
    }

    let t = 0;
    const render = () => {
      animId = window.requestAnimationFrame(render);
      if (!isVisible) return;

      t += 0.016;
      ctx.clearRect(0, 0, width, height);

      // Update node positions smoothly
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0.02 || n.x > 0.98) n.vx *= -1;
        if (n.y < 0.04 || n.y > 0.96) n.vy *= -1;
      }

      // Draw connecting lines and occasional packet pulses
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        const ax = a.x * width;
        const ay = a.y * height;

        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const bx = b.x * width;
          const by = b.y * height;
          const dx = bx - ax;
          const dy = by - ay;
          const dist = Math.hypot(dx, dy);

          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * (density === "high" ? 0.22 : 0.13);
            ctx.strokeStyle =
              (i + j) % 2 === 0
                ? `rgba(100, 140, 255, ${alpha})`
                : `rgba(69, 214, 197, ${alpha * 0.9})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();

            // Traveling data packet pulse on selected edges
            if ((i + j) % 7 === 0) {
              const p = (t * 0.35 + (i * 0.17)) % 1;
              const px = ax + dx * p;
              const py = ay + dy * p;
              ctx.fillStyle = `rgba(69, 214, 197, ${alpha * 2.6})`;
              ctx.beginPath();
              ctx.arc(px, py, 1.6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // Draw glowing nodes
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const nx = n.x * width;
        const ny = n.y * height;
        const pulse = 0.55 + 0.45 * Math.sin(t * 1.8 + n.phase);
        const radius = density === "high" ? 1.8 + pulse * 0.9 : 1.4 + pulse * 0.6;

        ctx.fillStyle = n.isMint
          ? `rgba(69, 214, 197, ${0.45 + pulse * 0.4})`
          : `rgba(100, 140, 255, ${0.4 + pulse * 0.38})`;
        ctx.beginPath();
        ctx.arc(nx, ny, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      observer?.disconnect();
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}

/**
 * SOC Radar Rings & Slow Scanning Beam for Dashboard Showcase.
 */
export function RadarRingsBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Radial illumination behind dashboard */}
      <div
        className="absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, rgba(100,140,255,0.14) 0%, rgba(69,214,197,0.06) 45%, transparent 72%)",
        }}
      />

      {/* Concentric radar circles */}
      <div className="absolute left-1/2 top-1/2 flex h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 items-center justify-center">
        <div className="absolute h-[360px] w-[360px] rounded-full border border-[#648CFF]/10" />
        <div className="absolute h-[540px] w-[540px] rounded-full border border-[#45D6C5]/10" />
        <div className="absolute h-[740px] w-[740px] rounded-full border border-[#A78BFA]/10" />

        {/* Slow rotating radar sweep */}
        <div
          className="tp-radar-sweep absolute h-[740px] w-[740px] rounded-full opacity-40"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(69, 214, 197, 0.12) 0deg, rgba(100, 140, 255, 0.04) 28deg, transparent 58deg, transparent 360deg)",
          }}
        />
      </div>
    </div>
  );
}

/**
 * Technical Cyber Floor Grid, Diagonal Data Trails & Scan Sweep
 * for Python Profiling & 3D Flame Graph section.
 */
export function TechnicalScanBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Perspective cyber floor */}
      <div className="tp-perspective-grid absolute inset-x-0 bottom-0 h-80 opacity-65" />

      {/* Subtle vertical light scan sweep */}
      <div className="tp-scan-sweep absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-[#648CFF]/[0.05] to-transparent" />

      {/* Diagonal data-stream light trails */}
      <div className="tp-diagonal-stream absolute -left-1/4 top-1/4 h-px w-1/2 rotate-12 bg-gradient-to-r from-transparent via-[#45D6C5]/40 to-transparent" />
      <div
        className="tp-diagonal-stream absolute left-1/3 top-1/2 h-px w-1/2 -rotate-12 bg-gradient-to-r from-transparent via-[#A78BFA]/35 to-transparent"
        style={{ animationDelay: "4.5s" }}
      />
    </div>
  );
}

/**
 * Blue-Violet Atmospheric Gradient & Flowing Digital Wave for Footer.
 */
export function FooterCyberWave() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute inset-x-0 bottom-0 h-72 opacity-80"
        style={{
          background:
            "radial-gradient(ellipse 75% 80% at 50% 100%, rgba(100,140,255,0.12), rgba(167,139,250,0.06) 45%, transparent 75%)",
        }}
      />
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-24 w-full opacity-25"
      >
        <path
          d="M0,64 C240,24 480,104 720,64 C960,24 1200,96 1440,56"
          fill="none"
          stroke="#648CFF"
          strokeWidth="1.2"
        />
        <path
          d="M0,84 C320,112 640,36 960,76 C1160,98 1320,64 1440,78"
          fill="none"
          stroke="#A78BFA"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
