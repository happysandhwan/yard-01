"use client";

/**
 * 06 — Contact + footer. Sits underneath the page (sticky, z-0) so the
 * transport section lifts away like a curtain to reveal it (md+ only, where
 * the footer fits in one viewport; on mobile it simply scrolls).
 */
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";
import Logo from "@/components/portline/ui/Logo";
import MagneticButton from "@/components/portline/ui/MagneticButton";
import { FOOTER } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { gsap, revealLines } from "@/lib/animations";

export default function Footer() {
  const ref = useRef<HTMLElement>(null);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);
    const st = { trigger: root, start: desktop ? "top 95%" : "top 80%", once: true };
    gsap
      .timeline({ scrollTrigger: st })
      .add(revealLines(q("[data-reveal-line]"), { stagger: 0.12 }), 0.1)
      .fromTo(q("[data-footer-cta]"), { scale: 0, rotate: -45 }, { scale: 1, rotate: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.45)
      .fromTo(q("[data-grow-x]"), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "power3.inOut" }, 0.3)
      .fromTo(q("[data-fade]"), { opacity: 0 }, { opacity: 1, duration: 0.8, stagger: 0.05 }, 0.6);

    // Subtle depth: content settles upward as the curtain lifts
    if (desktop) {
      gsap.fromTo(
        q("[data-footer-inner]"),
        { yPercent: -12 },
        { yPercent: 0, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom bottom", scrub: 0.6 } },
      );
    }
  });

  const [first, second] = FOOTER.lines;

  return (
    <footer
      ref={ref}
      id="contact"
      aria-labelledby="contact-title"
      className="relative z-0 overflow-hidden bg-night text-white md:sticky md:bottom-0"
    >
      <div
        data-footer-inner=""
        className="mx-auto flex min-h-[65svh] max-w-[var(--max-w)] flex-col gutter-x pt-[clamp(96px,12vh,140px)]"
      >
        <h2
          id="contact-title"
          aria-label={`${first} ${second}`}
          className="text-[clamp(64px,16vw,96px)] leading-[0.92] font-extrabold tracking-[-0.068em] md:text-[clamp(80px,10.4vw,178px)]"
        >
          <span className="reveal-line">
            <span className="reveal-line__inner" data-reveal-line="">
              {first}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-[clamp(16px,1.8vw,32px)]">
            <span className="reveal-line">
              <span className="reveal-line__inner" data-reveal-line="">
                {second}
              </span>
            </span>
            <span data-footer-cta="" className="mt-[0.12em] inline-block">
              <MagneticButton href={`mailto:${FOOTER.email}`} label={FOOTER.ctaLabel} />
            </span>
          </span>
        </h2>

        <div className="mt-auto pt-[clamp(64px,10vh,120px)]">
          <span data-grow-x="" aria-hidden="true" className="block h-px origin-left bg-line-dark" />
          <div className="flex flex-col gap-8 py-8 md:flex-row md:items-center md:justify-between md:py-10">
            <a href="#top" aria-label="Portline — back to top" data-fade="" className="self-start">
              <Logo tone="light" className="text-[28px] md:text-[31px]" />
            </a>
            <nav aria-label="Footer" data-fade="">
              <ul className="flex flex-wrap gap-x-[clamp(28px,3.2vw,52px)] gap-y-3">
                {FOOTER.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="link-wipe inline-flex items-center gap-1.5 type-nav text-white/90 hover:text-white">
                      {l.label}
                      {l.href === "#contact" ? <ArrowUpRight aria-hidden="true" strokeWidth={2} className="size-4" /> : null}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
