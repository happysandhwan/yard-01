/**
 * Heading split into explicit lines, each inside an overflow mask so it can
 * rise into view. Real text: the accessible name is the full sentence.
 * Server-safe — animation is applied by the parent section via [data-reveal-line].
 */
import type { ElementType, ReactNode } from "react";

type Props = {
  as?: ElementType;
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
  id?: string;
};

export default function TextReveal({ as: Tag = "h2", lines, className = "", lineClassName = "", id }: Props) {
  return (
    <Tag id={id} className={className}>
      {lines.map((line, i) => (
        <span key={i} className={`reveal-line ${lineClassName}`}>
          <span className="reveal-line__inner" data-reveal-line="">
            {line}
          </span>
          {i < lines.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
