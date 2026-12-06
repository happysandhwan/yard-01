/**
 * Container Journey — deterministic scene controller.
 *
 * computeJourneyState(p) maps scroll progress (0…1) to every transform in the
 * scene. It is a pure function of p: no history, no callbacks, so the scene
 * can be rebuilt exactly at any scroll position (fast scroll, reverse, reload
 * mid-section, resize, back/forward navigation).
 *
 * Mechanics are solved, not keyframed:
 *  - boom angle + extension come from inverse kinematics on the boom head;
 *  - the lift cylinder length comes from its two pin positions;
 *  - wheel spin = signed distance travelled / tyre radius;
 *  - the container is owned by stack → spreader → trailer, and each hand-over
 *    happens at a pose where both owners put it in the same place.
 */
import { CAMERA_KEYS, CONTAINER, HANDOVER, MOMENTS, ORBIT_SWING_DEG, STACKER, TRUCK } from "./journeyConfig";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Local 0…1 progress inside [a, b]. */
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number) => 1 - (1 - t) ** 2.4;
export const easeIn = (t: number) => t ** 2.2;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const DEG = Math.PI / 180;
const HALF_H = CONTAINER.height / 2;
/** Boom head height when the container top is at `top`. */
const headY = (top: number) => top + STACKER.spreaderHalfH + STACKER.headDrop;

const STACK_TOP = CONTAINER.height * 2; // white box sits on the navy one
const DECK_TOP = TRUCK.deckY + CONTAINER.height;
const CARRY_TOP = 7.2; // container bottom ≈ 4.6 m: clears the truck cab (3.95 m)
const SPREADER_PARK_TOP = 5.5;

export type Vec2 = { x: number; y: number };

export type StackerState = {
  x: number;
  z: number;
  yaw: number; // radians, rotation about Y (0 = facing +X)
  wheelSpinFront: number;
  wheelSpinRear: number;
  rearSteer: number;
  boomAngle: number; // radians above horizontal
  boomLength: number; // heel pin → head pin
  head: Vec2; // head pin, local
  cylBase: Vec2;
  cylMount: Vec2;
  cylLength: number;
  spreaderLocked: boolean;
};

export type JourneyState = {
  p: number;
  stacker: StackerState;
  container: { x: number; y: number; z: number; yaw: number; owner: "stack" | "spreader" | "truck" };
  truck: { x: number; z: number; wheelSpin: number; visible: boolean };
  camera: { x: number; z: number; w: number; h: number; yaw: number };
};

/* ── Reach stacker path ───────────────────────────────────── */

const ARC_LEN = (Math.PI / 2) * HANDOVER.arcRadius;
const ARRIVE_DIST = HANDOVER.stopX - HANDOVER.approachFromX;

/** Root pose + signed odometer along the machine's own heading. */
function stackerPath(p: number) {
  const { stopX, approachFromX, reverseStraight, arcRadius: R, straightAfterArc } = HANDOVER;

  // 1 · drive in (starts moving on the first scroll tick)
  const a = easeOut(seg(p, 0, 0.15));
  let x = lerp(approachFromX, stopX, a);
  let z = 0;
  let yaw = 0;
  let odo = ARRIVE_DIST * a;
  let steer = 0;

  // 2 · straight reverse, clear of the stack
  const r1 = easeInOut(seg(p, MOMENTS.liftDone, MOMENTS.reverseDone));
  x -= reverseStraight * r1;
  odo -= reverseStraight * r1;

  // 3 · reverse-turn (rear-wheel steer) 90° then straight back, behind the stack
  const total = ARC_LEN + straightAfterArc;
  const d = total * easeInOut(seg(p, 0.45, 0.6));
  const arcD = Math.min(d, ARC_LEN);
  if (d > 0) {
    const t = arcD / R; // 0 … π/2
    const cx = stopX - reverseStraight;
    x = cx - R * Math.sin(t);
    z = -R + R * Math.cos(t);
    yaw = -t;
    steer = Math.sin((arcD / ARC_LEN) * Math.PI) * Math.atan(STACKER.wheelbase / R);
    const s = Math.max(0, d - ARC_LEN);
    z -= s;
    odo -= d;
  }

  // 4 · after releasing the box, back away from the truck
  const r3 = easeInOut(seg(p, 0.805, MOMENTS.stackerAway));
  z -= 10 * r3;
  odo -= 10 * r3;

  return { x, z, yaw, odo, steer };
}

/* ── Boom: head target → inverse kinematics ──────────────── */

function headTarget(p: number): Vec2 {
  const f = STACKER.carryForward;
  const { pivot, startPose } = STACKER;
  const start = {
    x: pivot.x + startPose.length * Math.cos(startPose.angleDeg * DEG),
    y: pivot.y + startPose.length * Math.sin(startPose.angleDeg * DEG),
  };
  const hover = { x: f, y: headY(STACK_TOP) + 1.0 };
  const contact = { x: f, y: headY(STACK_TOP) };

  if (p < 0.15) return start;
  if (p < 0.23) {
    const t = easeInOut(seg(p, 0.15, 0.23));
    return { x: lerp(start.x, hover.x, t), y: lerp(start.y, hover.y, t) };
  }
  if (p < MOMENTS.spreaderContact) {
    const t = easeInOut(seg(p, 0.23, MOMENTS.spreaderContact));
    return { x: f, y: lerp(hover.y, contact.y, t) };
  }
  // lock (0.27–0.30), then lift clear
  let y = lerp(contact.y, headY(CARRY_TOP), easeInOut(seg(p, 0.3, MOMENTS.liftDone)));
  // set down on the trailer
  y = lerp(y, headY(DECK_TOP), easeInOut(seg(p, MOMENTS.truckStop, MOMENTS.setDown)));
  // unlock, then raise the empty spreader
  y = lerp(y, headY(SPREADER_PARK_TOP), easeInOut(seg(p, 0.8, MOMENTS.spreaderUp)));
  return { x: f, y };
}

