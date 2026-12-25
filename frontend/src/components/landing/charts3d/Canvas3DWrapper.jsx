import React, { Component, Suspense } from "react";
import { useSceneCapabilities } from "./useSceneCapabilities";

export class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

/**
 * Wraps a lazy-loaded 3D visualization with WebGL detection, viewport-aware pausing,
 * error boundary, and a clean 2D fallback for mobile/reduced-motion/non-WebGL.
 */
export default function Canvas3DWrapper({
  children,
  fallback,
  className = "",
  heightClass = "h-64",
}) {
  const { containerRef, inView, tier, canRender3D } = useSceneCapabilities();

  return (
    <div ref={containerRef} className={`relative w-full ${heightClass} ${className}`}>
      {canRender3D ? (
        <WebGLErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            {children({ inView, tier })}
          </Suspense>
        </WebGLErrorBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
