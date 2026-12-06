"use client";

/**
 * Circular orange CTA with a magnetic pull toward the pointer (fine pointers
 * only, motion permitted). The arrow exits/re-enters diagonally on hover.
 */
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/animations";

type Props = { href: string; label: string; className?: string; /** Tailwind size utility for the circle. */ size?: string };

export default function MagneticButton({ href, label, className = "", size = "size-[clamp(72px,7.4vw,118px)]" }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
    const zone = el.parentElement ?? el;

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);
      const reach = r.width * 1.4;
      if (dist < reach) {
        xTo(dx * 0.32);
        yTo(dy * 0.32);
      } else {
        xTo(0);
        yTo(0);
      }
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerleave", leave);
    return () => {
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerleave", leave);
      gsap.killTweensOf(el);
    };
  }, []);

  return (
    <a
      ref={ref}
      href={href}
      aria-label={label}
      className={`group relative inline-grid ${size} shrink-0 place-items-center overflow-hidden rounded-full bg-orange text-white transition-[scale,background-color] duration-500 ease-out-expo hover:scale-110 hover:bg-rust focus-visible:scale-110 focus-visible:outline-offset-[6px] focus-visible:outline-white ${className}`}
    >
      <span className="relative block size-[42%] overflow-hidden">
        <ArrowUpRight
          aria-hidden="true"
          strokeWidth={1.25}
          className="absolute inset-0 size-full transition-transform duration-500 ease-out-expo group-hover:translate-x-full group-hover:-translate-y-full group-focus-visible:translate-x-full group-focus-visible:-translate-y-full"
        />
        <ArrowUpRight
          aria-hidden="true"
          strokeWidth={1.25}
          className="absolute inset-0 size-full -translate-x-full translate-y-full transition-transform duration-500 ease-out-expo group-hover:translate-x-0 group-hover:translate-y-0 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0"
        />
      </span>
    </a>
  );
}
