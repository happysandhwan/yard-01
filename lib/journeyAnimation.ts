/**
 * Container Journey — deterministic scene controller.
 *
 * computeJourneyState(p) maps scroll progress (0…1) to every transform in the
 * scene. It is a pure function of p: no history, no callbacks, so the scene
 * can be rebuilt exactly at any scroll position (fast scroll, reverse, reload
 * mid-section, resize, back/forward navigation). The only precomputation is
 * the truck route table, built once from constants at module load.
 *
 * Mechanics are solved, not keyframed:
 *  - boom angle + extension come from inverse kinematics on the boom head;
 *  - the lift cylinder length comes from its two pin positions;
 *  - wheel spin = signed distance travelled / tyre radius;
 *  - the truck follows a curvature-continuous trailer path; the tractor's
 *    articulation is atan(kingpin→axle · curvature) and its steering comes
 *    from the kingpin path curvature (exact single-trailer kinematics);
 *  - the container is owned by stack → spreader → trailer, and each hand-over
 *    happens at a pose where both owners put it in the same place.
 *
 * Chapters 01–02 run the original yard choreography on its own clock (q):
 *   p 0 → .22  ⇢  q 0 → .45   (arrive, align, lock, lift, back off)
 *   p .22 → .45 ⇢ q .45 → .86 (turn, truck reverses in, set down, release, exit)
 */
import { CAMERA_KEYS, CHAPTERS, CONTAINER, DOORS, FRAMING, HANDOVER, MOMENTS, ORBIT_SWING_DEG, ROUTE, STACKER, TRUCK, type Framing } from "./journeyConfig";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Local 0…1 progress inside [a, b]. */
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number) => 1 - (1 - t) ** 2.4;
export const easeIn = (t: number) => t ** 2.2;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const sine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

const DEG = Math.PI / 180;
const HALF_H = CONTAINER.height / 2;
/** Boom head height when the container top is at `top`. */
const headY = (top: number) => top + STACKER.spreaderHalfH + STACKER.headDrop;

const STACK_TOP = CONTAINER.height * 2; // white box sits on the navy one
const DECK_TOP = TRUCK.deckY + CONTAINER.height;
const CARRY_TOP = 7.2; // container bottom ≈ 4.6 m: clears the truck cab (3.95 m)
const SPREADER_PARK_TOP = 5.5;
const TRAVEL_TOP = 2.6; // boom horizontal: spreader drops behind the loaded truck

/* ── Master clock → yard clock ───────────────────────────── */

const [C1, C2, C3, C4, C5] = CHAPTERS;
const Q_LIFT_END = 0.45;
const Q_LOAD_END = MOMENTS.stackerAway; // 0.86

/** Chapters 01–02 replay the original (validated) yard choreography. */
export function yardClock(p: number) {
  if (p <= C1.end) return lerp(0, Q_LIFT_END, p / C1.end);
  if (p <= C2.end) return lerp(Q_LIFT_END, Q_LOAD_END, (p - C2.start) / (C2.end - C2.start));
  return Q_LOAD_END;
}
/** Inverse of yardClock inside chapters 01–02. */
export function masterFromYard(q: number) {
  if (q <= Q_LIFT_END) return (q / Q_LIFT_END) * C1.end;
  return C2.start + ((q - Q_LIFT_END) / (Q_LOAD_END - Q_LIFT_END)) * (C2.end - C2.start);
}

export type Vec2 = { x: number; y: number };
export type Vec3 = { x: number; y: number; z: number };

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

export type TruckState = {
  x: number; // trailer frame origin = container centre on the ground
  z: number;
  yaw: number; // trailer heading
  articulation: number; // tractor yaw relative to the trailer (about the kingpin)
  steer: number; // front-wheel steering angle
  spinTrailer: number;
  spinTractor: number;
  visible: boolean;
};

export type ContainerState = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  owner: "stack" | "spreader" | "truck";
  /** ISO state machine, derived from progress. */
  phase: "STACKED" | "ATTACHED_TO_SPREADER" | "LIFTED" | "ABOVE_TRAILER" | "ATTACHED_TO_TRUCK" | "AT_DESTINATION" | "DOORS_OPEN";
  handles: number; // 0…1 locking handles released
  doorLeft: number; // radians, opening angle
  doorRight: number;
};

