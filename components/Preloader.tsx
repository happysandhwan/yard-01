"use client";

/**
 * Minimal preloader: wordmark, real percentage, thin line.
 * The number comes ONLY from the asset loader ("yard:progress" events);
 * it never counts up on a timer. Shown only when the 3D / sequence story
 * is loading (CSS hides it in static mode).
 */
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export default function Preloader() {
  const [pct, setPct] = useState(0);
  const [gone, setGone] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const onProgress = (e: Event) => setPct((p) => Math.max(p, Math.round((e as CustomEvent<number>).detail * 100)));
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setPct(100);
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to(ref.current, {
        autoAlpha: 0,
        duration: reduce ? 0 : 0.9,
        delay: reduce ? 0 : 0.25,
        ease: "power2.inOut",
        onComplete: () => {
          root.classList.remove("is-loading");
          setGone(true);
        },
      });
    };
    window.addEventListener("yard:progress", onProgress);
    window.addEventListener("yard:ready", finish);
    // Static mode never loads 3D: nothing to wait for
    if (root.dataset.mode === "static") finish();
    // Safety net: never trap the visitor behind a stalled network request
    const safety = window.setTimeout(finish, 30000);
    return () => {
      window.removeEventListener("yard:progress", onProgress);
      window.removeEventListener("yard:ready", finish);
      window.clearTimeout(safety);
    };
  }, []);

  if (gone) return null;
  return (
    <div className="preloader" ref={ref} role="progressbar" aria-label="Loading the story" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <p className="preloader__mark">YARD / 01</p>
      <p className="preloader__pct" aria-hidden="true">
        {String(pct).padStart(3, "0")}
      </p>
      <div className="preloader__line" style={{ ["--p" as string]: pct / 100 }} aria-hidden="true" />
    </div>
  );
}
