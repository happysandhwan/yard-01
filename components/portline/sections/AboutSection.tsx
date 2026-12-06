"use client";

/**
 * 02 — About. Asymmetric editorial split on the 12-column grid:
 * a quiet left column (orange label + hairline) and the statement on the right.
 */
import { useRef } from "react";
import TextReveal from "@/components/portline/animation/TextReveal";
import { ABOUT } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { EASE, enterTrigger, fadeUp, gsap, revealLines } from "@/lib/animations";

export default function AboutSection() {
  const ref = useRef<HTMLElement>(null);

  useScrollAnimation(ref, (_c, root) => {
    const q = gsap.utils.selector(root);
    gsap
      .timeline({ scrollTrigger: enterTrigger(root, "top 72%") })
      .fromTo(q("[data-fade]"), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.6, ease: EASE.outSoft }, 0)
      .fromTo(q("[data-grow-x]"), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: EASE.inOut }, 0.05)
      .add(revealLines(q("[data-reveal-line]")), 0.15)
      .add(fadeUp(q("[data-fade-up]")), 0.5);

    // Gentle drift of the whole block while it passes — "enters from below"
    gsap.fromTo(
      q("[data-about-inner]"),
      { y: 60 },
      { y: -20, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.8 } },
    );
  });

  return (
    <section
      ref={ref}
      id="about"
      aria-labelledby="about-title"
      className="relative z-10 flex min-h-[72svh] items-center bg-paper py-[clamp(96px,14vh,160px)]"
    >
      <div
        data-about-inner=""
        className="mx-auto grid w-full max-w-[var(--max-w)] grid-cols-4 gap-x-6 gutter-x md:grid-cols-12 md:gap-x-[clamp(16px,1.6vw,28px)]"
      >
        <div className="col-span-4 mb-10 flex items-center gap-6 md:col-span-5 md:mb-0 md:mt-[clamp(14px,1.6vw,30px)] md:self-start md:pr-[clamp(24px,4vw,72px)]">
          <p data-fade="" className="type-label shrink-0 text-orange">
            {ABOUT.label}
          </p>
          <span data-grow-x="" aria-hidden="true" className="h-px flex-1 origin-left bg-[#a8a8a6]" />
        </div>

        <div className="col-span-4 md:col-span-7">
          <TextReveal id="about-title" className="type-section text-ink" lines={ABOUT.lines} />
          <p data-fade-up="" className="type-body mt-[clamp(28px,3.4vw,56px)] max-w-[520px] text-ink">
            {ABOUT.body}
          </p>
        </div>
      </div>
    </section>
  );
}
