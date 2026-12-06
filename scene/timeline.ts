/**
 * THE master timeline: one paused GSAP timeline, measured in "screens".
 * ScrollTrigger scrubs it, so scroll position → timeline time → numbers
 * in SceneState → applyState() places every object and the camera.
 *
 * Every visual is a pure function of these numbers, so the same scroll
 * position always gives the same picture, forwards or backwards.
 */
import gsap from "gsap";
import { BEATS, CONTAINER, TIMELINE_LENGTH, WORLD } from "./config";

export type SceneState = {
  t: number; // timeline time (drives the camera path)
  ship: number; // 0 → 1 along the voyage, 1 = moored
  trolleyZ: number; // quay crane trolley position along the boom
  spreaderY: number; // bottom of the spreader
  travel: number; // 0 → 1 during the trolley run (drives load sway)
  carrier: number; // who holds the box: 0 ship, 1 crane, 2 truck
  truck: number; // 0 → 1 along the truck route
};

export function initialState(): SceneState {
  return { t: 0, ship: 0, trolleyZ: 18, spreaderY: WORLD.parkY, travel: 0, carrier: 0, truck: 0 };
}

export function buildTimeline(state: SceneState) {
  const H = CONTAINER.height;
  const tl = gsap.timeline({ paused: true });
  const span = (a: number[]) => ({ at: a[0], dur: a[1] - a[0] });

  // Camera clock: linear, the camera path does its own easing
  tl.to(state, { t: TIMELINE_LENGTH, duration: TIMELINE_LENGTH, ease: "none" }, 0);

  // The ship is already under way at t=0 and slows as it berths
  tl.to(state, { ship: 1, duration: BEATS.shipDocked, ease: "sine.out" }, 0);

  // Handling: trolley out, spreader down, lock, lift
  const out = span(BEATS.trolleyOut);
  tl.to(state, { trolleyZ: WORLD.slot.z, duration: out.dur, ease: "power2.inOut" }, out.at);
  const down = span(BEATS.spreaderDown);
  tl.to(state, { spreaderY: WORLD.slot.bottomY + H, duration: down.dur, ease: "power2.out" }, down.at);
  tl.set(state, { carrier: 1 }, BEATS.locked);
  const lift = span(BEATS.lift);
  tl.to(state, { spreaderY: WORLD.liftY + H, duration: lift.dur, ease: "power2.inOut" }, lift.at);

  // Yard: trolley runs inland over the truck (load sways a little)
  const travel = span(BEATS.travel);
  tl.to(state, { trolleyZ: WORLD.truck.z, travel: 1, duration: travel.dur, ease: "power1.inOut" }, travel.at);

  // Road: lower onto the trailer, release, crane lifts away, truck goes
  const lower = span(BEATS.lower);
  tl.to(state, { spreaderY: WORLD.truck.deckY + H, duration: lower.dur, ease: "power2.out" }, lower.at);
  tl.set(state, { carrier: 2 }, BEATS.released);
  const up = span(BEATS.spreaderUp);
  tl.to(state, { spreaderY: WORLD.parkY, duration: up.dur, ease: "power1.in" }, up.at);
  const drive = span(BEATS.drive);
  tl.to(state, { truck: 1, duration: drive.dur, ease: "power1.in" }, drive.at);

  tl.set({}, {}, TIMELINE_LENGTH);
  return tl;
}
