/**
 * Reach stacker rig.
 *
 * The animation controller only talks to the StackerRig interface (chassis,
 * wheels, rear steer, boom pivot, boom extension, lift cylinders, spreader).
 * Two sources can provide it:
 *
 *  1. bindStackerGLB() — a licensed model at /models/reach-stacker.glb whose
 *     nodes follow the names in JOURNEY_MODELS.reachStacker.nodes. This is
 *     the production path.
 *  2. buildStackerStandIn() — a dimensionally accurate STAND-IN used until
 *     that model is supplied. It exists to prove the mechanics (pivots, IK,
 *     cylinder geometry, clearances); it is not final art.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CONTAINER, JOURNEY_MODELS, STACKER } from "@/lib/journeyConfig";
import type { StackerState } from "@/lib/journeyAnimation";
import { meterBox, treadLugs, tyreGeometry } from "./geometry";
import { getJourneyMaterials } from "./materials";

export type StackerRig = {
  root: THREE.Object3D;
  frontWheels: THREE.Object3D[];
  rearWheels: THREE.Object3D[];
  rearSteer: THREE.Object3D[];
  boom: THREE.Object3D; // at heel pin, rotates about Z
  boomExtension: THREE.Object3D; // slides along boom +X
  head: THREE.Object3D; // child of root, at the head pin, stays level
  cylinders: { barrel: THREE.Object3D; rod: THREE.Object3D; rodMesh?: THREE.Object3D }[];
  lockLamps: THREE.MeshStandardMaterial[];
  standIn: boolean;
};

const BARREL_LEN = 2.1;

/** Apply a solved state. Pure assignment — safe to call every frame. */
export function applyStacker(rig: StackerRig, s: StackerState) {
  rig.root.position.set(s.x, 0, s.z);
  rig.root.rotation.y = s.yaw;
  for (const w of rig.frontWheels) w.rotation.z = s.wheelSpinFront;
  for (const w of rig.rearWheels) w.rotation.z = s.wheelSpinRear;
  for (const st of rig.rearSteer) st.rotation.y = s.rearSteer;
  rig.boom.rotation.z = s.boomAngle;
  rig.boomExtension.position.x = s.boomLength - STACKER.boomMinLen;
  rig.head.position.set(s.head.x, s.head.y, 0);
  const ang = Math.atan2(s.cylMount.y - s.cylBase.y, s.cylMount.x - s.cylBase.x);
  for (const c of rig.cylinders) {
    c.barrel.position.x = s.cylBase.x;
    c.barrel.position.y = s.cylBase.y;
    c.barrel.rotation.z = ang;
    c.rod.position.x = s.cylMount.x;
    c.rod.position.y = s.cylMount.y;
    c.rod.rotation.z = ang + Math.PI;
    if (c.rodMesh) c.rodMesh.scale.x = Math.max(0.3, s.cylLength - BARREL_LEN + 0.3);
  }
  for (const m of rig.lockLamps) {
    m.color.set(s.spreaderLocked ? "#16c35a" : "#d42a1c");
    m.emissive.set(s.spreaderLocked ? "#0d7a37" : "#7a1209");
  }
}

/* ── Shared parts ────────────────────────────────────────── */

export function makeWheel(radius: number, width: number, opts: { rim: "dark" | "silver"; lugs?: number; style?: "chevron" | "block" }) {
  const M = getJourneyMaterials().materials;
  const g = new THREE.Group();
  const rimR = radius * 0.58;
  const tyre = new THREE.Mesh(tyreGeometry(radius, width, rimR), M.rubber);
  tyre.castShadow = true;
  g.add(tyre);
  g.add(treadLugs(radius, width, M.rubber, opts.lugs ?? Math.round(radius * 44), opts.style));
  const rimMat = opts.rim === "silver" ? M.rimSilver : M.rim;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, width * 0.82, 40, 1, true), rimMat);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  for (const s of [-1, 1]) {
    const dish = new THREE.Mesh(new THREE.CircleGeometry(rimR, 40), rimMat);
    dish.position.z = s * width * 0.3;
    dish.rotation.y = s < 0 ? Math.PI : 0;
    g.add(dish);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.36, rimR * 0.42, 0.08, 24), M.steelDark);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = s * (width * 0.3 + 0.04);
    g.add(hub);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), M.chrome);
      nut.rotation.x = Math.PI / 2;
      nut.position.set(Math.cos(a) * rimR * 0.55, Math.sin(a) * rimR * 0.55, s * (width * 0.3 + 0.03));
      g.add(nut);
    }
  }
  return g;
}

