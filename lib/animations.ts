/**
 * Shared motion language for Portline.
 * One place for easing, durations and the reusable reveal tweens so every
 * section moves with the same rhythm.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

export const EASE = {
  out: "power4.out",
  outSoft: "power3.out",
  inOut: "power3.inOut",
  none: "none",
} as const;

export const DUR = {
  line: 0.95,
  fade: 0.8,
  hover: 0.4,
} as const;

export const STAGGER = {
  lines: 0.1,
  rows: 0.08,
} as const;

/** Scrub smoothing for scroll-linked motion (seconds of catch-up). */
export const SCRUB = 0.6;

type Target = gsap.TweenTarget;

/** Masked line reveal: inner spans rise out of their overflow-clipped line. */
export function revealLines(targets: Target, vars: gsap.TweenVars = {}) {
  return gsap.fromTo(
    targets,
    { yPercent: 112, y: 0 },
    { yPercent: 0, y: 0, duration: DUR.line, ease: EASE.out, stagger: STAGGER.lines, ...vars },
  );
}

/** Copy / CTA: opacity + 24px rise. */
export function fadeUp(targets: Target, vars: gsap.TweenVars = {}) {
  return gsap.fromTo(
    targets,
    { autoAlpha: 0, y: 24 },
    { autoAlpha: 1, y: 0, duration: DUR.fade, ease: EASE.outSoft, ...vars },
  );
}

/** Default "play once when the block enters" trigger. */
export function enterTrigger(trigger: Element, start = "top 78%"): ScrollTrigger.Vars {
  return { trigger, start, once: true };
}
