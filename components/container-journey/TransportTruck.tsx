/**
 * European cab-over tractor + 3-axle skeletal container chassis.
 *
 * Production path: a licensed /models/transport-truck.glb (facing +X, origin
 * on the ground under the trailer's container centre, wheels named Wheel_*).
 * Until then buildTruckStandIn() provides a dimensionally accurate STAND-IN
 * (deck height, axle spacing, twistlock positions, cab clearance) so loading
 * alignment can be verified. It is not final art.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CONTAINER, TRUCK } from "@/lib/journeyConfig";
import { meterBox } from "./geometry";
import { getJourneyMaterials } from "./materials";
import { makeWheel } from "./ReachStacker";

export type TruckRig = { root: THREE.Object3D; wheels: THREE.Object3D[]; standIn: boolean };

export function applyTruck(rig: TruckRig, s: { x: number; z: number; wheelSpin: number; visible: boolean }) {
  rig.root.visible = s.visible;
  rig.root.position.set(s.x, 0, s.z);
  for (const w of rig.wheels) w.rotation.z = s.wheelSpin;
}

function block(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, parent: THREE.Object3D, r = 0) {
  [x0, x1] = [Math.min(x0, x1), Math.max(x0, x1)];
  [y0, y1] = [Math.min(y0, y1), Math.max(y0, y1)];
  [z0, z1] = [Math.min(z0, z1), Math.max(z0, z1)];
  const g = r > 0 ? new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, r) : meterBox(x1 - x0, y1 - y0, z1 - z0);
  const m = new THREE.Mesh(g, mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildTruckStandIn(): TruckRig {
  const M = getJourneyMaterials().materials;
  const root = new THREE.Group();
  root.name = "TransportTruck_StandIn";
  const wheels: THREE.Object3D[] = [];
  const R = TRUCK.wheelR;
  const half = TRUCK.width / 2;

  const wheel = (x: number, z: number, w: number, rim: "dark" | "silver") => {
    const wh = makeWheel(R, w, { rim, lugs: 30, style: "block" });
    wh.position.set(x, R, z);
    root.add(wh);
    wheels.push(wh);
  };

  /* Tractor */
  const cabX0 = TRUCK.cabFrontX - 2.3;
  const cabX1 = TRUCK.cabFrontX;
  block(3.7, cabX1 - 0.1, 0.82, 1.12, -0.46, -0.38, M.chassisBlack, root); // rails
  block(3.7, cabX1 - 0.1, 0.82, 1.12, 0.38, 0.46, M.chassisBlack, root);
  block(4.35, 5.65, 1.12, 1.22, -1.0, 1.0, M.steelDark, root, 0.03); // fifth wheel
  block(cabX0, cabX1, 1.3, TRUCK.cabTop, -half, half, M.truckPaint, root, 0.14); // cab shell
  block(cabX0 + 0.3, cabX1 - 0.5, TRUCK.cabTop - 0.02, TRUCK.cabTop + 0.22, -half + 0.12, half - 0.12, M.truckPaint, root, 0.1); // roof fairing
  // windscreen + side glass
  block(cabX1 - 0.02, cabX1 + 0.012, 2.45, 3.5, -half + 0.12, half - 0.12, M.glass, root);
  for (const s of [-1, 1]) block(cabX1 - 1.0, cabX1 - 0.15, 2.5, 3.4, s * half - 0.006, s * half + 0.006, M.glass, root);
  block(cabX1 - 0.05, cabX1 + 0.18, 3.52, 3.64, -half + 0.08, half - 0.08, M.plasticBlack, root); // sun visor
  // grille with slats, bumper, lights
  block(cabX1, cabX1 + 0.02, 1.55, 2.3, -0.82, 0.82, M.plasticBlack, root);
  for (let i = 0; i < 6; i++) block(cabX1 + 0.02, cabX1 + 0.04, 1.62 + i * 0.12, 1.66 + i * 0.12, -0.78, 0.78, M.chassisBlack, root);
  block(cabX1 - 0.2, cabX1 + 0.12, 0.8, 1.3, -half + 0.02, half - 0.02, M.plasticBlack, root, 0.05);
  for (const s of [-1, 1]) {
    block(cabX1 + 0.1, cabX1 + 0.14, 1.18, 1.3, s * 0.72, s * 1.12, M.light, root);
    block(cabX1 + 0.1, cabX1 + 0.13, 1.06, 1.11, s * 0.95, s * 1.12, M.amber, root);
    // mirrors
    block(cabX1 - 0.25, cabX1 - 0.2, 3.05, 3.1, s * half, s * (half + 0.3), M.plasticBlack, root);
    block(cabX1 - 0.32, cabX1 - 0.18, 2.55, 3.25, s * (half + 0.26), s * (half + 0.36), M.plasticBlack, root, 0.03);
    // steps under the door
    for (const y of [0.62, 0.98]) block(cabX1 - 1.0, cabX1 - 0.45, y, y + 0.05, s * (half - 0.2), s * half, M.steelDark, root);
    // rear mudguards
    block(TRUCK.tractorAxles[0] - 0.7, TRUCK.tractorAxles[0] + 0.7, 1.15, 1.2, s * 0.62, s * 1.28, M.plasticBlack, root);
  }
  // fuel tank + battery box between the axles
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.4, 28), M.rimSilver);
  tank.rotation.z = Math.PI / 2;
  tank.position.set(6.9, 0.9, -0.92);
  tank.castShadow = true;
  root.add(tank);
  block(6.3, 7.4, 0.6, 1.15, 0.6, 1.15, M.plasticBlack, root, 0.04);
  block(cabX0 - 0.06, cabX0, 1.3, TRUCK.cabTop - 0.1, -half + 0.1, half - 0.1, M.chassisBlack, root); // cab back wall
  wheel(TRUCK.tractorAxles[1], -1.05, 0.34, "silver");
  wheel(TRUCK.tractorAxles[1], 1.05, 0.34, "silver");
  for (const z of [-1.08, -0.76, 0.76, 1.08]) wheel(TRUCK.tractorAxles[0], z, 0.29, "silver");

  /* Skeletal container chassis */
  const deck = TRUCK.deckY;
  const rx = TRUCK.trailerRearX;
  block(rx, 3.9, 0.92, 1.3, -0.52, -0.42, M.chassisBlack, root); // main I-beams
  block(rx, 3.9, 0.92, 1.3, 0.42, 0.52, M.chassisBlack, root);
  block(3.6, TRUCK.trailerFrontX, 1.22, 1.32, -0.52, 0.52, M.chassisBlack, root); // gooseneck
  // bolsters + cross members; twistlocks at the ISO casting positions
  const castX = CONTAINER.length / 2 - 0.089;
  const castZ = CONTAINER.width / 2 - 0.081;
  for (const x of [-castX, -2.2, 0, 2.2, castX]) {
    const ends = Math.abs(x) > 5;
    block(x - 0.12, x + 0.12, deck - 0.2, deck - 0.02, ends ? -1.22 : -0.9, ends ? 1.22 : 0.9, M.chassisBlack, root);
    if (ends)
      for (const s of [-1, 1]) {
        const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.06, 10), M.steelDark);
        tl.position.set(x, deck - 0.01, s * castZ);
        root.add(tl);
      }
  }
  // landing gear
  for (const s of [-1, 1]) {
    block(3.25, 3.4, 0.25, 1.0, s * 0.66, s * 0.76, M.steelDark, root);
    block(3.15, 3.5, 0.2, 0.26, s * 0.58, s * 0.84, M.steelDark, root);
  }
  // rear bumper, light bar, mudflaps
  block(rx - 0.05, rx + 0.08, 0.52, 0.66, -1.2, 1.2, M.chassisBlack, root);
  for (const s of [-1, 1]) {
    block(rx - 0.03, rx, 0.7, 0.84, s * 0.85, s * 1.2, M.tailLight, root);
    block(TRUCK.trailerAxles[2] - 0.62, TRUCK.trailerAxles[2] - 0.58, 0.2, 0.75, s * 0.85, s * 1.25, M.plasticBlack, root);
  }
  for (const ax of TRUCK.trailerAxles) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 10), M.chassisBlack);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(ax, R, 0);
    root.add(tube);
    wheel(ax, -1.04, 0.4, "silver");
    wheel(ax, 1.04, 0.4, "silver");
  }

  return { root, wheels, standIn: true };
}

export function bindTruckGLB(scene: THREE.Object3D): TruckRig {
  const wheels: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (o.name.startsWith("Wheel_")) wheels.push(o);
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const root = new THREE.Group();
  root.add(scene);
  return { root, wheels, standIn: false };
}