function box(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Axis-aligned block from min/max corners (rounded if r > 0). */
function block(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, parent: THREE.Object3D, r = 0) {
  [x0, x1] = [Math.min(x0, x1), Math.max(x0, x1)];
  [y0, y1] = [Math.min(y0, y1), Math.max(y0, y1)];
  [z0, z1] = [Math.min(z0, z1), Math.max(z0, z1)];
  const g = r > 0 ? new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, r) : meterBox(x1 - x0, y1 - y0, z1 - z0);
  return box(g, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent);
}

/* ── Stand-in rig ────────────────────────────────────────── */

export function buildStackerStandIn(): StackerRig {
  const M = getJourneyMaterials().materials;
  const root = new THREE.Group();
  root.name = "ReachStacker_StandIn";
  const paint = M.stackerPaint;

  // Chassis
  block(-7.2, 0.7, 0.72, 1.5, -0.95, 0.95, paint, root, 0.06); // main frame
  block(-1.25, 0.95, 1.2, 1.78, -1.06, 1.06, paint, root, 0.08); // nose over drive axle
  block(-0.42, 0.42, 0.62, 1.15, -1.7, 1.7, M.chassisBlack, root); // drive axle housing
  block(-7.7, -5.35, 0.75, 1.62, -0.86, 0.86, paint, root, 0.06); // rear frame between wheels
  block(-7.75, -5.45, 1.58, 2.9, -1.45, 1.45, paint, root, 0.16); // counterweight
  block(-5.95, -3.45, 1.5, 2.72, -1.22, 1.22, paint, root, 0.14); // engine hood
  block(-6.15, -5.05, 2.55, 3.95, -0.58, 0.58, paint, root, 0.06); // boom heel tower
  block(-3.65, -1.55, 1.5, 2.02, -1.02, 1.02, paint, root, 0.05); // cab platform
  // engine grille
  for (const s of [-1, 1]) block(-5.6, -3.9, 1.8, 2.4, s * 1.222, s * 1.226, M.plasticBlack, root);
  // fenders over front tyres
  for (const s of [-1, 1]) block(-1.05, 1.05, 1.84, 1.92, s * 0.98, s * 2.32, paint, root, 0.02);
  // rear lights + steps + exhaust
  for (const s of [-1, 1]) block(-7.78, -7.74, 2.3, 2.55, s * 1.0, s * 1.3, M.tailLight, root);
  for (const y of [0.85, 1.25]) block(-3.3, -2.6, y, y + 0.05, 1.02, 1.32, M.steelDark, root);
  const exhaust = box(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 14), M.chassisBlack, -3.7, 3.25, -0.95, root);
  exhaust.castShadow = true;

  // Cab: black frame + glass, roof lights + beacon
  const cab = new THREE.Group();
  root.add(cab);
  const { x0, x1, y0, y1 } = STACKER.cab;
  for (const [px, pz] of [
    [x0, -0.85],
    [x0, 0.85],
    [x1, -0.85],
    [x1, 0.85],
  ])
    block(px - 0.04, px + 0.04, y0, y1, pz - 0.04, pz + 0.04, M.boom, cab);
  block(x0 - 0.08, x1 + 0.12, y1 - 0.08, y1, -0.92, 0.92, M.boom, cab, 0.03); // roof
  block(x0, x1, y0, y0 + 0.32, -0.85, 0.85, M.boom, cab); // lower panel
  block(x0 + 0.04, x1 - 0.04, y0 + 0.32, y1 - 0.08, -0.82, 0.82, M.glass, cab); // glazing volume
  block(-2.85, -2.35, y0 + 0.32, y0 + 0.85, -0.3, 0.3, M.plasticBlack, cab); // seat
  for (const s of [-1, 1]) block(x1 - 0.05, x1 + 0.05, y1 + 0.02, y1 + 0.12, s * 0.5, s * 0.7, M.light, cab);
  box(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 16), M.amber, x0 + 0.25, y1 + 0.08, 0, cab);

  // Wheels
  const frontWheels: THREE.Object3D[] = [];
  for (const z of STACKER.frontWheelZ) {
    const w = makeWheel(STACKER.frontWheelR, 0.56, { rim: "dark", style: "chevron" });
    w.position.set(0, STACKER.frontWheelR, z);
    root.add(w);
    frontWheels.push(w);
  }
  const rearWheels: THREE.Object3D[] = [];
  const rearSteer: THREE.Object3D[] = [];
  for (const z of STACKER.rearWheelZ) {
    const steer = new THREE.Group();
    steer.position.set(-STACKER.wheelbase, STACKER.rearWheelR, z);
    const w = makeWheel(STACKER.rearWheelR, 0.5, { rim: "dark", style: "chevron" });
    steer.add(w);
    root.add(steer);
    rearSteer.push(steer);
    rearWheels.push(w);
  }

  // Boom (telescopic, two sections) on the heel pin
  const boom = new THREE.Group();
  boom.position.set(STACKER.pivot.x, STACKER.pivot.y, 0);
  root.add(boom);
  const d = STACKER.boomDepth;
  block(-0.65, 7.0, -d / 2, d / 2, -0.36, 0.36, M.boom, boom, 0.05);
  const heelPin = box(new THREE.CylinderGeometry(0.16, 0.16, 1.3, 20), M.steelDark, 0, 0, 0, boom);
  heelPin.rotation.x = Math.PI / 2;
  const ext = new THREE.Group();
  boom.add(ext);
  block(1.2, 7.75, -0.31, 0.31, -0.27, 0.27, M.boom, ext, 0.04);
  block(7.55, 8.2, -0.38, 0.3, -0.33, 0.33, M.boom, ext, 0.05); // head bracket
  // wear-pad lines + hose run for scale cues
  block(0.2, 6.8, d / 2, d / 2 + 0.03, -0.18, -0.12, M.chassisBlack, boom);
  block(0.2, 6.8, d / 2, d / 2 + 0.03, 0.12, 0.18, M.chassisBlack, boom);

  // Lift cylinders (one each side of the boom)
  const cylinders: StackerRig["cylinders"] = [];
  for (const s of [-1, 1]) {
    const barrel = new THREE.Group();
    barrel.position.z = s * 0.52;
    const bg = new THREE.CylinderGeometry(0.15, 0.15, BARREL_LEN, 20);
    bg.rotateZ(-Math.PI / 2);
    bg.translate(BARREL_LEN / 2, 0, 0);
    box(bg, M.boom, 0, 0, 0, barrel);
    root.add(barrel);
    const rod = new THREE.Group();
    rod.position.z = s * 0.52;
    const rg = new THREE.CylinderGeometry(0.085, 0.085, 1, 16);
    rg.rotateZ(-Math.PI / 2);
    rg.translate(0.5, 0, 0);
    const rodMesh = box(rg, M.chrome, 0, 0, 0, rod);
    const eye = box(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 16), M.steelDark, 0, 0, 0, rod);
    eye.rotation.x = Math.PI / 2;
    root.add(rod);
    cylinders.push({ barrel, rod, rodMesh });
  }
  block(STACKER.cylBase.x - 0.25, STACKER.cylBase.x + 0.25, 1.4, 1.75, -0.7, 0.7, paint, root, 0.04); // lower pin bracket

  // Spreader on a level rotator under the head pin
  const head = new THREE.Group();
  root.add(head);
  const { lockLamps, spreader } = buildSpreader();
  spreader.position.y = -STACKER.headDrop;
  head.add(spreader);

  return { root, frontWheels, rearWheels, rearSteer, boom, boomExtension: ext, head, cylinders, lockLamps, standIn: true };
}

