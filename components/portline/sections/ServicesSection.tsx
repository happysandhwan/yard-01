"use client";

/**
 * 02 — Services. Editorial split.
 *  Left (paper): label, "Seamless / logistics.", a numbered index of the three
 *  services set large (rows with hairlines, not cards) and one CTA.
 *  Right: the crane photograph cut on the Portline slash angle. The cut opens
 *  as the section scrolls in (scrubbed), the camera keeps drifting toward the
 *  hanging container; hovering a service leans the camera in.
 */
import { useRef } from "react";
import CinematicMedia from "@/components/portline/animation/CinematicMedia";
import TextReveal from "@/components/portline/animation/TextReveal";
import Button from "@/components/portline/ui/Button";
import SectionLabel from "@/components/portline/ui/SectionLabel";
import { SERVICES } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { EASE, enterTrigger, gsap, revealLines } from "@/lib/animations";

/* The logo's slash leans ~19.7° from vertical: tan(19.7°) ≈ 0.358 of the frame height. */
const SLANT = 0.358;

export default function ServicesSection() {
  const ref = useRef<HTMLElement>(null);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);
    const frame = q("[data-svc-frame]")[0] as HTMLElement | undefined;
    if (!frame) return;

    // Slanted cut that opens from the right edge as the section arrives
    const cut = (open: number) => {
      const w = frame.offsetWidth || 1;
      const h = frame.offsetHeight || 1;
      const s = desktop ? ((SLANT * h) / w) * 100 : 0; // slant as % of width
      const left = 100 - open * 100; // 100 → 0
      return desktop
        ? `polygon(${left + s}% 0%, 100% 0%, 100% 100%, ${left}% 100%)`
        : `polygon(0% ${(1 - open) * 100 + 8}%, 100% ${(1 - open) * 100}%, 100% 100%, 0% 100%)`;
    };
    const state = { open: 0.12 };
    gsap.fromTo(
      state,
      { open: desktop ? 0.12 : 0.2 },
      {
        open: 1,
        ease: "none",
        onUpdate: () => (frame.style.clipPath = cut(state.open)),
        scrollTrigger: { trigger: root, start: desktop ? "top 85%" : "top 40%", end: desktop ? "top 5%" : "bottom 85%", scrub: 0.5, invalidateOnRefresh: true },
      },
    );

    // Camera drifts toward the container while the section passes
    gsap.fromTo(
      q("[data-svc-camera]"),
      { scale: 1.12, yPercent: -4 },
      { scale: 1.02, yPercent: 4, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.8 } },
    );

    gsap
      .timeline({ scrollTrigger: enterTrigger(root, "top 60%") })
      .fromTo(q("[data-fade]"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.7, ease: EASE.outSoft, stagger: 0.05 }, 0)
      .add(revealLines(q("[data-reveal-line]"), { stagger: 0.12 }), 0.05)
      .fromTo(q("[data-svc-row]"), { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.9, ease: EASE.outSoft, stagger: 0.09 }, 0.3)
      .fromTo(q("[data-svc-rule]"), { scaleX: 0 }, { scaleX: 1, duration: 1, ease: EASE.inOut, stagger: 0.09 }, 0.3);

    if (desktop) {
      const lean = q("[data-svc-lean]");
      const rows = q("[data-svc-row]");
      const on = () => gsap.to(lean, { scale: 1.04, duration: 1.1, ease: EASE.outSoft, overwrite: true });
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
      data-header-tone="light"
      aria-labelledby="services-title"
      className="relative z-10 flex flex-col overflow-hidden bg-paper md:block md:min-h-[100svh]"
    >
      {/* Photograph: right half on desktop, a slanted band under the copy on phones */}
      <div
        data-svc-frame=""
        className="relative h-[62svh] w-full overflow-hidden max-md:order-last md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[56%]"
      >
        <div data-svc-camera="" className="absolute inset-0 origin-[62%_55%]">
          <div data-svc-lean="" className="absolute inset-0 origin-[62%_55%]">
            <CinematicMedia {...SERVICES.media} objectPosition="66% 50%" mobileObjectPosition="60% 58%" sizes="(min-width: 768px) 56vw, 100vw" />
          </div>
        </div>
        <p className="type-mono absolute bottom-5 right-[var(--gutter)] text-white/85 [text-shadow:0_1px_8px_rgb(0_0_0/0.35)]">Ship-to-shore crane · top-lift spreader</p>
      </div>

      <div className="relative mx-auto flex max-w-[var(--max-w)] flex-col gutter-x pb-[clamp(56px,9vh,110px)] pt-[clamp(110px,16vh,180px)] md:min-h-[100svh] md:justify-between">
        <div className="md:w-[40%]">
          <SectionLabel index="02">{SERVICES.label}</SectionLabel>
          <TextReveal id="services-title" className="type-h2 mt-[clamp(24px,3.4vh,40px)] text-ink" lines={SERVICES.lines} />
        </div>

        <div className="mt-14 md:mt-0 md:w-[40%]">
          <ul>
            {SERVICES.items.map((item, i) => (
              <li key={item.label} data-svc-row="" className="relative">
                <span data-svc-rule="" aria-hidden="true" className="absolute inset-x-0 top-0 block h-px origin-left bg-ink/20" />
                <a
                  href={item.href}
                  className="group grid grid-cols-[36px_1fr_auto] gap-x-3 md:grid-cols-[48px_1fr_auto] items-baseline py-[clamp(16px,2.2vh,26px)] text-ink transition-colors duration-400 hover:text-orange focus-visible:text-orange"
                >
                  <span className="font-mono text-[11px] tracking-[0.04em] text-muted">0{i + 1}</span>
                  <span className="text-[clamp(24px,6.6vw,30px)] md:text-[clamp(28px,2.7vw,48px)] leading-none font-medium tracking-[-0.04em] transition-transform duration-500 ease-out-expo group-hover:translate-x-2 group-focus-visible:translate-x-2">
                    {item.label}
                  </span>
                  <span aria-hidden="true" className="font-mono text-[14px] transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5">
                    →
                  </span>
                </a>
              </li>
            ))}
            <li aria-hidden="true">
              <span data-svc-rule="" className="block h-px origin-left bg-ink/20" />
            </li>
          </ul>
          <div className="mt-[clamp(28px,4vh,44px)]" data-fade="">
            <Button href={SERVICES.cta.href}>{SERVICES.cta.label}</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
