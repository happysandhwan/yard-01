/**
 * Chapter indicator (01 / 05 …) + thin orange progress line.
 * Numbers swap through masks; the line fill is driven by the master timeline.
 */
export const JOURNEY_CHAPTER_COUNT = 5;

export default function JourneyProgress() {
  const nums = Array.from({ length: JOURNEY_CHAPTER_COUNT }, (_, i) => String(i + 1).padStart(2, "0"));
  return (
    <div className="flex items-center gap-5" aria-hidden="true">
      <span className="relative inline-flex h-[1.2em] overflow-hidden text-[15px] leading-[1.2] font-bold tracking-[0.01em] text-orange">
        {nums.map((n, i) => (
          <span key={n} data-j-num={i} className="absolute left-0 top-0 block">
            {n}
          </span>
        ))}
        <span className="invisible">00</span>
        <span className="ml-[0.4em]">/ {String(JOURNEY_CHAPTER_COUNT).padStart(2, "0")}</span>
      </span>
      <span className="relative block h-px w-[clamp(120px,22vw,320px)] bg-[#dedede]">
        <span data-j-line="" className="absolute inset-0 block origin-left scale-x-0 bg-orange" />
      </span>
    </div>
  );
}