/** 40' telescopic top-lift spreader (level, long axis = Z). */
export function buildSpreader() {
  const M = getJourneyMaterials().materials;
  const g = new THREE.Group();
  g.name = "Spreader";
  const L = CONTAINER.length;
  const W = CONTAINER.width;
  const hh = STACKER.spreaderHalfH;
  // rotator / headblock
  block(-0.45, 0.45, hh, hh + 0.45, -0.65, 0.65, M.boom, g, 0.05);
  const ring = box(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 32), M.spreaderYellow, 0, hh + 0.5, 0, g);
  ring.castShadow = true;
  block(-0.12, 0.12, hh + 0.5, STACKER.headDrop + 0.1, -0.22, 0.22, M.steelDark, g); // link to head pin
  // fixed centre frame + telescopic arms
  block(-0.32, 0.32, -hh, hh, -2.9, 2.9, M.spreaderYellow, g, 0.04);
  for (const s of [-1, 1]) block(-0.24, 0.24, -hh * 0.8, hh * 0.8, s * 2.6, s * (L / 2 - 0.15), M.spreaderYellow, g, 0.03);
  // end beams with hazard stripes
  const stripes = M.stripes.clone();
  stripes.map = M.stripes.map!.clone();
  stripes.map.repeat.set(6, 1);
  stripes.map.needsUpdate = true;
  const lockLamps: THREE.MeshStandardMaterial[] = [];
  for (const s of [-1, 1]) {
    block(-W / 2, W / 2, -hh, hh * 0.7, s * (L / 2 - 0.2), s * (L / 2 + 0.12), stripes, g, 0.02);
    // twistlocks into the corner castings
    for (const sx of [-1, 1]) {
      const tl = box(new THREE.CylinderGeometry(0.045, 0.06, 0.12, 12), M.steelDark, sx * (W / 2 - 0.081), -hh - 0.05, s * (L / 2 - 0.089), g);
      tl.castShadow = false;
    }
    const lamp = new THREE.MeshStandardMaterial({ color: "#d42a1c", emissive: "#7a1209", emissiveIntensity: 0.8, roughness: 0.3 });
    lockLamps.push(lamp);
    block(-0.08, 0.08, hh * 0.7, hh * 0.7 + 0.1, s * (L / 2 - 0.1), s * (L / 2 - 0.02), lamp, g);
  }
  // hydraulic hose along the arms
  const hose = box(new THREE.CylinderGeometry(0.035, 0.035, L - 1, 8), M.chassisBlack, 0.3, hh * 0.4, 0, g);
  hose.rotation.x = Math.PI / 2;
  return { spreader: g, lockLamps };
}

