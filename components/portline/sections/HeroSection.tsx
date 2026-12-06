"use client";

/**
 * 01 — Hero. Full-bleed drone film (port → open sea, plays once and holds on
 * the ship), headline top-left over a soft atmospheric haze.
 * Load:   film fades in + settles from 1.06 → 1, lines rise, orange stop pops,
 *         scroll cue fades in (≈1.4s total; the header animates itself).
 * Scroll: camera pushes in (1 → 1.12) and drifts slower than the page while
 *         the headline lifts and fades — movement starts on the first wheel tick.
 */
import { useRef } from "react";
import CinematicMedia from "@/components/portline/animation/CinematicMedia";
import TextReveal from "@/components/portline/animation/TextReveal";
import ScrollIndicator from "@/components/portline/ui/ScrollIndicator";
import { HERO } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { EASE, SCRUB, gsap, revealLines } from "@/lib/animations";

export default function HeroSection() {
  const ref = useRef<HTMLElement>(null);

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

    // Scroll — forward camera move. Separate wrappers from the intro targets
    // so the two never fight over the same transform.
    gsap
      .timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: SCRUB * 0.6 },
      })
      .fromTo(q("[data-hero-parallax]"), { scale: 1, yPercent: 0 }, { scale: desktop ? 1.12 : 1.08, yPercent: 12 }, 0)
      .fromTo(q("[data-hero-copy]"), { yPercent: 0 }, { yPercent: desktop ? -45 : -25 }, 0)
      .fromTo(q("[data-hero-copy]"), { opacity: 1 }, { opacity: 0, duration: 0.55 }, 0.05)
      .fromTo(q("[data-hero-cue]"), { opacity: 1 }, { opacity: 0, duration: 0.15 }, 0);

    return () => {
      window.clearTimeout(fallback);
      img?.removeEventListener("load", start);
      video?.removeEventListener("loadeddata", start);
    };
  });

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
