"use client";

/**
 * Lenis smooth scrolling driven by GSAP's ticker, so Lenis, ScrollTrigger and
 * every scrubbed tween update on the same frame (one scroll controller only).
 * Disabled for reduced motion. Refreshes ScrollTrigger once fonts and images
 * have settled so trigger positions are measured against the final layout.
 */
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/animations";
import { setLenis } from "@/lib/lenis";

export default function SmoothScroll() {
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh, { once: true });

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => window.removeEventListener("load", refresh);
    }

    const lenis = new Lenis({
      autoRaf: false,
      anchors: { offset: 0 },
      lerp: 0.11, // responsive: settles quickly, no heavy inertia
      wheelMultiplier: 1,
      touchMultiplier: 1.1,
    });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
