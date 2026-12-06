/**
 * ─────────────────────────────────────────────────────────────
 *  YARD / 01 — STORY CONFIG  (the file you'll edit most)
 *
 *    COLORS     brand palette (UI + the orange container)
 *    CHAPTERS   the seven scenes and how much scroll each gets
 *    CAMERA     the camera path: one key per moment of the story
 *    BEATS      when the ship docks, the crane lifts, the truck drives
 *    LIGHT      exposure, sun direction, haze
 *    WORLD      where things stand in the terminal (metres)
 *
 *  Units: 3D positions are metres. Time is "screens": 1 screen =
 *  scrolling one viewport height. The master timeline runs from 0 to
 *  TIMELINE_LENGTH screens.
 *  This file has no Three.js import, so server-rendered HTML can read it.
 * ─────────────────────────────────────────────────────────────
 */

export const COLORS = {
  navy: "#071725",
  ocean: "#15394C",
  orange: "#ED592B",
  offWhite: "#F5F4F0",
  charcoal: "#151719",
} as const;

/* ─── Chapters ────────────────────────────────────────────── */
// `screens` = height of the HTML section in viewport heights.
export const CHAPTERS = [
  { id: "arrival", n: "01", label: "The Arrival", screens: 1.5 },
  { id: "ocean", n: "02", label: "Ocean Freight", screens: 1.6 },
  { id: "port", n: "03", label: "Port Arrival", screens: 1.6 },
  { id: "handling", n: "04", label: "Container Handling", screens: 1.6 },
  { id: "yard", n: "05", label: "Shipping Yard", screens: 1.6 },
  { id: "road", n: "06", label: "Road Transport", screens: 1.8 },
  { id: "destination", n: "07", label: "Final Destination", screens: 1.6 },
] as const;

export type ChapterId = (typeof CHAPTERS)[number]["id"];

export const TIMELINE_LENGTH = CHAPTERS.reduce((sum, c) => sum + c.screens, 0) - 1;

/** Timeline time at which a chapter's section reaches the top of the screen. */
export function chapterStart(id: ChapterId) {
  let t = 0;
  for (const c of CHAPTERS) {
    if (c.id === id) return t;
    t += c.screens;
  }
  return t;
}

/* ─── Story beats (timeline time, in screens) ─────────────── */
export const BEATS = {
  shipDocked: 4.0, // ship sails from t=0 and is moored at this time
  trolleyOut: [4.0, 4.6], // crane trolley rolls out over the orange box
  spreaderDown: [4.6, 5.0], // spreader lands on the corner castings
  locked: 5.05, // twistlocks engage: crane now carries the box
  lift: [5.1, 5.9], // straight up, clear of the ship's stacks
  travel: [5.95, 7.0], // along the boom, over the quay, above the truck
  lower: [7.1, 7.9], // down onto the trailer
  released: 7.95, // twistlocks open: truck now carries the box
  spreaderUp: [8.0, 8.3], // crane lets go BEFORE the truck moves
  drive: [8.3, 10.3], // truck drives through the terminal to the exit
};

/* ─── Camera path ─────────────────────────────────────────── */
/**
 * One smooth Catmull-Rom curve runs through these keys. Each key says
 * where the camera is (pos), what it looks at (target) and the lens (fov)
 * at time t. `frame` says what the numbers are relative to:
 *   "ship"  – moves with the ship (used while it sails in)
 *   "world" – fixed to the terminal
 *   "truck" – rides along with the truck (+x = forward)
 */
export type CameraKey = {
  t: number;
  frame: "ship" | "world" | "truck";
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
};

