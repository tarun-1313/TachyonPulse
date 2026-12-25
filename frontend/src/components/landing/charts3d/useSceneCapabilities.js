import { useEffect, useRef, useState } from "react";

/**
 * Detects WebGL support, reduced-motion preference, device tier, and viewport visibility
 * so 3D scenes pause when offscreen and fall back cleanly to 2D on mobile/reduced-motion/jsdom.
 */
export function useSceneCapabilities() {
  const containerRef = useRef(null);
  const [inView, setInView] = useState(true);
  const [tier, setTier] = useState(() => {
    if (typeof window === "undefined") return "2d";
    return window.innerWidth < 768 ? "mobile" : "desktop";
  });
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [webglSupported, setWebglSupported] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    // Check WebGL safely (returns false in jsdom or restricted environments)
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      setWebglSupported(Boolean(gl));
    } catch {
      setWebglSupported(false);
    }

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => setReducedMotion(Boolean(mq?.matches));
    mq?.addEventListener?.("change", onMotionChange);

    const onResize = () => {
      if (window.innerWidth < 768) setTier("mobile");
      else if (window.innerWidth < 1024) setTier("tablet");
      else setTier("desktop");
    };
    onResize();
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      mq?.removeEventListener?.("change", onMotionChange);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const canRender3D = webglSupported && !reducedMotion && tier !== "mobile";

  return {
    containerRef,
    inView,
    tier,
    reducedMotion,
    webglSupported,
    canRender3D,
  };
}
