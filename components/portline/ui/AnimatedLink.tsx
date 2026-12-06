/**
 * Text link with a resting hairline underline and a right arrow.
 * Hover: the orange line wipes across and the arrow travels right.
 */
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  href: string;
  children: ReactNode;
  className?: string;
  size?: "md" | "lg";
  tone?: "dark" | "light";
};

export default function AnimatedLink({ href, children, className = "", size = "md", tone = "dark" }: Props) {
  const text = size === "lg" ? "text-[clamp(22px,1.9vw,28px)]" : "text-[clamp(18px,1.45vw,21px)]";
  const base = tone === "dark" ? "text-ink before:bg-ink/85" : "text-white before:bg-white/70";
  return (
    <a
      href={href}
      className={`group relative inline-flex items-center justify-between gap-10 pb-3 font-semibold tracking-[-0.03em] transition-colors duration-300 hover:text-orange focus-visible:text-orange ${text} ${base}
        before:absolute before:inset-x-0 before:bottom-0 before:h-px before:content-['']
        after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-right after:scale-x-0 after:bg-orange after:transition-transform after:duration-500 after:ease-out-expo after:content-['']
        hover:after:origin-left hover:after:scale-x-100 focus-visible:after:origin-left focus-visible:after:scale-x-100 ${className}`}
    >
      <span>{children}</span>
      <ArrowRight
        aria-hidden="true"
        strokeWidth={1.75}
        className="size-[1.1em] shrink-0 transition-transform duration-400 ease-out-expo group-hover:translate-x-2 group-focus-visible:translate-x-2"
      />
    </a>
  );
}
