"use client";

/**
 * 01 — Hero. Full-bleed drone film (pulls back from a berthed container ship,
 * plays once and holds), headline top-left over a soft atmospheric haze.
 * Load:   film fades in + settles from 1.06 → 1, lines rise, orange stop pops,
 *         scroll cue fades in (≈1.4s total; the header animates itself).
 * Scroll: the hero pins. The headline lifts and fades while the white Portline
 *         container is lowered into frame on a crane spreader (3D, in front of
 *         the film), turns as it settles, then is hoisted out; the film pushes
 *         in underneath. Then the page carries on to About.
 *         Reduced motion / no WebGL: no pin, no container (the film still plays).
 */
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import CinematicMedia from "@/components/portline/animation/CinematicMedia";
import TextReveal from "@/components/portline/animation/TextReveal";
import ScrollIndicator from "@/components/portline/ui/ScrollIndicator";
import { HERO } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { EASE, SCRUB, gsap, revealLines } from "@/lib/animations";

const HeroContainerScene = dynamic(() => import("@/components/portline/hero/HeroContainerScene"), { ssr: false });

/** Pinned length of the hero, in screen heights. */
const HERO_PIN = { desktop: 1.4, mobile: 1.2 };

/* 3D only when motion is welcome and WebGL exists (false on the server) */
const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeMotion(cb: () => void) {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
let webgl: boolean | null = null;
function readCanUse3D() {
  if (matchMedia(REDUCED).matches) return false;
  if (webgl === null) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const readLowPower = () => {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
};
const noopSubscribe = () => () => {};

export default function HeroSection() {
  const ref = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const invalidateRef = useRef<(() => void) | null>(null);
  const can3D = useSyncExternalStore(subscribeMotion, readCanUse3D, () => false);
  const lowPower = useSyncExternalStore(noopSubscribe, readLowPower, () => false);
  // The container starts above the frame, so the 3D layer can load after the film has started
  const [mount3D, setMount3D] = useState(false);
  useEffect(() => {
    if (!can3D || mount3D) return;
    const go = () => setMount3D(true);
    const t = window.setTimeout(go, window.scrollY > 0 ? 0 : 900);
    window.addEventListener("scroll", go, { once: true, passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", go);
    };
  }, [can3D, mount3D]);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);
    const media = q("[data-hero-media]");
    const img = root.querySelector<HTMLImageElement>("[data-media-img]");
    const video = root.querySelector<HTMLVideoElement>("[data-media-video]");

    // Entrance — paused until the hero media has a frame to show (or 1.2s, whichever first)
    const intro = gsap.timeline({ paused: true, defaults: { ease: EASE.out } });
    intro
      .to(media, { opacity: 1, duration: 1.1, ease: "power2.out" }, 0)
      .fromTo(media, { scale: 1.06 }, { scale: 1, duration: 1.5, ease: EASE.outSoft }, 0)
      .add(revealLines(q("[data-reveal-line]"), { duration: 1 }), 0.25)
      .fromTo(q("[data-hero-stop]"), { scale: 0 }, { scale: 1, duration: 0.55, ease: "back.out(2.6)" }, 0.95)
      .fromTo(q("[data-fade]"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7 }, 1.0);

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      intro.play();
    };
    if (video) {
      if (video.readyState >= 2) start();
      else video.addEventListener("loadeddata", start, { once: true });
    } else if (!img || (img.complete && img.naturalWidth)) start();
    else img.addEventListener("load", start, { once: true });
    const fallback = window.setTimeout(start, 1200);

    // Scroll. Separate wrappers from the intro targets so the two never fight
    // over the same transform. With 3D the hero pins and one timeline drives
    // the film, the copy and the container (progress → progressRef).
    if (can3D) {
      const proxy = { p: 0 };
      const sync = () => {
        progressRef.current = proxy.p;
        invalidateRef.current?.();
      };
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: () => `+=${window.innerHeight * (desktop ? HERO_PIN.desktop : HERO_PIN.mobile)}`,
            pin: true,
            scrub: SCRUB * 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            refreshPriority: 1, // above the journey pin: measure this spacer first
            onRefresh: sync,
          },
        })
        .to(proxy, { p: 1, duration: 1, onUpdate: sync }, 0)
        .fromTo(q("[data-hero-parallax]"), { scale: 1, yPercent: 0 }, { scale: desktop ? 1.12 : 1.08, yPercent: 4, duration: 1 }, 0)
        .fromTo(q("[data-hero-copy]"), { yPercent: 0 }, { yPercent: desktop ? -45 : -25, duration: 0.24 }, 0)
        .fromTo(q("[data-hero-copy]"), { opacity: 1 }, { opacity: 0, duration: 0.13 }, 0.01)
        .fromTo(q("[data-hero-cue]"), { opacity: 1 }, { opacity: 0, duration: 0.06 }, 0);
    } else {
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: SCRUB * 0.6 },
        })
        .fromTo(q("[data-hero-parallax]"), { scale: 1, yPercent: 0 }, { scale: desktop ? 1.12 : 1.08, yPercent: 12 }, 0)
        .fromTo(q("[data-hero-copy]"), { yPercent: 0 }, { yPercent: desktop ? -45 : -25 }, 0)
        .fromTo(q("[data-hero-copy]"), { opacity: 1 }, { opacity: 0, duration: 0.55 }, 0.05)
        .fromTo(q("[data-hero-cue]"), { opacity: 1 }, { opacity: 0, duration: 0.15 }, 0);
    }

    return () => {
      window.clearTimeout(fallback);
      img?.removeEventListener("load", start);
      video?.removeEventListener("loadeddata", start);
    };
  }, [can3D]);

  const [first, last] = HERO.lines;

  return (
    <section
      ref={ref}
      id="top"
      aria-labelledby="hero-title"
      className="relative h-[100svh] min-h-[560px] overflow-hidden bg-[#dfe5ea]"
    >
      <div data-hero-parallax="" className="absolute inset-0 origin-[60%_60%]">
        <div data-hero-media="" className="absolute inset-0">
          <CinematicMedia {...HERO.media} />
        </div>
        {/* Atmospheric haze top-left: keeps the black headline + header legible over sky, ship and water */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(115%_78%_at_0%_0%,rgb(242_245_247/0.78)_0%,rgb(242_245_247/0.5)_38%,rgb(242_245_247/0)_72%)] md:bg-[radial-gradient(75%_85%_at_0%_0%,rgb(242_245_247/0.8)_0%,rgb(242_245_247/0.5)_40%,rgb(242_245_247/0)_75%)]"
        />
        {/* Grounds the bottom edge so the white scroll cue reads over bright water */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[30%] bg-[linear-gradient(0deg,rgb(12_22_32/0.42)_0%,rgb(12_22_32/0)_100%)]"
        />
      </div>

      {/* 3D container layer: in front of the film, behind the headline */}
      {mount3D ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5]">
          <HeroContainerScene progressRef={progressRef} invalidateRef={invalidateRef} lowPower={lowPower} />
        </div>
      ) : null}

      <div data-hero-copy="" className="relative z-10 mx-auto max-w-[var(--max-w)] gutter-x pt-[calc(var(--header-h)+7vh)] md:pt-[max(calc(var(--header-h)+24px),15.5vh)]">
        <TextReveal
          as="h1"
          id="hero-title"
          className="type-hero text-ink"
          lines={[
            first,
            <>
              {last}
              <span data-hero-stop="" className="inline-block origin-[50%_85%] text-orange">
                .
              </span>
            </>,
          ]}
        />
      </div>

      <div data-hero-cue="" className="absolute bottom-[max(5vh,28px)] left-0 z-10 w-full">
        <div className="mx-auto max-w-[var(--max-w)] gutter-x">
          <ScrollIndicator label={HERO.scrollLabel} href="#about" />
        </div>
      </div>
    </section>
  );
}
