"use client";

/**
 * One master GSAP timeline for the Container Journey (five chapters).
 *
 * - Pinned + scrubbed: scroll position is the only clock.
 * - A proxy tween spans 0 → 1; its progress is written to progressRef and the
 *   3D scene is asked for a frame. No React state per frame (the speed
 *   readout is a direct text write, only when the number changes).
 * - Typography tweens live on the same timeline at normalised positions, so
 *   text and machinery can never drift apart.
 * - Everything is a function of timeline progress, so reloading mid-section,
 *   resizing, fast or reverse scrolling all land on the correct frame.
 */
import { useEffect, useLayoutEffect, type MutableRefObject, type RefObject } from "react";
import { CHAPTERS, PIN_SCREENS } from "@/lib/journeyConfig";
import { speedKmh } from "@/lib/journeyAnimation";
import { gsap } from "@/lib/animations";
import { getLenis } from "@/lib/lenis";

/*
 * Reload / back-forward mid-journey: the browser restores scroll before the pin
 * spacer exists (the page is ~10 screens shorter then), so it lands early.
 * Remember the position on exit and put it back once the pin is measured.
 */
const SCROLL_KEY = "portline:journey-scroll";
let restoreChecked = false;
function rememberScroll() {
  try {
    sessionStorage.setItem(SCROLL_KEY, String(Math.round(window.scrollY)));
  } catch {}
}
function restoreScrollOnce() {
  if (restoreChecked) return;
  restoreChecked = true;
  try {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const saved = Number(sessionStorage.getItem(SCROLL_KEY));
    sessionStorage.removeItem(SCROLL_KEY);
    if (!nav || (nav.type !== "reload" && nav.type !== "back_forward") || !saved || location.hash) return;
    if (Math.abs(window.scrollY - saved) < 2) return;
    const lenis = getLenis();
    if (lenis) {
      lenis.resize(); // its cached limit predates the pin spacer
      lenis.scrollTo(saved, { immediate: true, force: true });
    }
    else window.scrollTo(0, saved);
  } catch {}
}

const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Options = {
  progressRef: MutableRefObject<number>;
  invalidateRef: MutableRefObject<(() => void) | null>;
  enabled: boolean;
};

