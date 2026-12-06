"use client";

/**
 * Chapter indicator. Real links (<a href="#yard">), so it works with the
 * keyboard, with screen readers and even without JavaScript. ScrollTrigger
 * only decides which one is "current" — it never moves the page.
 */
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const ITEMS = [
  { id: "arrival", n: "01", label: "Arrival" },
  { id: "yard", n: "02", label: "Yard" },
  { id: "dispatch", n: "03", label: "Dispatch" },
] as const;

export default function ChapterNav() {
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const list = listRef.current!;
    const triggers = ITEMS.map((item) =>
      ScrollTrigger.create({
        trigger: `#${item.id}`,
        // A chapter is "current" while its section covers the middle of the screen
        start: "top center",
        end: "bottom center",
        onToggle: (self) =>
          setActive((current) => (self.isActive ? item.id : current === item.id ? null : current)),
        onUpdate: (self) =>
          list
            .querySelector<HTMLElement>(`[data-id="${item.id}"]`)
            ?.style.setProperty("--p", self.progress.toFixed(3)),
      }),
    );
    return () => triggers.forEach((t) => t.kill());
  }, []);

  return (
    <nav className="chapters-nav" aria-label="Journey chapters">
      <ol ref={listRef}>
        {ITEMS.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              data-id={item.id}
              aria-current={active === item.id ? "step" : undefined}
            >
              <span className="chapters-nav__n">{item.n}</span>
              <span className="chapters-nav__label">{item.label}</span>
              <span className="chapters-nav__bar" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
