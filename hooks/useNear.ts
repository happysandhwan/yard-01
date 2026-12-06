"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True once `ref` comes within `margin` of the viewport (latches).
 * For heavy media whose element box is not where it appears on screen
 * (oversized, pre-translated layers), where native lazy loading fires too early.
 */
export function useNear(ref: RefObject<HTMLElement | null>, margin = "100% 0px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}
