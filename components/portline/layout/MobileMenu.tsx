"use client";

/**
 * Fullscreen editorial navigation for small screens.
 * Opens with a top-down curtain (clip-path) and staggered links.
 * Keyboard: focus moves into the menu, Tab is trapped, Escape closes.
 */
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { LogoMark } from "@/components/portline/ui/Logo";
import { CONTACT, FOOTER, NAV } from "@/data/content";
import { EASE, gsap } from "@/lib/animations";

type Props = { open: boolean; onClose: (hash?: string) => void };

export default function MobileMenu({ open, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const firstOpen = useRef(true);

  // Open / close animation
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (firstOpen.current) {
      firstOpen.current = false;
      if (!open) return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const links = el.querySelectorAll("[data-menu-item]");
    const tl = gsap.timeline();
    if (open) {
      gsap.set(el, { visibility: "visible" });
      tl.fromTo(el, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: reduced ? 0 : 0.75, ease: EASE.inOut })
        .fromTo(links, { yPercent: 110 }, { yPercent: 0, duration: reduced ? 0 : 0.8, ease: EASE.out, stagger: 0.07 }, "-=0.35");
      el.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
    } else {
      tl.to(el, { clipPath: "inset(0 0 100% 0)", duration: reduced ? 0 : 0.6, ease: EASE.inOut }).set(el, { visibility: "hidden" });
    }
    return () => {
      tl.kill();
    };
  }, [open]);

  // Escape + focus trap
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !ref.current) return;
      const focusables = Array.from(ref.current.querySelectorAll<HTMLElement>("a[href]"));
      const toggle = document.querySelector<HTMLElement>('[aria-controls="mobile-menu"]');
      const ring = toggle ? [toggle, ...focusables] : focusables;
      const i = ring.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? ring.length - 1 : i - 1) : i === ring.length - 1 ? 0 : i + 1;
      e.preventDefault();
      ring[next]?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const go = (e: ReactMouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    onClose(href);
  };

  return (
    <div
      ref={ref}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      inert={!open}
      className="invisible fixed inset-0 z-40 flex flex-col bg-night pt-[calc(var(--header-h)+5vh)] text-white lg:hidden"
      style={{ clipPath: "inset(0 0 100% 0)" }}
    >
      <p className="gutter-x type-mono mb-6 text-white/45">
        <span className="slashes mr-2 text-orange" aria-hidden="true" />
        Menu
      </p>
      <nav aria-label="Mobile" className="gutter-x flex-1">
        <ul className="flex flex-col border-t border-line-dark">
          {[...NAV, CONTACT].map((item, i) => (
            <li key={item.href + i} className="overflow-hidden border-b border-line-dark">
              <a
                href={item.href}
                onClick={(e) => go(e, item.href)}
                data-menu-item=""
                className="flex items-baseline justify-between py-[18px] text-[clamp(40px,12vw,64px)] leading-[0.95] font-semibold tracking-[-0.05em] transition-colors hover:text-orange focus-visible:text-orange"
              >
                {item.label}
                <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-white/45">0{i + 1}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="gutter-x flex items-center justify-between border-t border-line-dark py-6 font-mono text-[12px] tracking-[0.02em] text-white/70">
        <a href={`mailto:${FOOTER.email}`} className="inline-flex items-center gap-2 hover:text-white">
          {FOOTER.email}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
        <LogoMark className="h-4 w-auto" />
      </div>
    </div>
  );
}
