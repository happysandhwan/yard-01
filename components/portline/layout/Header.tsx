"use client";

/**
 * Transparent header over the hero.
 *  - slides away while scrolling down, returns on scroll up
 *  - becomes a solid off-white bar once past the hero, so it stays legible
 *    over photography and the dark footer
 *  - on mobile, a Menu button opens the fullscreen MobileMenu
 * Scroll state is written to data-attributes (no React re-render per frame).
 */
import { ArrowUpRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import Logo from "@/components/portline/ui/Logo";
import MobileMenu from "@/components/portline/layout/MobileMenu";
import { CONTACT, NAV } from "@/data/content";
import { EASE, ScrollTrigger, gsap } from "@/lib/animations";
import { getLenis, scrollToHash } from "@/lib/lenis";

export default function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuOpenRef = useRef(false);

  // Entrance (part of the hero load sequence) + scroll behaviour
  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    if (!header || !inner) return;

    const motion = matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const intro = motion
      ? gsap.fromTo(inner, { yPercent: -110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1, ease: EASE.out, delay: 0.25 })
      : null;

    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        const y = self.scroll();
        const pastHero = y > window.innerHeight * 0.85;
        header.dataset.solid = String(pastHero && !menuOpenRef.current);
        const hide = self.direction === 1 && y > 140 && !menuOpenRef.current;
        header.dataset.hidden = String(hide);
      },
    });

    return () => {
      intro?.kill();
      st.kill();
    };
  }, []);

  const setMenu = useCallback((open: boolean) => {
    menuOpenRef.current = open;
    setMenuOpen(open);
    const header = headerRef.current;
    if (header) {
      header.dataset.hidden = "false";
      header.dataset.solid = open ? "false" : String(window.scrollY > window.innerHeight * 0.85);
    }
    const lenis = getLenis();
    if (open) lenis?.stop();
    else lenis?.start();
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, []);

  const closeMenu = useCallback(
    (hash?: string) => {
      setMenu(false);
      menuButtonRef.current?.focus({ preventScroll: true });
      if (hash) requestAnimationFrame(() => scrollToHash(hash));
    },
    [setMenu],
  );

  const tone = menuOpen ? "light" : "dark";

  return (
    <>
      <header
        ref={headerRef}
        className="site-header fixed inset-x-0 top-0 z-50"
        data-hidden="false"
        data-solid="false"
      >
        <div
          ref={innerRef}
          data-header-inner=""
          className="gutter-x mx-auto grid h-[var(--header-h)] max-w-[var(--max-w)] grid-cols-[1fr_auto] items-center md:grid-cols-[1fr_auto_1fr]"
        >
          <a href="#top" aria-label="Portline — back to top" className="justify-self-start">
            <Logo tone={tone} className="text-[26px] transition-colors duration-300 md:text-[31px]" />
          </a>

          <nav aria-label="Primary" className="hidden md:block">
            <ul className="flex items-center gap-[clamp(36px,3.4vw,54px)]">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="link-wipe type-nav text-ink">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center justify-self-end">
            <a
              href={CONTACT.href}
              className="group hidden h-12 items-center gap-2.5 rounded-full bg-ink px-6 type-nav text-white transition-colors duration-400 ease-out-expo hover:bg-orange focus-visible:bg-orange md:inline-flex"
            >
              {CONTACT.label}
              <ArrowUpRight
                aria-hidden="true"
                strokeWidth={2}
                className="size-[17px] transition-transform duration-400 ease-out-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => (menuOpen ? closeMenu() : setMenu(true))}
              className={`flex h-11 items-center gap-3 type-nav transition-colors duration-300 md:hidden ${
                menuOpen ? "text-white" : "text-ink"
              }`}
            >
              <span>{menuOpen ? "Close" : "Menu"}</span>
              <span aria-hidden="true" className="relative block h-3 w-7">
                <span
                  className={`absolute left-0 top-0 h-[2px] w-full bg-current transition-transform duration-500 ease-out-expo ${
                    menuOpen ? "translate-y-[5px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`absolute bottom-0 left-0 h-[2px] w-full bg-current transition-transform duration-500 ease-out-expo ${
                    menuOpen ? "-translate-y-[5px] -rotate-45" : ""
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={closeMenu} />
    </>
  );
}
