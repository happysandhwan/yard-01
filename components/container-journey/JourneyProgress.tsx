/**
 * Chapter readout: (04) Journey · 01 / 05 · hairline progress · chapter name.
 * Numbers and names swap through masks; the line fill is driven by the
 * master timeline ([data-j-num], [data-j-line]).
 */
import { JOURNEY_COPY } from "./JourneyTypography";

export const JOURNEY_CHAPTER_COUNT = 5;

export default function JourneyProgress() {
  const nums = Array.from({ length: JOURNEY_CHAPTER_COUNT }, (_, i) => String(i + 1).padStart(2, "0"));
  return (
    <div className="flex items-center gap-4 font-mono text-[11px] font-medium tracking-[0.06em] uppercase" aria-hidden="true">
      <span className="hidden items-center gap-2.5 md:flex">
        <span className="slashes text-orange" />
        <span className="text-muted">(04)</span>
        <span className="text-ink">Journey</span>
      </span>
      <span className="relative inline-flex h-[1.35em] overflow-hidden leading-[1.35] text-orange">
        {nums.map((n, i) => (
          <span key={n} data-j-num={i} className="absolute left-0 top-0 block">
            {n}
          </span>
        ))}
        <span className="invisible">00</span>
        <span className="ml-[0.5em] text-muted">/ {String(JOURNEY_CHAPTER_COUNT).padStart(2, "0")}</span>
      </span>
      <span className="relative block h-px w-[clamp(72px,16vw,260px)] bg-ink/15">
        <span data-j-line="" className="absolute inset-0 block origin-left scale-x-0 bg-orange" />
      </span>
      <span className="text-muted max-md:hidden">{JOURNEY_COPY.container}</span>
    </div>
  );
}
