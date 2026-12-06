"use client";

/**
 * 05 — Road transport. Editorial split: full-bleed truck photograph (57%)
 * and a calm off-white panel (43%) with the statement and one link.
 * Image opens with a horizontal clip-path wipe and drifts with restrained
 * horizontal parallax; heading lines rise, then the CTA.
 */
import { useRef } from "react";
import CinematicMedia from "@/components/portline/animation/CinematicMedia";
import TextReveal from "@/components/portline/animation/TextReveal";
import AnimatedLink from "@/components/portline/ui/AnimatedLink";
import { TRANSPORT } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { EASE, enterTrigger, fadeUp, gsap, revealLines } from "@/lib/animations";

export default function TransportSection() {
  const ref = useRef<HTMLElement>(null);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);

    gsap
      .timeline({ scrollTrigger: enterTrigger(root, "top 70%") })
      .fromTo(
        q("[data-clip-reveal]"),
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 1.3, ease: EASE.inOut },
        0,
      )
      .fromTo(q("[data-truck-zoom]"), { scale: 1.14 }, { scale: 1, duration: 1.6, ease: EASE.outSoft }, 0)
      .add(revealLines(q("[data-reveal-line]")), 0.45)
      .add(fadeUp(q("[data-fade-up]")), 0.85);

    gsap.fromTo(
      q("[data-truck-pan]"),
      { xPercent: desktop ? -4 : -2 },
      {
        xPercent: desktop ? 4 : 2,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.8 },
      },
    );
  });

  return (
    <section
      ref={ref}
      id="transport"
      aria-labelledby="transport-title"
      className="relative z-10 grid bg-paper md:min-h-[88svh] md:grid-cols-[57fr_43fr]"
    >
      <div
        data-clip-reveal=""
        className="relative h-[62svh] min-h-[360px] overflow-hidden bg-[#9fb9cc] md:h-auto md:min-h-[640px]"
      >
        <div data-truck-pan="" className="absolute inset-y-0 -left-[6%] -right-[6%]">
          <div data-truck-zoom="" className="absolute inset-0">
            <CinematicMedia {...TRANSPORT.media} sizes="(min-width: 768px) 66vw, 112vw" />
          </div>
        </div>
      </div>

      <div className="flex items-center px-[var(--gutter)] py-[clamp(72px,12vh,140px)] md:pl-[clamp(32px,3.4vw,64px)]">
        <div>
          <TextReveal id="transport-title" className="type-medium text-ink" lines={TRANSPORT.lines} />
          <div data-fade-up="" className="mt-[clamp(36px,4vw,64px)]">
            <AnimatedLink href={TRANSPORT.cta.href} className="min-w-[min(100%,290px)]">
              {TRANSPORT.cta.label}
            </AnimatedLink>
          </div>
        </div>
      </div>
    </section>
  );
}