export type JourneyState = {
  p: number;
  q: number;
  chapter: number; // 0…4
  stacker: StackerState;
  stackerVisible: boolean;
  container: ContainerState;
  truck: TruckState;
  /** Legacy horizontal framing (chapters 01–03) — solved per aspect in solveCamera. */
  legacy: { x: number; z: number; w: number; h: number; yaw: number };
  speedKmh: number;
  roadMarkings: number; // opacity 0…1
  warehouseVisible: boolean;
};

/* ── Reach stacker path (yard clock) ─────────────────────── */

const ARC_LEN = (Math.PI / 2) * HANDOVER.arcRadius;
const ARRIVE_DIST = HANDOVER.stopX - HANDOVER.approachFromX;

/** Root pose + signed odometer along the machine's own heading. */
function stackerPath(q: number) {
  const { stopX, approachFromX, reverseStraight, arcRadius: R, straightAfterArc } = HANDOVER;

  // 1 · drive in (starts moving on the first scroll tick)
  const a = easeOut(seg(q, 0, 0.15));
  let x = lerp(approachFromX, stopX, a);
  let z = 0;
  let yaw = 0;
  let odo = ARRIVE_DIST * a;
  let steer = 0;

  // 2 · straight reverse, clear of the stack
  const r1 = easeInOut(seg(q, MOMENTS.liftDone, MOMENTS.reverseDone));
  x -= reverseStraight * r1;
  odo -= reverseStraight * r1;

  // 3 · reverse-turn (rear-wheel steer) 90° then straight back, behind the stack
  const total = ARC_LEN + straightAfterArc;
  const d = total * easeInOut(seg(q, 0.45, 0.6));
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
  const r3 = easeInOut(seg(q, 0.805, MOMENTS.stackerAway));
  z -= 10 * r3;
  odo -= 10 * r3;

  return { x, z, yaw, odo, steer };
}

/* ── Boom: head target → inverse kinematics ──────────────── */

