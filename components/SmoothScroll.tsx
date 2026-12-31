"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Lenis reads scroll-margin-top, so sections stop below the header
    const lenis = new Lenis({ lerp: 0.1, anchors: { duration: 1.4 }, autoRaf: true });
    return () => lenis.destroy();
  }, []);

  return null;
}
