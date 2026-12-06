import type Lenis from "lenis";

/** The single Lenis instance (null with reduced motion or before mount). */
let instance: Lenis | null = null;

export const setLenis = (lenis: Lenis | null) => {
  instance = lenis;
};

export const getLenis = () => instance;

/** Smooth-scroll to an in-page anchor, falling back to native behaviour. */
export function scrollToHash(hash: string) {
  const el = hash === "#top" ? document.body : document.querySelector<HTMLElement>(hash);
  if (!el) return;
  if (instance) instance.scrollTo(el, { duration: 1.3 });
  else el.scrollIntoView({ behavior: "auto", block: "start" });
}