const lines = (chapter: number, count: number) => Array.from({ length: count }, (_, k) => `[data-j-h${chapter}-${k}]`).join(", ");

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
      const speedEl = section.querySelector<HTMLElement>("[data-j-speed-value]");
      let shownSpeed = -1;

      // Chapter 1 heading reveals as the section arrives (typography only).
      gsap.fromTo(
        q("[data-j-h0-0]"),
        { yPercent: 112, y: 0 },
        {
          yPercent: 0,
          y: 0,
          ease: "power3.out",
          scrollTrigger: { trigger: section, start: "top 75%", end: "top 15%", scrub: 0.5 },
        },
      );
      // Chapter 01 numeral rises behind the stage as the section arrives
      gsap.fromTo(
        q('[data-j-big="0"] [data-j-big-in]'),
        { yPercent: 105, y: 0 },
        { yPercent: 0, y: 0, ease: "power3.out", scrollTrigger: { trigger: section, start: "top 65%", end: "top 5%", scrub: 0.5 } },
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
        const v = Math.round(speedKmh(proxy.p));
        if (speedEl && v !== shownSpeed) {
          shownSpeed = v;
          speedEl.textContent = String(v).padStart(2, "0");
        }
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

      tl.to(proxy, { p: 1, duration: 1, onUpdate: sync }, 0);

      const lineIn = (sel: string, at: number) =>
        tl.fromTo(q(sel), { yPercent: 112, y: 0, autoAlpha: 1 }, { yPercent: 0, y: 0, autoAlpha: 1, duration: 0.03, stagger: 0.008, ease: "power3.out", immediateRender: false }, at);
      const lineOut = (sel: string, at: number, duration = 0.026) =>
        tl.fromTo(q(sel), { yPercent: 0, y: 0, autoAlpha: 1 }, { yPercent: -112, y: 0, autoAlpha: 0, duration, stagger: 0.005, ease: "power2.in", immediateRender: false }, at);

      // Progress line + chapter numbers (01 / 05 … 05 / 05)
      tl.fromTo(q("[data-j-line]"), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
      gsap.set(q("[data-j-num]:not([data-j-num='0'])"), { yPercent: 110 });
      CHAPTERS.slice(1).forEach((c, i) => {
        lineOut(`[data-j-num="${i}"]`, c.start - 0.012, 0.012);
        tl.fromTo(q(`[data-j-num="${i + 1}"]`), { yPercent: 110 }, { yPercent: 0, duration: 0.014, ease: "power3.out", immediateRender: false }, c.start - 0.002);
      });

      // 01 · the heading moves up and fades as the container lifts (lift ≈ p .147–.18).
      // Animated on the heading block, not the masked line (that one belongs to the arrival reveal).
      tl.fromTo(q('[data-j-heading="0"]'), { y: 0, autoAlpha: 1 }, { y: -64, autoAlpha: 0, duration: 0.04, ease: "power1.in", immediateRender: false }, 0.148);

      // Oversized chapter numerals behind the machinery: masked rise in (inner), fade out (outer)
      tl.fromTo(q('[data-j-big="0"]'), { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: -6, duration: 0.035, ease: "power1.in", immediateRender: false }, CHAPTERS[0].end - 0.045);
      for (const i of [1, 3]) {
        tl.fromTo(q(`[data-j-big="${i}"] [data-j-big-in]`), { yPercent: 105, y: 0 }, { yPercent: 0, y: 0, duration: 0.045, ease: "power3.out", immediateRender: false }, CHAPTERS[i].start + 0.012);
        tl.fromTo(q(`[data-j-big="${i}"]`), { opacity: 1 }, { opacity: 0, duration: 0.03, ease: "power1.in", immediateRender: false }, CHAPTERS[i].end - (i === 3 ? 0.09 : 0.04));
      }

      // 02 · From stack / to truck.
      gsap.set(q(lines(1, 2)), { yPercent: 112 });
      lineIn(lines(1, 2), CHAPTERS[1].start + 0.006);
      lineOut(lines(1, 2), CHAPTERS[2].start - 0.03);

      // 03 · ON THE ROAD behind the truck (drifts left), live speed readout
      tl.fromTo(q("[data-j-road]"), { opacity: 0, yPercent: 10 }, { opacity: 1, yPercent: 0, duration: 0.03, ease: "power2.out", immediateRender: false }, CHAPTERS[2].start);
      tl.fromTo(q("[data-j-road] p"), { xPercent: 0 }, { xPercent: -46, duration: CHAPTERS[2].end - CHAPTERS[2].start, immediateRender: false }, CHAPTERS[2].start);
      tl.fromTo(q("[data-j-road]"), { opacity: 1 }, { opacity: 0, duration: 0.025, ease: "power1.in", immediateRender: false }, CHAPTERS[2].end - 0.035);
      tl.fromTo(q("[data-j-speed]"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.02, ease: "power2.out", immediateRender: false }, CHAPTERS[2].start + 0.004);
      tl.fromTo(q("[data-j-speed]"), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24, duration: 0.018, ease: "power2.in", immediateRender: false }, CHAPTERS[2].end - 0.016);

      // 04 · Delivered with / precision. — fades as the camera closes on the doors
      gsap.set(q(lines(3, 2)), { yPercent: 112 });
      lineIn(lines(3, 2), CHAPTERS[3].start + 0.03); // once the camera has cleared the warehouse roofline
      lineOut(lines(3, 2), 0.798, 0.022);

      // 05 · through the doors: the indicator leaves, the interior's dark settles to the footer tone
      // opacity only: autoAlpha's visibility could stick at "hidden" after a refresh / restored scroll
      tl.fromTo(q("[data-j-indicator]"), { opacity: 1 }, { opacity: 0, duration: 0.02, immediateRender: false }, 0.955);
      tl.fromTo(q("[data-j-band]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.024, ease: "power1.in", immediateRender: false }, 0.972);

      // Exact length: the proxy defines 0…1 (nothing extends past it)
      tl.duration(1);
      requestAnimationFrame(() => {
        sync();
        restoreScrollOnce();
      });
    });

    window.addEventListener("pagehide", rememberScroll);
    return () => {
      window.removeEventListener("pagehide", rememberScroll);
      mm.revert();
    };
  }, [enabled]);
}