function headTarget(q: number): Vec2 {
  const f = STACKER.carryForward;
  const { pivot, startPose } = STACKER;
  const start = {
    x: pivot.x + startPose.length * Math.cos(startPose.angleDeg * DEG),
    y: pivot.y + startPose.length * Math.sin(startPose.angleDeg * DEG),
  };
  const hover = { x: f, y: headY(STACK_TOP) + 1.0 };
  const contact = { x: f, y: headY(STACK_TOP) };

  if (q < 0.15) return start;
  if (q < 0.23) {
    const t = easeInOut(seg(q, 0.15, 0.23));
    return { x: lerp(start.x, hover.x, t), y: lerp(start.y, hover.y, t) };
  }
  if (q < MOMENTS.spreaderContact) {
    const t = easeInOut(seg(q, 0.23, MOMENTS.spreaderContact));
    return { x: f, y: lerp(hover.y, contact.y, t) };
  }
  // lock (0.27–0.30), then lift clear
  let y = lerp(contact.y, headY(CARRY_TOP), easeInOut(seg(q, 0.3, MOMENTS.liftDone)));
  // set down on the trailer
  y = lerp(y, headY(DECK_TOP), easeInOut(seg(q, MOMENTS.truckStop, MOMENTS.setDown)));
  // unlock, then raise the empty spreader
  y = lerp(y, headY(SPREADER_PARK_TOP), easeInOut(seg(q, 0.8, MOMENTS.spreaderUp)));
  // once clear of the trailer, lower the boom to travel position while backing away
  y = lerp(y, headY(TRAVEL_TOP), easeInOut(seg(q, 0.835, MOMENTS.stackerAway)));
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

/* ── Truck: route table (trailer-axle path, curvature continuous) ── */

const TRUCK_LANE_Z = (() => {
  // the container centre after the turn: root z + carryForward (machine faces +Z)
  const end = stackerPath(0.6);
  return end.z + STACKER.carryForward;
})();
const TRUCK_STOP_X = stackerPath(0.6).x;
const APPROACH = 44; // the truck reverses in from the right over this distance

const AXLE_X = TRUCK.trailerAxles[1]; // trailer reference axle (truck local x)
const LT = TRUCK.kingpinX - AXLE_X; // kingpin → reference axle
const LW = TRUCK.tractorAxles[1] - TRUCK.tractorAxles[0]; // tractor wheelbase
const MAX_STEER = 38 * DEG;

/** Unit heading in the ground plane: yaw 0 = +X, positive = turn left (toward −Z). */
const fwd = (yaw: number) => ({ x: Math.cos(yaw), z: -Math.sin(yaw) });

type RouteSeg = { dir: 1 | -1; len: number; c: number };
const ROUTE_SEGS: RouteSeg[] = (() => {
  const curve = (dir: 1 | -1, len: number, turnDeg: number): RouteSeg => ({ dir, len, c: (dir * turnDeg * DEG * Math.PI) / (2 * len) });
  return [
    { dir: 1, len: ROUTE.roadLength, c: 0 },
    curve(1, ROUTE.pullForward.length, ROUTE.pullForward.turnDeg),
    curve(-1, ROUTE.reverseArc.length, ROUTE.reverseArc.turnDeg),
    { dir: -1, len: ROUTE.reverseStraight, c: 0 },
  ];
})();
const FWD_DIST = ROUTE.roadLength + ROUTE.pullForward.length;
const REV_DIST = ROUTE.reverseArc.length + ROUTE.reverseStraight;

const STEP = 0.02;
const TABLE = (() => {
  const n = Math.round((FWD_DIST + REV_DIST) / STEP) + 1;
  const t = {
    n,
    x: new Float64Array(n), // container centre (truck origin)
    z: new Float64Array(n),
    yaw: new Float64Array(n),
    art: new Float64Array(n),
    sT: new Float64Array(n), // signed trailer-axle travel
    sK: new Float64Array(n), // signed kingpin travel
    steer: new Float64Array(n),
    seg: new Uint8Array(n),
  };
  let ax = TRUCK_STOP_X + AXLE_X;
  let az = TRUCK_LANE_Z;
  let th = 0;
  let sT = 0;
  let i = 0;
  const kx = new Float64Array(n);
  const kz = new Float64Array(n);
  const thK = new Float64Array(n);
  const record = (kap: number, si: number) => {
    const f = fwd(th);
    t.x[i] = ax - AXLE_X * f.x;
    t.z[i] = az - AXLE_X * f.z;
    t.yaw[i] = th;
    t.art[i] = Math.atan(LT * kap);
    t.sT[i] = sT;
    t.seg[i] = si;
    kx[i] = ax + LT * f.x;
    kz[i] = az + LT * f.z;
    thK[i] = th + t.art[i];
    i++;
  };
  record(0, 0);
  ROUTE_SEGS.forEach((s, si) => {
    const steps = Math.round(s.len / STEP);
    const h = s.len / steps;
    const kap = (u: number) => s.c * Math.sin((Math.PI * u) / s.len);
    for (let k = 0; k < steps && i < n; k++) {
      const um = (k + 0.5) * h;
      const thm = th + s.dir * h * kap(um) * 0.5;
      const f = fwd(thm);
      ax += s.dir * h * f.x;
      az += s.dir * h * f.z;
      th += s.dir * h * kap(um);
      sT += s.dir * h;
      record(kap((k + 1) * h), si);
    }
  });
  t.n = i;
  // kingpin travel + tractor steering from the kingpin path curvature
  for (let j = 1; j < i; j++) {
    const dir = ROUTE_SEGS[t.seg[j]].dir;
    t.sK[j] = t.sK[j - 1] + dir * Math.hypot(kx[j] - kx[j - 1], kz[j] - kz[j - 1]);
  }
  for (let j = 0; j < i; j++) {
    const a = j > 0 && t.seg[j - 1] === t.seg[j] ? j - 1 : j;
    const b = j < i - 1 && t.seg[j + 1] === t.seg[j] ? j + 1 : j;
    const ds = t.sK[b] - t.sK[a];
    const kk = Math.abs(ds) > 1e-6 ? (thK[b] - thK[a]) / ds : 0;
    t.steer[j] = Math.max(-MAX_STEER, Math.min(MAX_STEER, Math.atan(LW * kk)));
  }
  return t;
})();

function sampleRoute(lam: number) {
  const f = Math.max(0, Math.min(TABLE.n - 1, lam / STEP));
  const i = Math.min(TABLE.n - 2, Math.floor(f));
  const u = f - i;
  const L = (a: Float64Array) => a[i] + (a[i + 1] - a[i]) * u;
  return { x: L(TABLE.x), z: L(TABLE.z), yaw: L(TABLE.yaw), art: L(TABLE.art), sT: L(TABLE.sT), sK: L(TABLE.sK), steer: L(TABLE.steer) };
}

/** Velocity profile of the forward run (normalised: cruise = 1). */
const FWD_SPAN = ROUTE.forward[1] - ROUTE.forward[0];
const RAMP_UP = ROUTE.accel / FWD_SPAN;
const RAMP_DN = ROUTE.decel / FWD_SPAN;
// eases in, then brakes at a constant rate (linear ramp down) into the stop
const vShape = (t: number) => (t < RAMP_UP ? sine(t / RAMP_UP) : t > 1 - RAMP_DN ? (1 - t) / RAMP_DN : 1);
const V_TABLE = (() => {
  const n = 2000;
  const s = new Float64Array(n + 1);
  for (let k = 1; k <= n; k++) s[k] = s[k - 1] + vShape((k - 0.5) / n) / n;
  return { n, s, total: s[n] };
})();
function fwdTravel(t: number) {
  const f = clamp01(t) * V_TABLE.n;
  const i = Math.min(V_TABLE.n - 1, Math.floor(f));
  return (V_TABLE.s[i] + (V_TABLE.s[i + 1] - V_TABLE.s[i]) * (f - i)) / V_TABLE.total;
}

const LAM_CUSP = FWD_DIST;
const STEER_FWD_END = sampleRoute(LAM_CUSP - 0.05).steer;
const STEER_REV_START = sampleRoute(LAM_CUSP + 0.05).steer;
const END_POSE = sampleRoute(FWD_DIST + REV_DIST);

/** Route progress λ (metres along the trailer path) for master progress p. */
function routeLambda(p: number) {
  if (p <= ROUTE.forward[1]) return FWD_DIST * fwdTravel(seg(p, ROUTE.forward[0], ROUTE.forward[1]));
  return FWD_DIST + REV_DIST * easeInOut(seg(p, ROUTE.reverse[0], ROUTE.reverse[1]));
}

function truckState(p: number, q: number): TruckState {
  const visible = q > 0.58;
  if (p <= ROUTE.forward[0]) {
    // chapter 02: reverses in from the right (cab facing right), stops under the box
    const a = easeOut(seg(q, 0.6, MOMENTS.truckStop));
    const travel = -APPROACH * a;
    const x = TRUCK_STOP_X + APPROACH + travel;
    return { x, z: TRUCK_LANE_Z, yaw: 0, articulation: 0, steer: 0, spinTrailer: -travel / TRUCK.wheelR, spinTractor: -travel / TRUCK.wheelR, visible };
  }
  const r = sampleRoute(routeLambda(p));
  let steer = r.steer;
  if (p > ROUTE.forward[1] && p < ROUTE.reverse[0]) {
    // parked at the cusp: the driver winds the wheel over before reversing
    steer = lerp(STEER_FWD_END, STEER_REV_START, smooth(seg(p, ROUTE.forward[1] + 0.002, ROUTE.reverse[0] - 0.002)));
  }
  const base = -APPROACH;
  return {
    x: r.x,
    z: r.z,
    yaw: r.yaw,
    articulation: r.art,
    steer,
    spinTrailer: -(base + r.sT) / TRUCK.wheelR,
    spinTractor: -(base + r.sK) / TRUCK.wheelR,
    visible,
  };
}

/** Virtual speed for the chapter 03 readout (km/h). Exported for the DOM readout. */
export function speedKmh(p: number) {
  if (p <= ROUTE.forward[0] || p >= ROUTE.forward[1]) return 0;
  return ROUTE.cruiseKmh * vShape(seg(p, ROUTE.forward[0], ROUTE.forward[1]));
}

/* ── Warehouse / dock placement (derived from where the route ends) ── */

const END_FWD = fwd(END_POSE.yaw);
/** Dock edge plane, the bay centre and the parked truck's rear. */
export const DOCK = (() => {
  const rearX = END_POSE.x + TRUCK.trailerRearX * END_FWD.x;
  const rearZ = END_POSE.z + TRUCK.trailerRearX * END_FWD.z;
  // the route ends square to the dock (heading +Z), so the dock edge is a line of constant z
  return { bayX: rearX, edgeZ: rearZ - ROUTE.dockGap, heading: END_POSE.yaw };
})();

/* ── Container doors ─────────────────────────────────────── */

function doorState(p: number) {
  const handles = easeInOut(seg(p, DOORS.handles[0], DOORS.handles[1]));
  const open = DOORS.openDeg * DEG;
  // the right-hand leaf (carrying the inner locking bars) leads, as on a real box
  const doorRight = open * easeInOut(seg(p, DOORS.leaves[0], DOORS.leaves[1] - 0.012));
  const doorLeft = open * easeInOut(seg(p, DOORS.leaves[0] + 0.012, DOORS.leaves[1]));
  return { handles, doorLeft, doorRight };
}

/* ── Legacy camera keys (yard clock) ─────────────────────── */

function legacyKeys(q: number) {
  let i = 0;
  while (i < CAMERA_KEYS.length - 2 && q > CAMERA_KEYS[i + 1].p) i++;
  const a = CAMERA_KEYS[i];
  const b = CAMERA_KEYS[i + 1];
  const t = easeInOut(seg(q, a.p, b.p));
  const swing = Math.sin(seg(q, 0.45, 0.6) * Math.PI) * ORBIT_SWING_DEG * DEG;
  return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t), yaw: lerp(a.yaw, b.yaw, t) * DEG + swing };
}

