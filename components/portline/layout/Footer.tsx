"use client";

/**
 * 05 — Contact + footer. The Container Journey ends inside the open container,
 * whose dark interior settles on this footer's tone (#111); when the pin
 * releases, the footer continues seamlessly from that frame.
 *
 *  - The story closes: container PLTU 401258 7 — Delivered.
 *  - "Let's move / forward." with the magnetic orange CTA.
 *  - The address set large, a minimal index, back to top.
 *  - An edge-to-edge Portline wordmark rising out of the bottom edge.
 */
import { ArrowUp } from "lucide-react";
import { useRef } from "react";
import { LogoMark } from "@/components/portline/ui/Logo";
import MagneticButton from "@/components/portline/ui/MagneticButton";
import SectionLabel from "@/components/portline/ui/SectionLabel";
import { FOOTER, HERO } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { gsap, revealLines } from "@/lib/animations";
import { scrollToHash } from "@/lib/lenis";

export default function Footer() {
  const ref = useRef<HTMLElement>(null);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);
    const st = { trigger: root, start: desktop ? "top 88%" : "top 80%", once: true };
    gsap
      .timeline({ scrollTrigger: st })
      .add(revealLines(q("[data-reveal-line]"), { stagger: 0.12 }), 0)
      .fromTo(q("[data-footer-cta]"), { scale: 0, rotate: -45 }, { scale: 1, rotate: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.35)
      .fromTo(q("[data-grow-x]"), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "power3.inOut", stagger: 0.08 }, 0.25)
      .fromTo(q("[data-fade]"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.05 }, 0.45);

    // The wordmark rises out of the bottom edge as the page reaches its end
    gsap.fromTo(
      q("[data-wordmark]"),
      { yPercent: 38 },
      { yPercent: 0, ease: "none", scrollTrigger: { trigger: q("[data-wordmark-zone]")[0], start: "top bottom", end: "bottom bottom", scrub: 0.6 } },
    );
  });

  const [first, second] = FOOTER.lines;

  return (
    <footer
      ref={ref}
      id="contact"
      data-header-tone="dark"
      aria-labelledby="contact-title"
      className="relative z-10 overflow-hidden bg-[#111111] text-white"
    >
      <div className="mx-auto max-w-[var(--max-w)] gutter-x pt-[calc(var(--header-h)+clamp(40px,9vh,110px))]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SectionLabel index="05" className="text-white">
            {FOOTER.label}
          </SectionLabel>
          <p className="type-mono flex items-center gap-2.5 text-white/60" data-fade="">
            {HERO.container}
            <span aria-hidden="true" className="block h-px w-6 bg-white/30" />
            <span className="text-orange">{FOOTER.status}</span>
          </p>
        </div>

        <h2
          id="contact-title"
          aria-label={`${first} ${second}`}
          className="type-h1 mt-[clamp(40px,8vh,96px)] text-white"
        >
          <span className="reveal-line">
            <span className="reveal-line__inner" data-reveal-line="">
              {first}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-[clamp(20px,2.4vw,48px)] gap-y-6 md:pl-[1.15em]">
            <span className="reveal-line">
              <span className="reveal-line__inner" data-reveal-line="">
                {second}
              </span>
            </span>
            <span data-footer-cta="" className="mt-[0.06em] inline-block">
              <MagneticButton href={`mailto:${FOOTER.email}`} label={FOOTER.ctaLabel} size="size-[clamp(88px,8vw,132px)]" />
            </span>
          </span>
        </h2>

        <div className="grid-site mt-[clamp(72px,12vh,150px)] gap-y-12">
          <div className="col-span-4 md:col-span-12 lg:col-span-6">
            <p className="type-mono text-white/50" data-fade="">
              Write to us
            </p>
            <a
              href={`mailto:${FOOTER.email}`}
              data-fade=""
              className="link-wipe mt-4 inline-block text-[clamp(24px,3vw,52px)] leading-none font-medium tracking-[-0.035em] text-white transition-colors duration-300 hover:text-orange"
            >
              {FOOTER.email}
            </a>
          </div>

          <nav aria-label="Footer" className="col-span-2 md:col-span-6 lg:col-span-3 lg:col-start-8">
            <p className="type-mono text-white/50" data-fade="">
              Index
            </p>
            <ul className="mt-4 flex flex-col gap-1.5" data-fade="">
              {FOOTER.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="nav-link type-nav text-white/80 hover:text-white">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-2 flex flex-col items-end justify-between gap-6 md:col-span-6 lg:col-span-2 lg:col-start-11">
            <button
              type="button"
              onClick={() => scrollToHash("#top")}
              data-fade=""
              className="group inline-flex items-center gap-3 type-mono text-white/80 hover:text-white"
            >
              Back to top
              <span className="relative grid size-11 place-items-center overflow-hidden border border-white/25 transition-colors duration-300 group-hover:border-orange group-hover:bg-orange group-focus-visible:border-orange group-focus-visible:bg-orange">
                <ArrowUp aria-hidden="true" strokeWidth={1.6} className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-[220%] group-focus-visible:-translate-y-[220%]" />
                <ArrowUp aria-hidden="true" strokeWidth={1.6} className="absolute size-4 translate-y-[220%] transition-transform duration-500 ease-out-expo group-hover:translate-y-0 group-focus-visible:translate-y-0" />
              </span>
            </button>
            <p className="type-mono text-white/40" data-fade="">
              {FOOTER.legal}
            </p>
          </div>
        </div>

        <span data-grow-x="" aria-hidden="true" className="mt-[clamp(48px,8vh,96px)] block h-px origin-left bg-white/12" />
      </div>

      {/* Edge-to-edge wordmark, cut by the bottom of the page */}
      <div data-wordmark-zone="" aria-hidden="true" className="overflow-hidden px-[calc(var(--gutter)*0.5)] pt-[clamp(20px,3vw,48px)]">
        <p
          data-wordmark=""
          className="flex items-center justify-center gap-[0.06em] text-[19.4vw] leading-[0.74] font-semibold tracking-[-0.065em] whitespace-nowrap text-white"
        >
          <LogoMark className="h-[0.62em] w-auto shrink-0" />
          <span className="translate-y-[0.03em]">Portline</span>
        </p>
      </div>
    </footer>
  );
}
