"use client";

/**
 * 01 — About. An editorial contents page.
 *  Row 1: "Beyond / borders." set large; the second line steps in, echoing
 *         the hero (the same slash-like rhythm throughout the page).
 *  Row 2: left, a contents index of the page (real links); right, the
 *         statement set as a lead — words darken in reading order as you
 *         scroll (scrubbed, so reverse scrolling un-reads it).
 */
import { useRef } from "react";
import TextReveal from "@/components/portline/animation/TextReveal";
import SectionLabel from "@/components/portline/ui/SectionLabel";
import { ABOUT, NAV } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { EASE, enterTrigger, gsap, revealLines } from "@/lib/animations";

export default function AboutSection() {
  const ref = useRef<HTMLElement>(null);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);
    gsap
      .timeline({ scrollTrigger: enterTrigger(root, "top 70%") })
      .fromTo(q("[data-fade]"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.7, ease: EASE.outSoft, stagger: 0.05 }, 0)
      .add(revealLines(q("[data-reveal-line]"), { stagger: 0.12 }), 0.1)
      .fromTo(q("[data-grow-x]"), { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: EASE.inOut, stagger: 0.06 }, 0.3);

    // Reading: each word goes from 18% to full ink as the statement crosses the screen
    gsap.fromTo(
      q("[data-word]"),
      { opacity: 0.16 },
      {
        opacity: 1,
        ease: "none",
        stagger: 0.1,
        scrollTrigger: { trigger: q("[data-statement]")[0], start: desktop ? "top 82%" : "top 88%", end: desktop ? "bottom 52%" : "bottom 62%", scrub: 0.4 },
      },
    );
  });

  const words = ABOUT.body.split(" ");

  return (
    <section
      ref={ref}
      id="about"
      data-header-tone="light"
      aria-labelledby="about-title"
      className="relative z-10 bg-paper pb-[clamp(110px,18vh,220px)] pt-[clamp(120px,20vh,240px)]"
    >
      <div className="mx-auto max-w-[var(--max-w)] gutter-x">
        <SectionLabel index="01">{ABOUT.label}</SectionLabel>

        <TextReveal
          id="about-title"
          className="type-h1 mt-[clamp(28px,4vh,48px)] text-ink"
          lines={[ABOUT.lines[0], <span key="b" className="inline-block md:pl-[1.6em]">{ABOUT.lines[1]}</span>]}
        />

        <div className="grid-site mt-[clamp(64px,12vh,150px)] gap-y-14">
          {/* Contents index: the page's chapters, as real links */}
          <nav aria-label="On this page" className="col-span-4 md:col-span-4 lg:col-span-3">
            <p className="type-mono text-muted" data-fade="">
              Contents
            </p>
            <ol className="mt-5">
              {NAV.map((item, i) => (
                <li key={item.href} className="relative">
                  <span data-grow-x="" aria-hidden="true" className="absolute inset-x-0 top-0 block h-px origin-left bg-line" />
                  <a
                    href={item.href}
                    className="group flex items-baseline justify-between py-3.5 text-[17px] font-medium tracking-[-0.02em] text-ink transition-colors duration-300 hover:text-orange focus-visible:text-orange"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-[11px] tracking-[0.04em] text-muted">0{i + 1}</span>
                      <span className="transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5">{item.label}</span>
                    </span>
                    <span aria-hidden="true" className="font-mono text-[11px] text-muted transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
                      →
                    </span>
                  </a>
                </li>
              ))}
              <li aria-hidden="true">
                <span data-grow-x="" className="block h-px origin-left bg-line" />
              </li>
            </ol>
          </nav>

          <p data-statement="" className="type-lead col-span-4 text-ink max-md:order-first md:col-span-7 md:col-start-6 lg:col-span-7 lg:col-start-6">
            {words.map((w, i) => (
              <span key={i} data-word="" className="inline">
                {w}
                {i < words.length - 1 ? " " : ""}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
