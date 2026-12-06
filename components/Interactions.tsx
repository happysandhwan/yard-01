"use client";

/**
 * Small finishing touches, attached by data attributes:
 *   [data-reveal]   headings rise line by line when their chapter enters
 *   [data-magnetic] buttons lean gently toward the pointer
 * Both switch off for reduced motion and in static mode; magnetic also
 * switches off on touch screens.
 */
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function Interactions() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || document.documentElement.dataset.mode === "static") return;

    const ctx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        const lines = el.querySelectorAll(".line > span");
        const extra = el.parentElement?.querySelectorAll(".chapter__text, .chapter__cta") ?? [];
        const tl = gsap.timeline({
          paused: true,
          defaults: { ease: "power4.out" },
        });
        tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.09 });
        if (extra.length) tl.fromTo(extra, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0.25);
        ScrollTrigger.create({
          trigger: el.closest("section") ?? el,
          start: "top 75%",
          end: "bottom 15%",
          onEnter: () => tl.play(),
          onEnterBack: () => tl.play(),
          onLeaveBack: () => tl.reverse(),
        });
      });
    });

    const cleanups: (() => void)[] = [];
    if (matchMedia("(pointer: fine)").matches) {
      document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
        const x = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
        const y = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          x((e.clientX - (r.left + r.width / 2)) * 0.25);
          y((e.clientY - (r.top + r.height / 2)) * 0.35);
        };
        const leave = () => (x(0), y(0));
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        cleanups.push(() => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        });
      });
    }
    return () => {
      ctx.revert();
      cleanups.forEach((c) => c());
    };
  }, []);
  return null;
}
