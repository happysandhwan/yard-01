/**
 * Container Journey — single source of truth for dimensions, staging and
 * framing. All units are metres; world axes: +X right (stage 1 view),
 * +Y up, +Z toward the opening camera.
 */

/** ISO 40' standard container (external). */
export const CONTAINER = { length: 12.192, width: 2.438, height: 2.591 } as const;

/** Normalised progress windows for the eight storyboard stages. */
export const STAGES = {
  arrival: [0, 0.15],
  alignment: [0.15, 0.3],
  lift: [0.3, 0.45],
  camera: [0.45, 0.6],
  truck: [0.6, 0.72],
  loading: [0.72, 0.84],
  dispatch: [0.84, 0.95],
  handoff: [0.95, 1],
} as const;

/** Key moments inside the stages (container ownership switches here). */
export const MOMENTS = {
  spreaderContact: 0.27,
  lockOn: 0.285, // container follows the spreader from here
  liftDone: 0.37,
  reverseDone: 0.45,
  truckStop: 0.72,
  setDown: 0.785,
  release: 0.79, // container follows the trailer from here
  spreaderUp: 0.82,
  stackerAway: 0.86,
} as const;

/**
 * Reach stacker rig (local frame: +X = forward / boom direction, origin on
 * the ground under the front axle centre). Proportions follow a 45 t class
 * machine (Kalmar DRF450 / Konecranes SMV 4531 envelope).
 */
export const STACKER = {
  wheelbase: 6.0,
  frontWheelR: 0.9,
  rearWheelR: 0.78,
  frontWheelZ: [-1.95, -1.33, 1.33, 1.95], // dual front tyres
  rearWheelZ: [-1.3, 1.3],
  bodyRearX: -7.5,
  bumperX: 0.9,
  pivot: { x: -5.6, y: 3.7 }, // boom heel pin
  boomMinLen: 8.0, // retracted boom (pivot → head)
  boomMaxLen: 13.5,
  boomDepth: 0.84,
  cylBase: { x: -1.45, y: 1.55 }, // lift cylinder lower pin (chassis)
  cylMount: 4.0, // lift cylinder upper pin, metres along the boom from the heel
  cylMountDrop: 0.42, // …below the boom centreline
  headDrop: 0.85, // boom head pin → spreader centre (rotator)
  spreaderHalfH: 0.25,
  /** Container centre sits this far ahead of the front axle while handled. */
  carryForward: 2.8,
  cab: { x0: -3.45, x1: -1.8, y0: 2.0, y1: 3.6 },
  startPose: { angleDeg: 32, length: 8.0 },
} as const;

/** Truck rig (local frame: +X = driving direction, origin under the container centre). */
export const TRUCK = {
  deckY: 1.42, // twistlock top
  wheelR: 0.52,
  trailerRearX: -6.4,
  trailerFrontX: 6.2,
  kingpinX: 5.0,
  tractorAxles: [5.05, 8.75],
  trailerAxles: [-3.3, -4.65, -6.0],
  cabFrontX: 10.3,
  cabTop: 3.95,
  width: 2.5,
} as const;

/** The stack the white container is picked from. */
export const STACK = {
  navy: { x: 0, z: 0 },
  orange: { x: CONTAINER.width + 0.16, z: 0 },
} as const;

/** Where the hand-over happens (container centre, after the machine has turned). */
export const HANDOVER = {
  arcRadius: 9,
  straightAfterArc: 9,
  reverseStraight: 6,
  approachFromX: -30,
  stopX: -2.8,
} as const;

export const COLORS = {
  stackerBody: "#178aa6",
  boom: "#17191b",
  navy: "#1d2c48",
  orange: "#e2581b",
  white: "#eceeee",
  truck: "#18191b",
  spreader: "#f1b41c",
  tyre: "#121212",
} as const;

/** Camera framing per breakpoint. groundY = baseline as a fraction of viewport height. */
export type Framing = {
  fov: number; // vertical, degrees
  fill: number; // fraction of viewport width the subject spans
  groundY: number;
  topReserve: number; // fraction of height kept clear for the heading
  eye: number; // camera height (m)
};

export const FRAMING: { desktop: Framing; portrait: Framing } = {
  desktop: { fov: 26, fill: 0.72, groundY: 0.875, topReserve: 0.27, eye: 3.0 },
  portrait: { fov: 34, fill: 0.94, groundY: 0.78, topReserve: 0.36, eye: 3.0 },
};

/**
 * Camera keys: what the camera frames (front plane centre x/z, subject width,
 * subject height) and its yaw around the target (0 = looking down −Z).
 */
export const CAMERA_KEYS = [
  { p: 0, x: -3.4, z: 6.1, w: 15.4, h: 9.2, yaw: 0 },
  { p: 0.37, x: -3.4, z: 6.1, w: 15.4, h: 9.2, yaw: 0 },
  { p: 0.45, x: -6.4, z: 6.1, w: 21, h: 9.6, yaw: 0 },
  { p: 0.6, x: -15.9, z: -13.9, w: 19.2, h: 9.8, yaw: 0 },
  { p: 1, x: -15.9, z: -13.9, w: 19.2, h: 9.8, yaw: 0 },
] as const;

/** Extra orbit swing (degrees) applied across the camera transition. */
export const ORBIT_SWING_DEG = 16;

/** Pin length in viewport heights. */
export const PIN_SCREENS = { desktop: 4.5, mobile: 3.4 } as const;

/**
 * GLB model slots. Drop licensed models at these paths and they replace the
 * stand-in rigs automatically. Node names are the rig contract — rename the
 * objects in Blender to match (see ASSETS.md → Container Journey).
 */
export const JOURNEY_MODELS = {
  manifest: "/models/manifest.json",
  reachStacker: {
    url: "/models/reach-stacker.glb",
    /** Model must face +X, metres, origin on the ground under the front axle. */
    nodes: {
      chassis: "Chassis",
      frontWheels: ["Wheel_Front_L_Outer", "Wheel_Front_L_Inner", "Wheel_Front_R_Inner", "Wheel_Front_R_Outer"],
      rearWheels: ["Wheel_Rear_L", "Wheel_Rear_R"],
      rearSteer: ["Steer_Rear_L", "Steer_Rear_R"],
      boom: "Boom_Pivot", // origin at the heel pin, boom along +X
      boomExtension: "Boom_Extension", // slides along the boom's +X
      boomHead: "Boom_Head", // origin at the head pin
      cylinderBarrel: "LiftCylinder_Barrel", // origin at lower pin, axis +X
      cylinderRod: "LiftCylinder_Rod", // origin at upper pin, axis −X
      spreader: "Spreader", // origin at spreader centre, long axis Z
    },
  },
  truck: {
    url: "/models/transport-truck.glb",
    /** Model must face +X, metres, origin on the ground under the trailer's container centre. */
    nodes: {
      wheels: ["Wheel_*"], // any node starting with Wheel_ spins around its local Z
    },
  },
} as const;