/** Tracking shot: centre of the whole rig (trailer rear → cab front). */
const RIG_CENTRE_X = (TRUCK.trailerRearX + TRUCK.cabFrontX) / 2;

function legacyCamera(p: number, q: number, truck: TruckState) {
  const k = legacyKeys(q);
  if (p <= C3.start) return k;
  // chapter 03: follow the truck, roughly centred, front plane at the trailer side
  const follow = smooth(seg(p, C3.start, C3.start + 0.03));
  return {
    x: lerp(k.x, truck.x + RIG_CENTRE_X, follow),
    z: k.z,
    w: lerp(k.w, 21.5, follow),
    h: lerp(k.h, 9.8, follow),
    yaw: k.yaw,
  };
}

/* ── Master ──────────────────────────────────────────────── */

export function computeJourneyState(progress: number): JourneyState {
  const p = clamp01(progress);
  const q = yardClock(p);
  const path = stackerPath(q);
  const boom = solveBoom(headTarget(q));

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
    spreaderLocked: q >= MOMENTS.lockOn && q < MOMENTS.release,
  };

  const truck = truckState(p, q);
  const doors = doorState(p);

  let container: ContainerState;
  if (q < MOMENTS.lockOn) {
    container = { x: 0, y: CONTAINER.height + HALF_H, z: 0, yaw: -Math.PI / 2, owner: "stack", phase: "STACKED", ...doors };
  } else if (q < MOMENTS.release) {
    // rigidly under the spreader: local (carryForward, headY − drop − half height)
    const ly = boom.head.y - STACKER.headDrop - STACKER.spreaderHalfH - HALF_H;
    const lx = boom.head.x;
    const c = Math.cos(path.yaw);
    const s = Math.sin(path.yaw);
    const phase = q < 0.3 ? "ATTACHED_TO_SPREADER" : q < MOMENTS.truckStop ? "LIFTED" : "ABOVE_TRAILER";
    container = { x: path.x + lx * c, y: ly, z: path.z - lx * s, yaw: path.yaw - Math.PI / 2, owner: "spreader", phase, ...doors };
  } else {
    const phase = p >= DOORS.handles[0] ? "DOORS_OPEN" : p >= ROUTE.reverse[1] ? "AT_DESTINATION" : "ATTACHED_TO_TRUCK";
    container = { x: truck.x, y: TRUCK.deckY + HALF_H, z: truck.z, yaw: truck.yaw - Math.PI, owner: "truck", phase, ...doors };
  }

  let chapter = 0;
  CHAPTERS.forEach((c, i) => {
    if (p >= c.start) chapter = i;
  });

  return {
    p,
    q,
    chapter,
    stacker,
    stackerVisible: p < 0.62,
    container,
    truck,
    legacy: legacyCamera(p, q, truck),
    speedKmh: speedKmh(p),
    roadMarkings: smooth(seg(p, 0.43, 0.49)) * (1 - smooth(seg(p, 0.86, 0.9))),
    warehouseVisible: p > 0.5,
  };
}

