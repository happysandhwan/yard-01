"use client";

/**
 * 00 — Hero. An editorial cover over the drone film.
 *
 *  - Full-bleed film, no blanket overlay: two local shades only (under the
 *    navigation, and under the headline where the frame is open water).
 *  - Oversized "Moving / the world." bottom-left; the second line steps in
 *    like the brand slashes. Kicker + one line of copy top-right on the grid.
 *  - A cargo-tracker strip along the bottom: the hairline fills in orange as
 *    the film plays; container PLTU 401258 7 is the one the 3D journey follows.
 *
 * Load:   the CSS slash loader lifts, the film settles from 1.08 → 1, lines
 *         rise through masks, the orange stop drops in, meta + strip follow.
 * Scroll: the camera pushes in while the headline lifts and fades.
 */
import { useEffect, useRef } from "react";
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
    // the still (or the film's poster, which is its first frame)
    const img = root.querySelector<HTMLImageElement>("[data-media-img]");

    // Entrance: starts as the loader curtain lifts (≈0.55s), once the still has loaded
    const intro = gsap.timeline({ paused: true, defaults: { ease: EASE.out } });
    intro
      .to(media, { opacity: 1, duration: 0.9, ease: "power2.out" }, 0)
      .fromTo(media, { scale: 1.08 }, { scale: 1, duration: 1.9, ease: EASE.outSoft }, 0)
      .add(revealLines(q("[data-reveal-line]"), { duration: 1.15, stagger: 0.12 }), 0.35)
      .fromTo(q("[data-hero-stop]"), { yPercent: -160, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: "back.out(2)" }, 1.0)
      .fromTo(q("[data-fade]"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06 }, 0.95)
      .fromTo(q("[data-grow-x]"), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: EASE.inOut }, 0.8);

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      intro.delay(0.5).play();
    };
    if (!img || (img.complete && img.naturalWidth)) start();
    else img.addEventListener("load", start, { once: true });
    const fallback = window.setTimeout(start, 1200);

    // Scroll: forward camera move (separate wrappers from the intro targets)
    gsap
      .timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: SCRUB * 0.6 },
      })
      .fromTo(q("[data-hero-parallax]"), { scale: 1, yPercent: 0 }, { scale: desktop ? 1.12 : 1.08, yPercent: 14 }, 0)
      .fromTo(q("[data-hero-copy]"), { yPercent: 0 }, { yPercent: desktop ? -26 : -14 }, 0)
      .fromTo(q("[data-hero-copy]"), { opacity: 1 }, { opacity: 0, duration: 0.5 }, 0.1)
      .fromTo(q("[data-hero-meta]"), { opacity: 1, y: 0 }, { opacity: 0, y: -40, duration: 0.35 }, 0)
      .fromTo(q("[data-hero-strip]"), { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0);

    return () => {
      window.clearTimeout(fallback);
      img?.removeEventListener("load", start);
    };
  });

  // Cargo tracker: the strip's hairline follows the film's real playback position
  useEffect(() => {
    const root = ref.current;
    const video = root?.querySelector<HTMLVideoElement>("[data-media-video]");
    const fill = root?.querySelector<HTMLElement>("[data-hero-progress]");
    if (!video || !fill) return;
    let raf = 0;
    const draw = () => {
      if (video.duration) fill.style.transform = `scaleX(${video.currentTime / video.duration})`;
      if (!video.paused && !video.ended) raf = requestAnimationFrame(draw);
    };
    const play = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    video.addEventListener("playing", play);
    video.addEventListener("ended", draw);
    return () => {
      cancelAnimationFrame(raf);
      video.removeEventListener("playing", play);
      video.removeEventListener("ended", draw);
    };
  }, []);

  const [first, last] = HERO.lines;

  return (
    <section
      ref={ref}
      id="top"
      data-header-tone="media"
      aria-labelledby="hero-title"
      className="relative h-[100svh] min-h-[600px] overflow-hidden bg-night text-white"
    >
      <div data-hero-parallax="" className="absolute inset-0 origin-[55%_70%]">
        <div data-hero-media="" className="absolute inset-0">
          <CinematicMedia {...HERO.media} />
        </div>
        {/* Two local shades, not a blanket: under the navigation and under the headline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[34%] bg-[linear-gradient(180deg,rgb(9_12_14/0.52)_0%,rgb(9_12_14/0.18)_55%,rgb(9_12_14/0)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[62%] bg-[linear-gradient(0deg,rgb(7_14_16/0.72)_0%,rgb(7_14_16/0.42)_38%,rgb(7_14_16/0)_100%)]"
        />
      </div>

      {/* Phones + tablets: kicker under the navigation */}
      <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--header-h)+12px)] z-10 lg:hidden">
        <p data-hero-meta="" className="gutter-x">
          <span data-fade="" className="type-mono flex items-center gap-2 text-white/80">
            <span className="slashes text-orange" aria-hidden="true" />
            {HERO.kicker}
          </span>
        </p>
      </div>

      {/* Cover line, with the supporting copy set in the open space beside "Moving" */}
      <div className="absolute inset-x-0 bottom-[clamp(92px,14vh,150px)] z-10">
        <div data-hero-copy="" className="relative mx-auto max-w-[var(--max-w)] gutter-x">
          <div
            data-hero-meta=""
            className="absolute right-[var(--gutter)] top-[calc(var(--fs-display)*0.1)] hidden w-[min(24vw,380px)] lg:block"
          >
            <p data-fade="" className="type-mono flex items-center gap-2 text-white/75">
              <span className="slashes text-orange" aria-hidden="true" />
              {HERO.kicker}
            </p>
            <p data-fade="" className="mt-4 text-[clamp(16px,1.25vw,22px)] leading-[1.35] font-normal tracking-[-0.015em] text-white/92">
              {HERO.intro}
            </p>
          </div>
          <TextReveal
            as="h1"
            id="hero-title"
            className="type-display text-white"
            lines={[
              first,
              <span key="l2" className="inline-block md:pl-[1.15em]">
                the
                <br className="md:hidden" />
                <span className="max-md:hidden"> </span>
                {last.replace(/^the /, "")}
                <span data-hero-stop="" className="inline-block text-orange">
                  .
                </span>
              </span>,
            ]}
          />
        </div>
      </div>

      {/* Cargo tracker strip */}
      <div data-hero-strip="" className="absolute inset-x-0 bottom-0 z-10 pb-[clamp(20px,3.2vh,36px)]">
        <div className="mx-auto max-w-[var(--max-w)] gutter-x">
          <div className="relative h-px">
            <span data-grow-x="" aria-hidden="true" className="absolute inset-0 block origin-left bg-white/28" />
            <span data-hero-progress="" aria-hidden="true" className="absolute inset-0 block origin-left scale-x-0 bg-orange" />
          </div>
          <div className="grid-site mt-3.5 items-center text-white/80">
            <p data-fade="" className="type-mono col-span-2 md:col-span-3">
              {HERO.container}
            </p>
            <p data-fade="" className="type-mono col-span-4 col-start-7 hidden items-center gap-3 md:flex">
              {HERO.route.map((r, i) => (
                <span key={r} className="flex items-center gap-3">
                  {i > 0 ? <span aria-hidden="true" className="block h-px w-6 bg-white/40" /> : null}
                  {r}
                </span>
              ))}
            </p>
            <div className="col-span-2 justify-self-end md:col-span-2 md:col-start-11">
              <ScrollIndicator label={HERO.scrollLabel} href="#about" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