function solveBoom(head: Vec2) {
  const { pivot, cylBase, cylMount, cylMountDrop, boomMinLen, boomMaxLen } = STACKER;
  const dx = head.x - pivot.x;
  const dy = head.y - pivot.y;
  const length = Math.min(boomMaxLen, Math.max(boomMinLen, Math.hypot(dx, dy)));
  const angle = Math.atan2(dy, dx);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const mount = {
    x: pivot.x + cylMount * c + cylMountDrop * s,
    y: pivot.y + cylMount * s - cylMountDrop * c,
  };
  return {
    angle,
    length,
    head: { x: pivot.x + length * c, y: pivot.y + length * s },
    cylBase: { ...cylBase },
    cylMount: mount,
    cylLength: Math.hypot(mount.x - cylBase.x, mount.y - cylBase.y),
  };
}

/* ── Truck ───────────────────────────────────────────────── */

const TRUCK_LANE_Z = (() => {
  // the container centre after the turn: root z + carryForward (machine faces +Z)
  const end = stackerPath(0.6);
  return end.z + STACKER.carryForward;
})();
const TRUCK_STOP_X = stackerPath(0.6).x;
const TRUCK_START_X = TRUCK_STOP_X - 44;
const TRUCK_EXIT_X = TRUCK_STOP_X + 32;

function truckState(p: number) {
  const arrive = easeOut(seg(p, 0.6, MOMENTS.truckStop));
  const leave = easeIn(seg(p, 0.84, 1));
  const x = lerp(TRUCK_START_X, TRUCK_STOP_X, arrive) + (TRUCK_EXIT_X - TRUCK_STOP_X) * leave;
  return { x, z: TRUCK_LANE_Z, wheelSpin: -(x - TRUCK_START_X) / TRUCK.wheelR, visible: p > 0.58 };
}

/* ── Camera ──────────────────────────────────────────────── */

/** Chapter 03 tracking shot: the camera follows the departing truck, then holds so it drives out of frame. */
const TRACK_FOLLOW = 0.3;
const TRACK_HOLD = 0.93;

function cameraState(p: number) {
  let i = 0;
  while (i < CAMERA_KEYS.length - 2 && p > CAMERA_KEYS[i + 1].p) i++;
  const a = CAMERA_KEYS[i];
  const b = CAMERA_KEYS[i + 1];
  const t = easeInOut(seg(p, a.p, b.p));
  const swing = Math.sin(seg(p, 0.45, 0.6) * Math.PI) * ORBIT_SWING_DEG * DEG;
  return {
    x: lerp(a.x, b.x, t) + (truckState(Math.min(p, TRACK_HOLD)).x - TRUCK_STOP_X) * TRACK_FOLLOW * (p > 0.84 ? 1 : 0),
    z: lerp(a.z, b.z, t),
    w: lerp(a.w, b.w, t),
    h: lerp(a.h, b.h, t),
    yaw: lerp(a.yaw, b.yaw, t) * DEG + swing,
  };
}

/* ── Master ──────────────────────────────────────────────── */

export function computeJourneyState(progress: number): JourneyState {
  const p = clamp01(progress);
  const path = stackerPath(p);
  const boom = solveBoom(headTarget(p));

  const stacker: StackerState = {
    x: path.x,
    z: path.z,
    yaw: path.yaw,
    wheelSpinFront: -path.odo / STACKER.frontWheelR,
    wheelSpinRear: -path.odo / STACKER.rearWheelR,
    rearSteer: path.steer,
    boomAngle: boom.angle,
    boomLength: boom.length,
    head: boom.head,
    cylBase: boom.cylBase,
    cylMount: boom.cylMount,
    cylLength: boom.cylLength,
    spreaderLocked: p >= MOMENTS.lockOn && p < MOMENTS.release,
  };

  const truck = truckState(p);

  let container: JourneyState["container"];
  if (p < MOMENTS.lockOn) {
    container = { x: 0, y: CONTAINER.height + HALF_H, z: 0, yaw: -Math.PI / 2, owner: "stack" };
  } else if (p < MOMENTS.release) {
    // rigidly under the spreader: local (carryForward, headY − drop − half height)
    const ly = boom.head.y - STACKER.headDrop - STACKER.spreaderHalfH - HALF_H;
    const lx = boom.head.x;
    const c = Math.cos(path.yaw);
    const s = Math.sin(path.yaw);
    container = {
      x: path.x + lx * c,
      y: ly,
      z: path.z - lx * s,
      yaw: path.yaw - Math.PI / 2,
      owner: "spreader",
    };
  } else {
    container = { x: truck.x, y: TRUCK.deckY + HALF_H, z: truck.z, yaw: -Math.PI, owner: "truck" };
  }

  return { p, stacker, container, truck, camera: cameraState(p) };
}

/** Constants the scene needs for static placement. */
export const JOURNEY_LAYOUT = { truckLaneZ: TRUCK_LANE_Z, truckStopX: TRUCK_STOP_X } as const;