/* ── Camera solve (per aspect) ───────────────────────────── */

/**
 * A camera pose: orbit around `target` (azimuth from +Z toward +X, elevation),
 * at `dist`, with a vertical lens shift (architectural camera: >0 moves the
 * image down) and a ground `focus` used to centre shadows.
 */
export type CameraPose = { target: Vec3; az: number; el: number; dist: number; shift: number; focus: Vec3 };

export type CameraSolve = {
  position: Vec3;
  target: Vec3;
  fov: number;
  shift: number;
  focus: Vec3;
  /** Shadow frustum half-size + key light offset from the focus. */
  shadowSize: number;
  light: Vec3;
};

const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
const lerp3 = (a: Vec3, b: Vec3, t: number) => v3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));

/** Truck-local point (x forward, z right-hand side) → world. */
function truckToWorld(t: TruckState, x: number, y: number, z: number): Vec3 {
  const c = Math.cos(t.yaw);
  const s = Math.sin(t.yaw);
  return v3(t.x + x * c + z * s, y, t.z - x * s + z * c);
}

export const framingFor = (aspect: number): Framing => (aspect < 0.9 ? FRAMING.portrait : FRAMING.desktop);

function halfAngles(f: Framing, aspect: number) {
  const tanV = Math.tan((f.fov / 2) * DEG);
  return { tanV, tanH: tanV * aspect };
}

