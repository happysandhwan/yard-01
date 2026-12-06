"use client";

/**
 * 06 — Contact + footer. The Container Journey ends inside the open container,
 * whose dark interior settles on this footer's tone (#111); when the pin
 * releases, the footer continues seamlessly from that frame. Its heading
 * reveals line by line through masks as it arrives.
 */
import { ArrowUp } from "lucide-react";
import { useRef } from "react";
import Logo from "@/components/portline/ui/Logo";
import MagneticButton from "@/components/portline/ui/MagneticButton";
import { FOOTER } from "@/data/content";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { gsap, revealLines } from "@/lib/animations";
import { scrollToHash } from "@/lib/lenis";

export default function Footer() {
  const ref = useRef<HTMLElement>(null);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);
    const st = { trigger: root, start: desktop ? "top 92%" : "top 85%", once: true };
    gsap
      .timeline({ scrollTrigger: st })
      .add(revealLines(q("[data-reveal-line]"), { stagger: 0.12 }), 0)
      .fromTo(q("[data-footer-cta]"), { scale: 0, rotate: -45 }, { scale: 1, rotate: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.35)
      .fromTo(q("[data-grow-x]"), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "power3.inOut" }, 0.25)
      .fromTo(q("[data-fade]"), { opacity: 0 }, { opacity: 1, duration: 0.8, stagger: 0.05 }, 0.5);
  });

  const [first, second] = FOOTER.lines;

  const backToTop = () => scrollToHash("#top");

  return (
    <footer ref={ref} id="contact" aria-labelledby="contact-title" className="relative z-10 overflow-hidden bg-[#111111] text-white">
      <div className="mx-auto flex min-h-[100svh] max-w-[var(--max-w)] flex-col gutter-x pt-[clamp(110px,16vh,180px)]">
        <h2
          id="contact-title"
          aria-label={`${first} ${second}`}
          className="text-[clamp(80px,11vw,190px)] leading-[0.9] font-extrabold tracking-[-0.07em] text-white"
        >
          <span className="reveal-line">
            <span className="reveal-line__inner" data-reveal-line="">
              {first}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-[clamp(20px,2vw,40px)] gap-y-6">
            <span className="reveal-line">
              <span className="reveal-line__inner" data-reveal-line="">
                {second}
              </span>
            </span>
            <span data-footer-cta="" className="mt-[0.08em] inline-block">
              <MagneticButton href={`mailto:${FOOTER.email}`} label={FOOTER.ctaLabel} size="size-[110px]" />
            </span>
          </span>
        </h2>

        <div className="mt-auto pt-[clamp(64px,10vh,120px)]">
          <span data-grow-x="" aria-hidden="true" className="block h-px origin-left bg-white/15" />
          <div className="flex flex-col gap-8 py-8 md:flex-row md:items-center md:justify-between md:py-10">
            <a href="#top" aria-label="Portline — home" data-fade="" className="self-start md:self-auto">
              <Logo tone="light" className="text-[28px] md:text-[31px]" />
            </a>
            <nav aria-label="Footer" data-fade="">
              <ul className="flex flex-wrap gap-x-[clamp(28px,3.2vw,52px)] gap-y-3">
                {FOOTER.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="link-wipe inline-flex items-center gap-1.5 type-nav text-white/85 hover:text-white">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <button
              type="button"
              onClick={backToTop}
              data-fade=""
              className="group inline-flex items-center gap-3 self-start type-nav text-white/85 hover:text-white md:self-auto"
            >
              Back to top
              <span className="inline-grid size-10 place-items-center rounded-full border border-white/25 transition-colors duration-300 group-hover:border-orange group-hover:bg-orange">
                <ArrowUp aria-hidden="true" strokeWidth={1.8} className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5" />
              </span>
            </button>
          </div>
          <p data-fade="" className="pb-8 text-[13px] text-white/45">
            {FOOTER.legal}
          </p>
        </div>
      </div>
    </footer>
  );
}
