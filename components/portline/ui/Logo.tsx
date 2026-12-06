/**
 * Portline wordmark: two parallel forward-slanted orange bars + bold wordmark.
 * The bars are SVG (scales crisply); the name is live text for accessibility.
 */
type Props = { tone?: "dark" | "light"; className?: string };

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 24" className={className} aria-hidden="true" focusable="false">
      <path d="M9.6 0H17L8.4 24H1Z" fill="#FF5800" />
      <path d="M24.6 0H32L23.4 24H16Z" fill="#FF5800" />
    </svg>
  );
}

export default function Logo({ tone = "dark", className = "" }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-[0.32em] text-[30px] leading-none font-extrabold tracking-[-0.055em] ${
        tone === "dark" ? "text-ink" : "text-white"
      } ${className}`}
    >
      <LogoMark className="h-[0.74em] w-auto translate-y-[0.02em]" />
      <span>Portline</span>
    </span>
  );
}
