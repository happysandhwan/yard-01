/**
 * Section marker: orange slashes, an index and a name in mono —
 * the same technical label on every chapter of the page.
 */
export default function SectionLabel({ index, children, className = "" }: { index: string; children: string; className?: string }) {
  return (
    <p className={`type-mono flex items-center gap-2.5 ${className}`} data-fade="">
      <span className="slashes text-orange" aria-hidden="true" />
      <span className="opacity-55">({index})</span>
      <span>{children}</span>
    </p>
  );
}
