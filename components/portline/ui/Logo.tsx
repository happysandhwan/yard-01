/**
 * Portline wordmark: two parallel forward-slanted orange bars + the name.
 * The bars are SVG (scales crisply); the name is live text for accessibility.
 * Colour follows the surrounding text unless a tone is given.
 */
type Props = { tone?: "dark" | "light" | "current"; className?: string };

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 24" className={className} aria-hidden="true" focusable="false">
      <path d="M9.6 0H17L8.4 24H1Z" fill="#FF5800" />
      <path d="M24.6 0H32L23.4 24H16Z" fill="#FF5800" />
    </svg>
  );
}

export default function Logo({ tone = "current", className = "" }: Props) {
  const color = tone === "dark" ? "text-ink" : tone === "light" ? "text-white" : "";
  return (
    <span className={`inline-flex items-center gap-[0.3em] text-[26px] leading-none font-semibold tracking-[-0.045em] ${color} ${className}`}>
      <LogoMark className="h-[0.7em] w-auto translate-y-[0.01em]" />
      <span>Portline</span>
    </span>
  );
}
