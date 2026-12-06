/**
 * Static, accessible alternative: shown for prefers-reduced-motion and when
 * WebGL is unavailable. Optionally renders one still frame of the scene
 * (container loaded on the truck, broadside) when WebGL exists.
 */
import type { ReactNode } from "react";
import { JOURNEY_COPY } from "./JourneyTypography";

export default function JourneyFallback({ still }: { still?: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[var(--max-w)] gap-12 gutter-x py-[clamp(96px,14vh,160px)] md:grid-cols-12">
      <ol className="flex flex-col gap-10 md:col-span-5">
        {JOURNEY_COPY.chapters.map((c, i) => (
          <li key={c}>
            <p className="type-label text-orange">0{i + 1} / 05</p>
            <h3 className="mt-3 text-[clamp(36px,4.6vw,72px)] leading-[0.95] font-extrabold tracking-[-0.06em] text-ink">{c}</h3>
            <p className="type-body mt-4 max-w-[460px] text-muted">{JOURNEY_COPY.description[i]}</p>
          </li>
        ))}
      </ol>
      {still ? (
        <div className="relative aspect-[4/3] w-full md:sticky md:top-[calc(var(--header-h)+24px)] md:col-span-7 md:self-start">{still}</div>
      ) : null}
    </div>
  );
}
