/**
 * Chapter indicator (01 / 03 …) + thin orange progress line.
 * Numbers swap through masks; the line fill is driven by the master timeline.
 */
export default function JourneyProgress() {
  return (
    <div className="flex items-center gap-5" aria-hidden="true">
      <span className="relative inline-flex h-[1.2em] overflow-hidden text-[15px] leading-[1.2] font-bold tracking-[0.01em] text-orange">
        {["01", "02", "03"].map((n, i) => (
          <span key={n} data-j-num={i} className="absolute left-0 top-0 block">
            {n}
          </span>
        ))}
        <span className="invisible">00</span>
        <span className="ml-[0.4em]">/ 03</span>
      </span>
      <span className="relative block h-px w-[clamp(120px,22vw,320px)] bg-[#dedede]">
        <span data-j-line="" className="absolute inset-0 block origin-left scale-x-0 bg-orange" />
      </span>
    </div>
  );
}
