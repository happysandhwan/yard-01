"use client";

import { useEffect, useLayoutEffect, type DependencyList, type RefObject } from "react";
import { gsap } from "@/lib/animations";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type MotionConditions = {
  /** Visitor accepts motion. Animations only run when this is true. */
  motion: boolean;
  /** ≥ 768px: heavier scroll-linked motion is reserved for larger screens. */
  desktop: boolean;
};

/**
 * Scoped GSAP setup for a section.
 * - Selectors inside `setup` are scoped to `scope`.
 * - gsap.matchMedia re-runs setup when breakpoint / motion preference changes
 *   and reverts every tween + ScrollTrigger it created (also on unmount).
 */
export function useScrollAnimation(
  scope: RefObject<HTMLElement | null>,
  setup: (conditions: MotionConditions, root: HTMLElement) => void | (() => void),
  deps: DependencyList = [],
) {
  useIsoLayoutEffect(() => {
    const root = scope.current;
    if (!root) return;
    const mm = gsap.matchMedia(root);
    mm.add(
      {
        motion: "(prefers-reduced-motion: no-preference)",
        desktop: "(min-width: 768px)",
      },
      (ctx) => {
        const { motion, desktop } = ctx.conditions as MotionConditions;
        if (!motion) return;
        return setup({ motion, desktop }, root);
      },
    );
    return () => mm.revert();
     
  }, deps);
}
