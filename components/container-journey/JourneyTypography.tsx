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
  container: "PLTU 401258 7",
  /** Oversized numerals behind the machinery (chapter 03 uses the road line, 05 is inside the box). */
  numerals: ["01", "02", null, "04", null] as (string | null)[],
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
  "absolute left-0 top-0 text-[clamp(40px,11vw,64px)] leading-[0.92] font-semibold tracking-[-0.05em] text-ink md:text-[clamp(64px,7.2vw,132px)] md:tracking-[-0.052em] [text-shadow:0_0_6px_rgb(242_241_237/0.9),0_0_26px_rgb(242_241_237/0.85)]";

/** Background typography — sits BEHIND the canvas (the machinery moves in front of it). */
export function JourneyBackdrop() {
  return (
    <>
      {JOURNEY_COPY.numerals.map((n, i) =>
        n ? (
          <p
            key={n}
            data-j-big={i}
            aria-hidden="true"
            className="absolute bottom-[14%] right-[var(--gutter)] overflow-hidden pt-[0.04em] text-[clamp(220px,58vw,420px)] leading-[0.76] font-semibold tracking-[-0.07em] text-bone md:bottom-[9%] md:text-[clamp(320px,38vw,720px)]"
          >
            <span data-j-big-in="" className="block">
              {n}
            </span>
          </p>
        ) : null,
      )}
      <div data-j-road="" aria-hidden="true" className="absolute inset-x-0 bottom-[24%] overflow-visible opacity-0 md:bottom-[21%]">
        <p className="w-max pl-[6vw] text-[22vw] leading-[0.8] font-semibold tracking-[-0.065em] whitespace-nowrap text-bone">
          {JOURNEY_COPY.road}
        </p>
      </div>
    </>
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
          <p data-j-speed="" className="absolute left-0 top-0 flex items-baseline gap-[0.22em] font-semibold tracking-[-0.05em] text-ink opacity-0">
            <span data-j-speed-value="" className="text-[clamp(40px,11vw,64px)] leading-[0.92] tabular-nums md:text-[clamp(64px,7.2vw,132px)]">
              00
            </span>
            <span className="font-mono text-[clamp(12px,3vw,14px)] font-medium tracking-[0.06em] text-orange md:text-[clamp(13px,1vw,16px)]">KM/H</span>
          </p>
        </div>
      </div>
    </div>
  );
}
