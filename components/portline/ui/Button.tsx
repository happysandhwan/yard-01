/**
 * Portline button. A hard-edged block (industrial, not a pill) whose hover is
 * the brand mark in motion: an orange fill wipes across at the angle of the
 * Portline slashes while the label rolls up and the arrow travels out and back.
 *
 * tone: "ink" (on paper) · "paper" (on media / dark) · "ghost" (outline)
 */
import { ArrowUpRight } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

type Props = ComponentPropsWithoutRef<"a"> & {
  tone?: "ink" | "paper" | "ghost";
  size?: "md" | "lg";
  icon?: boolean;
};

export default function Button({ tone = "ink", size = "md", icon = true, children, className = "", ...rest }: Props) {
  return (
    <a {...rest} data-tone={tone} data-size={size} className={`btn group ${className}`}>
      <span className="btn__label">
        <span className="btn__text">{children}</span>
        <span className="btn__text" aria-hidden="true">
          {children}
        </span>
      </span>
      {icon ? (
        <span className="btn__icon" aria-hidden="true">
          <ArrowUpRight strokeWidth={1.75} className="btn__arrow" />
          <ArrowUpRight strokeWidth={1.75} className="btn__arrow btn__arrow--in" />
        </span>
      ) : null}
    </a>
  );
}