export const CAMERA: CameraKey[] = [
  // 01 Arrival — aerial, ship crossing open water
  { t: 0, frame: "ship", pos: [230, 110, 180], target: [-10, 0, -14], fov: 34 },
  { t: 1.0, frame: "ship", pos: [170, 78, 135], target: [-6, 2, -14], fov: 34 },
  // 02 Ocean freight — descend alongside, find the orange box
  { t: 1.8, frame: "ship", pos: [80, 30, 48], target: [0, 8, -12], fov: 36 },
  { t: 2.6, frame: "ship", pos: [26, 14, 16], target: [0, 10.5, -10.5], fov: 32 },
  // 03 Port arrival — pull out as the terminal slides past
  { t: 3.4, frame: "ship", pos: [44, 30, 62], target: [0, 10, -6], fov: 36 },
  { t: 4.2, frame: "world", pos: [36, 20, 46], target: [0, 13, -6], fov: 34 },
  // 04 Handling — at the spreader, then rise with the box
  { t: 4.9, frame: "world", pos: [32, 14, 6], target: [0, 11, -10], fov: 32 },
  { t: 5.4, frame: "world", pos: [28, 15, 2], target: [0, 12, -10], fov: 32 },
  { t: 5.9, frame: "world", pos: [26, 28, 4], target: [0, 25, -8], fov: 34 },
  // 05 Yard — follow it inland, reveal the stacks, find the truck
  { t: 6.5, frame: "world", pos: [48, 42, 64], target: [0, 20, 4], fov: 38 },
  { t: 7.1, frame: "world", pos: [40, 24, 52], target: [0, 14, 12], fov: 36 },
  { t: 7.7, frame: "world", pos: [24, 6, 32], target: [0, 5, 13], fov: 34 },
  // 06 Road — low-angle tracking alongside the truck
  { t: 8.3, frame: "truck", pos: [14, 2.6, 9], target: [0, 2.4, 0], fov: 34 },
  { t: 9.0, frame: "truck", pos: [6, 1.8, 10], target: [-2, 2.6, 0], fov: 34 },
  { t: 9.5, frame: "truck", pos: [-18, 8, 16], target: [2, 2, 0], fov: 36 },
  // 07 Destination — rise to an aerial of the whole terminal
  { t: TIMELINE_LENGTH, frame: "world", pos: [210, 170, 260], target: [30, 0, 70], fov: 38 },
];

/* ─── Light & atmosphere ──────────────────────────────────── */
export const LIGHT = {
  hdri: "/assets/hdri/morning_sky_2k.hdr",
  /** Where the sun should sit (x, z on the ground plane). The HDRI is
   *  rotated so its sun lines up, and the shadow light follows it. */
  sunHeading: [0.75, -0.66] as [number, number],
  exposure: 0.85,
  sunIntensity: 2.6,
  environment: 0.9,
  haze: "#9fb0bd",
  hazeDensity: 0.00055,
  // Used only if the HDRI fails to load (procedural sky instead)
  fallbackSunElevation: 0.32,
};

/* ─── World layout (metres) ───────────────────────────────── */
export const CONTAINER = { length: 6.06, height: 2.59, width: 2.44 }; // ISO 20 ft

export const WORLD = {
  waterY: -3,
  deckY: 4, // ship's deck height when moored
  craneX: 0, // the working quay crane — and the orange box's bay
  craneTrolleyY: 39.4,
  slot: { z: -10.5, bottomY: 4 + 2 * 2.59 }, // orange box: 3rd tier on deck
  liftY: 24, // box bottom height while travelling (clears every stack)
  parkY: 30, // idle spreader height
  truck: { z: 13, deckY: 1.45 }, // waiting under the crane, between its legs
  /** Ship voyage: points of the ship's centre (x, z), ending moored at 0,0. */
  shipPath: [
    [-950, -230],
    [-620, -180],
    [-330, -100],
    [-140, -26],
    [-50, -2],
    [-20, 0],
    [0, 0],
  ] as [number, number][],
  /** Truck route (x, z) from under the crane to the exit gate and beyond. */
  truckPath: [
    [0, 13],
    [28, 13],
    [42, 20],
    [46, 36],
    [46, 100],
    [46, 150],
    [46, 260],
  ] as [number, number][],
  gateZ: 150,
};

/* ─── Screen framing ──────────────────────────────────────── */
// Shifts the rendered picture so headings sit in clean negative space.
export const FRAMING = {
  desktop: { offsetX: -0.12, offsetY: -0.04 },
  mobile: { offsetX: 0, offsetY: 0.16 },
  mobileBreakpoint: 760,
};
