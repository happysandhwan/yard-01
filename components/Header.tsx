"use client";

/**
 * Minimal header: wordmark, chapter counter, contact CTA, menu.
 * Plus the thin scroll-progress line. The menu holds real links to every
 * chapter, so keyboard and screen-reader users can jump anywhere.
 */
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CHAPTERS } from "@/scene/config";

export default function Header() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const triggers = CHAPTERS.map((c, i) =>
      ScrollTrigger.create({
        trigger: `#${c.id}`,
        start: "top center",
        end: "bottom center",
        onToggle: (self) => self.isActive && setActive(i),
      }),
    );
    const progress = ScrollTrigger.create({
      trigger: "#story",
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => barRef.current?.style.setProperty("--progress", self.progress.toFixed(4)),
    });
    return () => {
      triggers.forEach((t) => t.kill());
      progress.kill();
    };
  }, []);

  // Menu: focus the first link on open, Escape closes, focus returns
  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = (focusId?: string) => {
    setOpen(false);
    if (focusId) {
      // move keyboard focus to the chapter the visitor chose
      window.setTimeout(() => document.getElementById(focusId)?.focus({ preventScroll: true }), 50);
    } else buttonRef.current?.focus();
  };

  const current = CHAPTERS[active];
  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#arrival" aria-label="YARD / 01 — back to the start">
          YARD<span aria-hidden="true"> / </span>01
        </a>
        <div className="site-header__right">
          <p className="counter" aria-hidden="true">
            <span className="counter__now">{current.n}</span>
            <span className="counter__sep">/</span>
            <span>{String(CHAPTERS.length).padStart(2, "0")}</span>
            <span className="counter__label">{current.label}</span>
          </p>
          <a className="btn btn--small" href="#contact" data-magnetic>
            Contact
          </a>
          <button
            ref={buttonRef}
            className="menu-button"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => (open ? close() : setOpen(true))}
          >
            <span className="menu-button__lines" aria-hidden="true" />
            {open ? "Close" : "Menu"}
          </button>
        </div>
        <div className="progress" ref={barRef} aria-hidden="true" />
      </header>

      <div id="site-menu" className="menu" data-open={open} ref={menuRef} hidden={!open}>
        <nav aria-label="Chapters">
          <ol>
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <a href={`#${c.id}`} aria-current={i === active ? "step" : undefined} onClick={() => close(c.id)}>
                  <span className="menu__n">{c.n}</span>
                  {c.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <p className="menu__foot">
          YARD / 01 — a fictional logistics brand. <a href="mailto:hello@yard01.example">hello@yard01.example</a>
        </p>
      </div>
    </>
  );
}
