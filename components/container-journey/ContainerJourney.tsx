"use client";

/**
 * Container Journey — one pinned, scroll-scrubbed 3D scene between
 * "Built for scale." and the road-transport section.
 *
 * Layers (back → front):
 *   white stage · "ON THE ROAD" backdrop · dark hand-off ground ·
 *   transparent WebGL canvas · chapter indicator + headings + hand-off CTA
 *
 * The canvas is lazy: it mounts only when the section is near the viewport,
 * so the homepage hero never waits for it. Reduced motion / no WebGL get a
 * static, accessible alternative instead of a pinned animation.
 */
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { JOURNEY_MODELS } from "@/lib/journeyConfig";
import { useJourneyTimeline } from "@/hooks/useJourneyTimeline";
import JourneyFallback from "./JourneyFallback";
import { JOURNEY_COPY, JourneyBackdrop, JourneyOverlay } from "./JourneyTypography";
import type { ModelAvailability } from "./JourneyScene";

const JourneyScene = dynamic(() => import("./JourneyScene"), { ssr: false });

type Mode = "pending" | "animated" | "static";

let webglCache: boolean | null = null;
function hasWebGL() {
  if (webglCache !== null) return webglCache;
  try {
    const c = document.createElement("canvas");
    webglCache = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

/* Client capabilities as an external store: "pending" on the server, the real
   answer on the client, and live if the user toggles reduced motion. */
const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeMotion(cb: () => void) {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const readMode = (): Mode => (!matchMedia(REDUCED).matches && hasWebGL() ? "animated" : "static");
const readLowPower = () => {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
};
const noopSubscribe = () => () => {};

async function readManifest(): Promise<ModelAvailability> {
  try {
    const r = await fetch(JOURNEY_MODELS.manifest, { cache: "no-cache" });
    const m = (await r.json()) as Partial<ModelAvailability>;
    return { reachStacker: m.reachStacker === true, truck: m.truck === true };
  } catch {
    return { reachStacker: false, truck: false };
  }
}

export default function ContainerJourney() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const invalidateRef = useRef<(() => void) | null>(null);
  const mode = useSyncExternalStore<Mode>(subscribeMotion, readMode, () => "pending");
  const lowPower = useSyncExternalStore(noopSubscribe, readLowPower, () => false);
  const [near, setNear] = useState(false);
  const [models, setModels] = useState<ModelAvailability | null>(null);
  const [standIns, setStandIns] = useState<string[]>([]);

  // Which models exist (stand-ins are used for any that do not)
  useEffect(() => {
    if (!hasWebGL()) return;
    let live = true;
    readManifest().then((m) => live && setModels(m));
    return () => {
      live = false;
    };
  }, []);

  // Mount the WebGL scene only when the section is getting close
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "150% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near, mode]);

  useJourneyTimeline(sectionRef, { progressRef, invalidateRef, enabled: mode === "animated" });

  const scene =
    near && models ? (
      <JourneyScene progressRef={progressRef} invalidateRef={invalidateRef} models={models} lowPower={lowPower} onStandIns={setStandIns} />
    ) : null;

  if (mode === "static") {
    const stillRef = { current: 0.86 };
    return (
      <section ref={sectionRef} id="journey" aria-labelledby="journey-title" className="relative z-10 bg-white">
        <h2 id="journey-title" className="sr-only">
          The container journey
        </h2>
        <JourneyFallback
          still={near && models ? <JourneyScene progressRef={stillRef} models={models} lowPower onStandIns={setStandIns} /> : null}
        />
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="journey"
      aria-labelledby="journey-title"
      className="relative z-10 h-[100svh] min-h-[560px] overflow-hidden bg-white"
    >
      <h2 id="journey-title" className="sr-only">
        The container journey
      </h2>
      <ol className="sr-only">
        {JOURNEY_COPY.chapters.map((c, i) => (
          <li key={c}>
            {c} {JOURNEY_COPY.description[i]}
          </li>
        ))}
        <li>{JOURNEY_COPY.handoff}</li>
      </ol>

      <JourneyBackdrop />
      <div data-j-band="" aria-hidden="true" className="absolute inset-0 z-[5] bg-[#111111] [transform:translateY(100%)]" />
      <div data-j-canvas="" className="absolute inset-0 z-10">{scene}</div>
      <JourneyOverlay ctaHref="#transport" />

      {process.env.NODE_ENV !== "production" && standIns.length > 0 ? (
        <p className="absolute bottom-3 right-3 z-30 rounded bg-ink/80 px-2.5 py-1 font-mono text-[11px] text-white">
          Stand-in models: {standIns.join(", ")} — add GLBs in /public/models
        </p>
      ) : null}
    </section>
  );
}