/** The original horizontal "product shot" framing, expressed as a pose. */
function legacyPose(k: JourneyState["legacy"], f: Framing, aspect: number): CameraPose {
  const { tanV, tanH } = halfAngles(f, aspect);
  const dW = k.w / f.fill / 2 / tanH;
  const dH = k.h / ((f.groundY - f.topReserve) * 2 * tanV);
  const D = Math.max(dW, dH);
  const groundNdc = -f.eye / (D * tanV);
  return {
    target: v3(k.x, f.eye, k.z),
    az: k.yaw,
    el: 0,
    dist: D,
    shift: groundNdc - (1 - 2 * f.groundY),
    focus: v3(k.x, 0, k.z - 8),
  };
}

/**
 * Distance that frames a w × h (metres) subject. Narrow screens keep the
 * subject's core (portraitCrop of its width) instead of shrinking it to a strip.
 */
function fitDist(w: number, h: number, f: Framing, aspect: number, portraitCrop = 0.55) {
  const { tanV, tanH } = halfAngles(f, aspect);
  const ww = aspect < 0.9 ? w * portraitCrop : w;
  return Math.max(ww / 2 / tanH, h / 2 / tanV);
}

/** Distance at which the container's door end covers the viewport. */
function coverDist(f: Framing, aspect: number) {
  const { tanV, tanH } = halfAngles(f, aspect);
  return Math.min(HALF_H / tanV, CONTAINER.width / 2 / tanH);
}

const DOOR_Y = TRUCK.deckY + HALF_H;
const DOOR_X = -CONTAINER.length / 2; // truck-local x of the door plane
const INSIDE = 10; // door-view targets sit this far inside the box (keeps the look axis fixed)

function poseRear34(t: TruckState, f: Framing, aspect: number): CameraPose {
  const target = truckToWorld(t, 3, 2.1, 0);
  return { target, az: t.yaw - 52 * DEG, el: 9 * DEG, dist: fitDist(23, 9, f, aspect), shift: 0.2, focus: truckToWorld(t, 1, 0, 0) };
}

function poseElevated(f: Framing, aspect: number, drift: number): CameraPose {
  // frames the whole manoeuvre: dock edge → the swing-out point near the road
  const target = v3(DOCK.bayX + 6 - drift * 3, 1.5, DOCK.edgeZ + 25 - drift * 5);
  return { target, az: (30 - drift * 8) * DEG, el: (30 - drift * 3) * DEG, dist: fitDist(54, 30, f, aspect, 0.62), shift: -0.04, focus: v3(target.x, 0, target.z - 4) };
}

function poseDoor(t: TruckState, dd: number, el = 0): CameraPose {
  const door = truckToWorld(t, DOOR_X, DOOR_Y, 0);
  const target = truckToWorld(t, DOOR_X + INSIDE, DOOR_Y, 0);
  // camera looks along the truck's forward axis from behind its rear
  return { target, az: t.yaw - Math.PI / 2 + Math.PI * 2, el, dist: INSIDE + dd, shift: 0, focus: v3(door.x, 0, door.z) };
}

function poseSideRear(t: TruckState): CameraPose {
  const door = truckToWorld(t, DOOR_X + 1.5, DOOR_Y - 0.6, 0);
  return { target: door, az: t.yaw - Math.PI / 2 + Math.PI * 2 - 62 * DEG, el: 15 * DEG, dist: 9.5, shift: 0.04, focus: v3(door.x, 0, door.z) };
}

