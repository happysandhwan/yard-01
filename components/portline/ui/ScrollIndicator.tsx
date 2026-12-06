import { ArrowDown } from "lucide-react";

/** Thin outlined circle + label, bottom-left of the hero. */
export default function ScrollIndicator({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      className="group inline-flex items-center gap-4 text-[16px] font-medium tracking-[-0.02em] text-white"
      data-fade=""
    >
      <span className="grid size-12 place-items-center rounded-full border border-white/85 transition-colors duration-300 group-hover:border-orange group-hover:bg-orange">
        <ArrowDown
          aria-hidden="true"
          strokeWidth={1.5}
          className="size-5 transition-transform duration-500 ease-out-expo group-hover:translate-y-0.5"
        />
      </span>
      <span>{label}</span>
    </a>
  );
}
