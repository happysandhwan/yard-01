/**
 * All Container Journey text: real DOM, layered around the transparent canvas.
 * The visible headings are presentational (aria-hidden); the section exposes
 * the same story to assistive tech through a visually hidden ordered list.
 */
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import JourneyProgress from "./JourneyProgress";

export const JOURNEY_COPY = {
  chapters: ["Ready to lift.", "From stack to truck.", "On the road."],
  road: ["ON THE", "ROAD"],
  handoff: "From port to door.",
  description: [
    "A reach stacker drives up to a container stack, extends its boom and locks its spreader onto the white Portline container.",
    "It lifts the container clear, reverses and turns, then lowers it onto a waiting truck's skeletal trailer and releases it.",
    "The loaded truck drives away to deliver the container by road.",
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

/** Background typography — sits BEHIND the canvas. */
export function JourneyBackdrop() {
  return (
    <div data-j-road="" aria-hidden="true" className="absolute inset-x-0 top-[34%] gutter-x opacity-0 md:top-[24%]">
      <p className="text-[clamp(88px,24vw,140px)] leading-[0.84] font-extrabold tracking-[-0.05em] whitespace-nowrap text-[#ededed] md:text-[clamp(160px,19vw,360px)]">
        {JOURNEY_COPY.road[0]}
        <br />
        {JOURNEY_COPY.road[1]}
      </p>
    </div>
  );
}

/** Foreground overlay — chapter indicator, headings, hand-off. */
export function JourneyOverlay({ ctaHref }: { ctaHref: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="mx-auto max-w-[var(--max-w)] gutter-x pt-[calc(var(--header-h)+clamp(8px,2vh,28px))]">
        <div data-j-indicator="">
          <JourneyProgress />
        </div>
        <div className="relative mt-[clamp(14px,2.2vh,28px)] h-[2.2em] text-[clamp(40px,10.5vw,64px)] md:h-[1.2em] md:text-[clamp(64px,7vw,120px)]" aria-hidden="true">
          <p className={headingClass}>
            <Line attr="data-j-h0">{JOURNEY_COPY.chapters[0]}</Line>
          </p>
          <p className={headingClass}>
            <Line attr="data-j-h1">{JOURNEY_COPY.chapters[1]}</Line>
          </p>
        </div>
      </div>

      {/* Hand-off: white on the risen dark ground */}
      <div className="absolute inset-x-0 bottom-[clamp(48px,12vh,140px)]">
        <div className="mx-auto flex max-w-[var(--max-w)] flex-wrap items-center gap-x-[clamp(16px,2vw,32px)] gap-y-4 gutter-x">
          <p
            aria-hidden="true"
            className="text-[clamp(44px,12vw,72px)] leading-[0.95] font-extrabold tracking-[-0.065em] text-white md:text-[clamp(72px,8.4vw,150px)]"
          >
            <Line attr="data-j-final">{JOURNEY_COPY.handoff}</Line>
          </p>
          <a
            href={ctaHref}
            data-j-cta=""
            aria-label="Discover our road transport service"
            className="group pointer-events-auto inline-grid size-[clamp(64px,6.4vw,104px)] shrink-0 place-items-center rounded-full bg-orange text-white transition-[background-color] duration-300 hover:bg-rust focus-visible:outline-white"
          >
            <ArrowUpRight
              aria-hidden="true"
              strokeWidth={1.4}
              className="size-[42%] transition-transform duration-500 ease-out-expo group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </a>
        </div>
      </div>
    </div>
  );
}
