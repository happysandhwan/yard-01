"use client";

/**
 * Minimal floating header that adapts to what is underneath it.
 *  - Each section declares data-header-tone="media" | "light" | "dark":
 *    media = transparent + white (over film / photography),
 *    light = frosted paper + ink, dark = frosted night + white.
 *  - Slides away while scrolling down, returns on scroll up.
 *  - The link for the section in view is marked (orange slash).
 *  - On phones, a Menu button opens the fullscreen MobileMenu.
 * Scroll state is written to data-attributes (no React re-render per frame).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Logo from "@/components/portline/ui/Logo";
import Button from "@/components/portline/ui/Button";
import MobileMenu from "@/components/portline/layout/MobileMenu";
import { CONTACT, NAV } from "@/data/content";
import { EASE, ScrollTrigger, gsap } from "@/lib/animations";
import { getLenis, scrollToHash } from "@/lib/lenis";

type Tone = "media" | "light" | "dark";

export default function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuOpenRef = useRef(false);

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    if (!header || !inner) return;

    const motion = matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const intro = motion
      ? gsap.fromTo(inner, { yPercent: -60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, ease: EASE.out, delay: 0.55 })
      : null;

    const links = Array.from(header.querySelectorAll<HTMLAnchorElement>("[data-nav-link]"));
    let lastTone = "";
    let lastActive = "";

    // Tone + active section: whatever sits under the header's middle line
    const update = (y: number, direction: number) => {
      if (menuOpenRef.current) return;
      const probe = header.offsetHeight / 2;
      let tone: Tone = "light";
      let active = "";
      for (const el of document.querySelectorAll<HTMLElement>("[data-header-tone]")) {
        const r = el.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) {
          tone = el.dataset.headerTone as Tone;
          active = el.id ? `#${el.id}` : "";
          break;
        }
      }
      if (tone !== lastTone) header.dataset.tone = lastTone = tone;
      if (active !== lastActive) {
        lastActive = active;
        for (const l of links) l.setAttribute("aria-current", String(l.getAttribute("href") === active));
      }
      header.dataset.hidden = String(direction === 1 && y > 160);
    };

    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => update(self.scroll(), self.direction),
      onRefresh: (self) => update(self.scroll(), 0),
    });
    update(window.scrollY, 0);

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
      if (open) header.dataset.tone = "media";
    }
    const lenis = getLenis();
    if (open) lenis?.stop();
    else {
      lenis?.start();
      ScrollTrigger.update();
    }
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

  return (
    <>
      <header ref={headerRef} className="site-header fixed inset-x-0 top-0 z-50" data-hidden="false" data-tone="media">
        <div
          ref={innerRef}
          data-header-inner=""
          className="grid-site mx-auto h-[var(--header-h)] max-w-[var(--max-w)] items-center gutter-x"
        >
          <a href="#top" aria-label="Portline — back to top" className="col-span-2 justify-self-start md:col-span-3">
            <Logo className="text-[23px] md:text-[25px]" />
          </a>

          <nav aria-label="Primary" className="hidden lg:col-span-6 lg:col-start-5 lg:block xl:col-span-4 xl:col-start-7">
            <ul className="flex items-center gap-[clamp(26px,2.6vw,44px)]">
              {NAV.map((item, i) => (
                <li key={item.href}>
                  <a href={item.href} data-nav-link="" aria-current="false" className="nav-link type-nav">
                    <span className="mr-1.5 hidden font-mono text-[10px] font-medium tracking-normal opacity-55 xl:inline">0{i + 1}</span>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-2 flex items-center gap-6 justify-self-end md:col-span-4 md:col-start-9 lg:col-span-2 lg:col-start-11">
            <Button href={CONTACT.href} tone="ghost" className="max-md:hidden">
              {CONTACT.label}
            </Button>

            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => (menuOpen ? closeMenu() : setMenu(true))}
              className="flex h-11 items-center gap-3 type-nav lg:hidden"
            >
              <span>{menuOpen ? "Close" : "Menu"}</span>
              <span aria-hidden="true" className="relative block h-[11px] w-6">
                <span
                  className={`absolute left-0 top-0 h-[1.5px] w-full bg-current transition-transform duration-500 ease-out-expo ${
                    menuOpen ? "translate-y-[4.75px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-current transition-transform duration-500 ease-out-expo ${
                    menuOpen ? "-translate-y-[4.75px] -rotate-45" : ""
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
