"use client";

/**
 * 03 — Services. Full-bleed crane photograph: the orange container hangs from
 * its spreader on the right, the left is open for the heading and a plain
 * list of services (text rows with hairlines — no cards).
 *
 * The container, spreader and cables are one photograph, so they always move
 * together as one mechanical system: only the camera (the wrapper) moves.
 */
import { ArrowRight } from "lucide-react";
import { useRef } from "react";
import CinematicMedia from "@/components/portline/animation/CinematicMedia";
import TextReveal from "@/components/portline/animation/TextReveal";
import { SERVICES } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { EASE, STAGGER, enterTrigger, gsap, revealLines } from "@/lib/animations";

export default function ServicesSection() {
  const ref = useRef<HTMLElement>(null);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);
    const camera = q("[data-svc-camera]");

    // Reveal: the frame opens from a narrower window as the section arrives
    gsap.fromTo(
      q("[data-svc-frame]"),
      { clipPath: desktop ? "inset(10% 4% 0% 4%)" : "inset(6% 0% 0% 0%)" },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        ease: "none",
        scrollTrigger: { trigger: root, start: "top bottom", end: "top top", scrub: 0.6 },
      },
    );

    // Camera slowly approaches the container while drifting vertically
    gsap.fromTo(
      camera,
      { scale: 1.04, yPercent: -5 },
      {
        scale: desktop ? 1.16 : 1.1,
        yPercent: 5,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.8 },
      },
    );

    // Copy
    gsap
      .timeline({ scrollTrigger: enterTrigger(root, "top 55%") })
      .add(revealLines(q("[data-reveal-line]")), 0)
      .fromTo(
        q("[data-svc-row]"),
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.8, ease: EASE.outSoft, stagger: STAGGER.rows + 0.04 },
        0.35,
      )
      .fromTo(
        q("[data-svc-rule]"),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.9, ease: EASE.inOut, stagger: STAGGER.rows + 0.04 },
        0.4,
      );

    // Hover: the camera leans in a touch toward the container
    if (desktop) {
      const lean = q("[data-svc-lean]");
      const rows = q("[data-svc-row]");
      const on = () => gsap.to(lean, { scale: 1.035, duration: 1.1, ease: EASE.outSoft, overwrite: true });
      const off = () => gsap.to(lean, { scale: 1, duration: 1.1, ease: EASE.outSoft, overwrite: true });
      rows.forEach((r) => {
        r.addEventListener("pointerenter", on);
        r.addEventListener("pointerleave", off);
      });
      return () =>
        rows.forEach((r) => {
          r.removeEventListener("pointerenter", on);
          r.removeEventListener("pointerleave", off);
        });
    }
  });

  return (
    <section
      ref={ref}
      id="services"
      aria-labelledby="services-title"
      className="relative z-10 flex h-[100svh] min-h-[680px] items-center overflow-hidden bg-paper"
    >
      <div data-svc-frame="" className="absolute inset-x-0 bottom-0 top-[50%] overflow-hidden landscape:md:top-0">
        <div data-svc-camera="" className="absolute inset-0 origin-[68%_55%]">
          <div data-svc-lean="" className="absolute inset-0 origin-[68%_55%]">
            <CinematicMedia {...SERVICES.media} sizes="100vw" />
          </div>
        </div>
        {/* Soft daylight falloff on the text side only — keeps black type legible over steel */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 hidden w-full landscape:md:block bg-[linear-gradient(90deg,rgb(236_238_239/0.7)_0%,rgb(236_238_239/0.42)_30%,rgb(236_238_239/0)_50%)] md:w-[78%]"
        />
      </div>

      <div className="relative mx-auto w-full max-w-[var(--max-w)] gutter-x portrait:self-start portrait:pt-[calc(var(--header-h)+3vh)] max-md:self-start max-md:pt-[calc(var(--header-h)+3vh)]">
        <TextReveal id="services-title" className="type-medium text-ink" lines={SERVICES.lines} />

        <ul className="mt-[clamp(32px,3.6vw,56px)] w-full max-w-[380px]">
          {SERVICES.items.map((item) => (
            <li key={item.label} data-svc-row="" className="relative">
              <a
                href={item.href}
                className="group flex h-[clamp(60px,5vw,76px)] items-center justify-between text-[clamp(22px,1.9vw,28px)] font-semibold tracking-[-0.035em] text-ink transition-colors duration-400 hover:text-orange focus-visible:text-orange"
              >
                <span>{item.label}</span>
                <ArrowRight
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-[1.05em] transition-transform duration-500 ease-out-expo group-hover:translate-x-2 group-focus-visible:translate-x-2"
                />
                <span
                  data-svc-rule=""
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-px origin-left bg-ink/85"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] origin-right scale-x-0 bg-orange transition-transform duration-500 ease-out-expo group-hover:origin-left group-hover:scale-x-100 group-focus-visible:origin-left group-focus-visible:scale-x-100"
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