/* ── Licensed GLB binding ───────────────────────────────── */

export function bindStackerGLB(scene: THREE.Object3D): StackerRig | null {
  const n = JOURNEY_MODELS.reachStacker.nodes;
  const get = (name: string) => scene.getObjectByName(name) ?? null;
  const boom = get(n.boom);
  const ext = get(n.boomExtension);
  const headSrc = get(n.boomHead);
  const spreader = get(n.spreader);
  if (!boom || !ext || !headSrc || !spreader) return null;

  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // The spreader must stay level: reparent it under a root-level head node.
  const root = new THREE.Group();
  root.add(scene);
  const head = new THREE.Group();
  root.add(head);
  head.add(spreader);
  spreader.position.set(0, -STACKER.headDrop, 0);

  const barrel = get(n.cylinderBarrel);
  const rod = get(n.cylinderRod);
  return {
    root,
    frontWheels: n.frontWheels.map(get).filter(Boolean) as THREE.Object3D[],
    rearWheels: n.rearWheels.map(get).filter(Boolean) as THREE.Object3D[],
    rearSteer: n.rearSteer.map(get).filter(Boolean) as THREE.Object3D[],
    boom,
    boomExtension: ext,
    head,
    cylinders: barrel && rod ? [{ barrel, rod }] : [],
    lockLamps: [],
    standIn: false,
  };
}