function blendPose(a: CameraPose, b: CameraPose, t: number): CameraPose {
  return {
    target: lerp3(a.target, b.target, t),
    az: lerp(a.az, b.az, t),
    el: lerp(a.el, b.el, t),
    // distance blends in log space: big dolly moves feel linear on screen
    dist: Math.exp(lerp(Math.log(Math.max(0.01, a.dist)), Math.log(Math.max(0.01, b.dist)), t)),
    shift: lerp(a.shift, b.shift, t),
    focus: lerp3(a.focus, b.focus, t),
  };
}

/**
 * Camera for any progress + screen shape. Pure: chapters 01–03 keep the
 * original horizontal framing; 03→05 blend through orbit poses (target,
 * azimuth, elevation, distance, lens shift) along curved paths.
 */
export function solveCamera(s: JourneyState, aspect: number): CameraSolve {
  const f = framingFor(aspect);
  const p = s.p;
  const legacy = legacyPose(s.legacy, f, aspect);
  const cover = coverDist(f, aspect);
  const t = s.truck;

  let pose: CameraPose;
  if (p < 0.615) pose = legacy;
  else if (p < C4.start) pose = blendPose(legacy, poseRear34(t, f, aspect), sine(seg(p, 0.615, C4.start)));
  else if (p < 0.735) pose = blendPose(poseRear34(t, f, aspect), poseElevated(f, aspect, 0), sine(seg(p, C4.start, 0.735)));
  else if (p < 0.81) pose = poseElevated(f, aspect, sine(seg(p, 0.735, 0.81)));
  else if (p < 0.831) pose = blendPose(poseElevated(f, aspect, 1), poseSideRear(t), sine(seg(p, 0.81, 0.831)));
  else if (p < C5.start) pose = blendPose(poseSideRear(t), poseDoor(t, cover * 1.6, 2 * DEG), sine(seg(p, 0.831, C5.start)));
  else if (p < 0.878) pose = blendPose(poseDoor(t, cover * 1.6, 2 * DEG), poseDoor(t, cover * 1.12), sine(seg(p, C5.start, 0.878)));
  else if (p < 0.925) pose = blendPose(poseDoor(t, cover * 1.12), poseDoor(t, cover * 0.98), seg(p, 0.878, 0.925));
  else {
    // through the open doors into the box: linear depth so the move doesn't stall at the threshold
    const k = easeIn(seg(p, 0.925, 1)) * 0.75 + seg(p, 0.925, 1) * 0.25;
    const base = poseDoor(t, cover * 0.98);
    pose = { ...base, dist: INSIDE + lerp(cover * 0.98, -5.2, k) };
  }

  const ce = Math.cos(pose.el);
  const position = v3(
    pose.target.x + Math.sin(pose.az) * ce * pose.dist,
    pose.target.y + Math.sin(pose.el) * pose.dist,
    pose.target.z + Math.cos(pose.az) * ce * pose.dist,
  );

  // Key light: original studio angle in the yard; swings round to rake the
  // rear doors (and their corrugation) once the truck is at the dock.
  const swing = sine(seg(p, 0.79, 0.86));
  const light = lerp3(v3(-14, 26, 20), v3(21, 15, -10), swing); // low + to the side: rakes the corrugation
  const shadowSize = p < 0.66 ? 26 : p < 0.8 ? lerp(26, 42, sine(seg(p, 0.66, 0.72))) : lerp(42, 14, sine(seg(p, 0.8, 0.86)));

  return { position, target: pose.target, fov: f.fov, shift: pose.shift, focus: pose.focus, shadowSize, light };
}

/** Constants the scene needs for static placement. */
export const JOURNEY_LAYOUT = {
  truckLaneZ: TRUCK_LANE_Z,
  truckStopX: TRUCK_STOP_X,
  roadStartX: TRUCK_STOP_X + 14,
  roadEndX: TRUCK_STOP_X + ROUTE.roadLength + 60,
  dock: DOCK,
} as const;

/** Debug/QA: the route's extremes (articulation, steering). */
export function routeStats() {
  let art = 0;
  let steer = 0;
  for (let i = 0; i < TABLE.n; i++) {
    art = Math.max(art, Math.abs(TABLE.art[i]));
    steer = Math.max(steer, Math.abs(TABLE.steer[i]));
  }
  return { maxArticulationDeg: art / DEG, maxSteerDeg: steer / DEG, end: END_POSE, dock: DOCK, steerAtCusp: [STEER_FWD_END / DEG, STEER_REV_START / DEG] };
}
