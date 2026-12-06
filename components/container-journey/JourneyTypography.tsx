/**
 * All Container Journey text: real DOM, layered around the transparent canvas.
 * The visible headings are presentational (aria-hidden); the section exposes
 * the same story to assistive tech through a visually hidden ordered list.
 */
import type { ReactNode } from "react";
import JourneyProgress from "./JourneyProgress";

export const JOURNEY_COPY = {
  chapters: ["Ready to lift.", "From stack to truck.", "On the road.", "Delivered with precision.", "Doors open."],
  /** Visible heading lines per chapter (null = no heading; chapter 03 uses the road backdrop). */
  headings: [["Ready to lift."], ["From stack", "to truck."], null, ["Delivered with", "precision."], null] as (string[] | null)[],
  road: "ON THE ROAD",
  description: [
    "A reach stacker drives up to a container stack, extends its boom, locks its spreader onto the white Portline container and lifts it clear.",
    "It turns with the container while a truck reverses in beneath it, lowers it onto the skeletal trailer and releases it.",
    "The loaded truck accelerates away along the road toward the destination warehouse.",
    "At the warehouse the truck swings out, then reverses its trailer squarely onto the loading dock.",
    "The locking handles release, the container doors swing open, and the view moves inside.",
  ],
};

function Line({ children, attr }: { children: ReactNode; attr: string }) {
  return (
    <span className="reveal-line">
      <span className="reveal-line__inner" {...{ [attr]: "" }}>
        {children}
      </span>
    </span>
  );
}

const headingClass =
  "absolute left-0 top-0 text-[clamp(40px,10.5vw,64px)] leading-[0.95] font-extrabold tracking-[-0.06em] text-ink md:text-[clamp(64px,7vw,120px)] md:tracking-[-0.065em]";

/** Background typography — sits BEHIND the canvas (the truck drives in front of it). */
export function JourneyBackdrop() {
  return (
    <div data-j-road="" aria-hidden="true" className="absolute inset-x-0 bottom-[24%] overflow-visible opacity-0 md:bottom-[21%]">
      <p className="w-max pl-[6vw] text-[22vw] leading-[0.8] font-extrabold tracking-[-0.07em] whitespace-nowrap text-[#ECECEC]">
        {JOURNEY_COPY.road}
      </p>
    </div>
  );
}

/** Foreground overlay — chapter indicator, headings, speed readout. */
export function JourneyOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="mx-auto max-w-[var(--max-w)] gutter-x pt-[calc(var(--header-h)+clamp(8px,2vh,28px))]">
        <div data-j-indicator="">
          <JourneyProgress />
        </div>
        <div
          className="relative mt-[clamp(14px,2.2vh,28px)] h-[2.2em] text-[clamp(40px,10.5vw,64px)] md:h-[2.1em] md:text-[clamp(64px,7vw,120px)]"
          aria-hidden="true"
        >
          {JOURNEY_COPY.headings.map((lines, i) =>
            lines ? (
              <p key={i} className={headingClass} data-j-heading={i}>
                {lines.map((l, k) => (
                  <Line key={l} attr={`data-j-h${i}-${k}`}>
                    {l}
                  </Line>
                ))}
              </p>
            ) : null,
          )}
          {/* Chapter 03: live speed from the truck's virtual velocity */}
          <p data-j-speed="" className="absolute left-0 top-0 flex items-baseline gap-[0.18em] font-extrabold tracking-[-0.06em] text-ink opacity-0">
            <span data-j-speed-value="" className="text-[clamp(40px,10.5vw,64px)] leading-[0.95] tabular-nums md:text-[clamp(64px,7vw,120px)]">
              00
            </span>
            <span className="text-[clamp(18px,3.4vw,22px)] font-extrabold tracking-[-0.02em] text-orange md:text-[clamp(22px,2.2vw,38px)]">KM/H</span>
          </p>
        </div>
      </div>
    </div>
  );
}
