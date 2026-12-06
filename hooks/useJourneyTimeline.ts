"use client";

/**
 * One master GSAP timeline for the Container Journey.
 *
 * - Pinned + scrubbed: scroll position is the only clock.
 * - A proxy tween spans 0 → 1; its progress is written to progressRef and the
 *   3D scene is asked for a frame. No React state per frame.
 * - Typography tweens live on the same timeline at normalised positions, so
 *   text and machinery can never drift apart.
 * - Everything is a function of timeline progress, so reloading mid-section,
 *   resizing, fast or reverse scrolling all land on the correct frame.
 */
import { useEffect, useLayoutEffect, type MutableRefObject, type RefObject } from "react";
import { FRAMING, PIN_SCREENS } from "@/lib/journeyConfig";
import { gsap } from "@/lib/animations";

const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Options = {
  progressRef: MutableRefObject<number>;
  invalidateRef: MutableRefObject<(() => void) | null>;
  enabled: boolean;
};

export function useJourneyTimeline(sectionRef: RefObject<HTMLElement | null>, { progressRef, invalidateRef, enabled }: Options) {
  useIso(() => {
    const section = sectionRef.current;
    if (!section || !enabled) return;

    const mm = gsap.matchMedia(section);
    mm.add({ desktop: "(min-width: 768px)", motion: "(prefers-reduced-motion: no-preference)" }, (ctx) => {
      const { desktop, motion } = ctx.conditions as { desktop: boolean; motion: boolean };
      if (!motion) return;
      const q = gsap.utils.selector(section);
      const screens = desktop ? PIN_SCREENS.desktop : PIN_SCREENS.mobile;
      const portrait = () => window.innerWidth / window.innerHeight < 0.9;

      // Chapter 1 heading reveals as the section arrives (typography only).
      gsap.fromTo(
        q("[data-j-h0]"),
        { yPercent: 112, y: 0 },
        {
          yPercent: 0,
          y: 0,
          ease: "power3.out",
          scrollTrigger: { trigger: section, start: "top 75%", end: "top 15%", scrub: 0.5 },
        },
      );
      gsap.fromTo(
        q("[data-j-indicator]"),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, scrollTrigger: { trigger: section, start: "top 70%", end: "top 30%", scrub: 0.5 } },
      );

      const proxy = { p: 0 };
      // ScrollTrigger positions the timeline with events suppressed (load, refresh,
      // restored scroll), so the proxy's onUpdate alone can miss the real start frame.
      const sync = () => {
        progressRef.current = proxy.p;
        invalidateRef.current?.();
      };
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${window.innerHeight * screens}`,
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefresh: sync,
        },
      });

      tl.to(
        proxy,
        {
          p: 1,
          duration: 1,
          onUpdate: sync,
        },
        0,
      );

      const swap = (out: string, inn: string, at: number) => {
        tl.fromTo(q(out), { yPercent: 0, y: 0, autoAlpha: 1 }, { yPercent: -112, y: 0, autoAlpha: 0, duration: 0.035, ease: "power2.in", immediateRender: false }, at);
        tl.fromTo(q(inn), { yPercent: 112, y: 0 }, { yPercent: 0, y: 0, duration: 0.045, ease: "power3.out", immediateRender: false }, at + 0.03);
      };

      // Progress line + chapter numbers
      tl.fromTo(q("[data-j-line]"), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
      gsap.set(q('[data-j-num="1"], [data-j-num="2"]'), { yPercent: 110 });
      swap('[data-j-num="0"]', '[data-j-num="1"]', 0.355);
      swap('[data-j-num="1"]', '[data-j-num="2"]', 0.835);

      // Headings: 01 → 02, then 02 gives way to ON THE ROAD
      swap("[data-j-h0]", "[data-j-h1]", 0.35);
      tl.fromTo(q("[data-j-h1]"), { yPercent: 0, autoAlpha: 1 }, { yPercent: -112, autoAlpha: 0, duration: 0.035, ease: "power2.in", immediateRender: false }, 0.81);

      // ON THE ROAD: rises in behind the truck, then drifts left (parallax)
      tl.fromTo(q("[data-j-road]"), { opacity: 0, yPercent: 14 }, { opacity: 1, yPercent: 0, duration: 0.05, ease: "power2.out", immediateRender: false }, 0.835);
      tl.fromTo(q("[data-j-road] p"), { xPercent: 0 }, { xPercent: -22, duration: 0.165, immediateRender: false }, 0.835);

      // Hand-off: dark ground rises to the baseline under the truck, then floods the frame
      const groundPct = () => (portrait() ? FRAMING.portrait.groundY : FRAMING.desktop.groundY) * 100;
      gsap.set(q("[data-j-band]"), { yPercent: 100, y: 0 });
      tl.fromTo(q("[data-j-band]"), { yPercent: 100, y: 0 }, { yPercent: groundPct, y: 0, duration: 0.02, ease: "power2.out", immediateRender: false }, 0.95);
      tl.fromTo(q("[data-j-band]"), { yPercent: groundPct }, { yPercent: 0, duration: 0.028, ease: "power2.inOut", immediateRender: false }, 0.97);
      // The 3D layer leaves with the flood: only the dark ground and the hand-off remain
      tl.fromTo(q("[data-j-canvas]"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.02, ease: "power1.in", immediateRender: false }, 0.968);
      tl.fromTo(q("[data-j-final]"), { yPercent: 112, y: 0 }, { yPercent: 0, y: 0, duration: 0.022, ease: "power3.out", immediateRender: false }, 0.976);
      tl.fromTo(q("[data-j-cta]"), { scale: 0, rotate: -45 }, { scale: 1, rotate: 0, duration: 0.02, ease: "back.out(1.6)", immediateRender: false }, 0.98);

      // Exact length: the proxy defines 0…1 (nothing extends past it)
      tl.duration(1);
      requestAnimationFrame(sync);
    });

    return () => mm.revert();
  }, [enabled]);
}
