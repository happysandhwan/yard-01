"use client";

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and the
 * 3D scene update on exactly the same frame. Anchor links (#ocean, #road…)
 * glide instead of jumping. Disabled for reduced motion.
 */
import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // Hold the page still while the preloader is up
    const root = document.documentElement;
    if (root.classList.contains("is-loading")) lenis.stop();
    const onReady = () => {
      lenis.start();
      ScrollTrigger.refresh();
    };
    window.addEventListener("yard:ready", onReady);
    return () => {
      window.removeEventListener("yard:ready", onReady);
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);
  return null;
}
