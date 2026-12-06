"use client";

/**
 * 04 — Infrastructure ("Network"). A tall top-down drone photograph of a
 * container terminal travels through a cropped viewport: the dark central
 * road stays locked to the centre while the yard streams past underneath,
 * like a drone flying forward along it. White type sits in the road corridor.
 */
import { useRef } from "react";
import CinematicMedia from "@/components/portline/animation/CinematicMedia";
import TextReveal from "@/components/portline/animation/TextReveal";
import { INFRASTRUCTURE } from "@/data/content";
import { useNear } from "@/hooks/useNear";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { enterTrigger, gsap, revealLines } from "@/lib/animations";

export default function InfrastructureSection() {
  const ref = useRef<HTMLElement>(null);
  // The photo layer starts translated up over the sections above, so native
  // lazy loading would fetch it with the first screen: wait for the section itself.
  const near = useNear(ref);

  useScrollAnimation(ref, ({ desktop }, root) => {
    const q = gsap.utils.selector(root);
    const flight = root.querySelector<HTMLElement>("[data-flight]");
    if (!flight) return;

    // How far the photo can travel without exposing its edges
    const travel = () => Math.max(0, flight.offsetHeight - root.offsetHeight);

    gsap.fromTo(
      flight,
      { y: () => -travel() * 0.78, scale: 1.06 },
      {
        y: () => -travel() * (desktop ? 0.22 : 0.3),
        scale: 1,
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
      },
    );

    // Heading: masked reveal on arrival, fades as the next section approaches
    gsap.timeline({ scrollTrigger: enterTrigger(root, "top 45%") }).add(revealLines(q("[data-reveal-line]"), { stagger: 0.12 }));
    gsap.fromTo(
      q("[data-infra-copy]"),
      { opacity: 1, yPercent: 0 },
      {
        opacity: 0,
        yPercent: -18,
        ease: "none",
        scrollTrigger: { trigger: root, start: "bottom 70%", end: "bottom 15%", scrub: 0.5 },
      },
    );
  });

  return (
    <section
      ref={ref}
      id="network"
      aria-labelledby="network-title"
      className="relative z-10 h-[100svh] min-h-[640px] overflow-hidden bg-[#2b2d30]"
    >
      {/* Taller-than-viewport photo, centred on the road */}
      <div
        data-flight=""
        className="absolute left-1/2 top-0 aspect-[2624/3936] w-[330vw] -translate-x-1/2 origin-[50%_50%] md:w-[max(140vw,150vh)]"
      >
        <div className="absolute inset-0">
          {near ? <CinematicMedia {...INFRASTRUCTURE.media} sizes="(min-width: 768px) 150vw, 330vw" quality={82} /> : null}
        </div>
      </div>

      <div className="relative z-10 grid h-full place-items-center">
        <div data-infra-copy="" className="text-center">
          <TextReveal
            id="network-title"
            className="text-[clamp(56px,15vw,80px)] leading-[0.88] font-extrabold tracking-[-0.065em] text-white [text-shadow:0_2px_28px_rgb(0_0_0/0.35)] md:text-[clamp(72px,7.2vw,132px)]"
            lines={INFRASTRUCTURE.lines}
          />
        </div>
      </div>
    </section>
  );
}
