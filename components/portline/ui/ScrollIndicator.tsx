/**
 * Scroll cue: a mono label beside a hairline track with an orange tick
 * travelling down it. Quiet, technical, and it is also a link.
 */
export default function ScrollIndicator({ label, href, className = "" }: { label: string; href: string; className?: string }) {
  return (
    <a href={href} className={`group inline-flex items-center gap-3 type-mono ${className}`} data-fade="">
      <span>{label}</span>
      <span aria-hidden="true" className="scroll-track relative block h-9 w-px overflow-hidden bg-current/30">
        <span className="scroll-tick absolute left-0 top-0 block h-3 w-px bg-orange" />
      </span>
    </a>
  );
}
