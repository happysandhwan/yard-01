/**
 * ISO 40' shipping container, built to real dimensions:
 * trapezoidal corrugated side + front walls, corrugated doors with four
 * locking bars, cam keepers, handles and hinges, top/bottom rails, corner
 * posts and ISO corner castings. Scanned steel weathering + normal detail.
 * The white unit carries the Portline mark on both long sides (painted onto
 * the corrugation, not a floating card).
 *
 * Local frame: length along X (doors at +X), centred on its own volume.
 */
import * as THREE from "three";
import { CONTAINER } from "@/lib/journeyConfig";
import { corrugatedPanel, meterBox } from "./geometry";
import { getJourneyMaterials, markings } from "./materials";

export type ContainerKind = "navy" | "orange" | "white";

/** Door leaves (hinge pivots) + locking bars (turn with their handles). side: +1 = local +Z leaf. */
export type ContainerDoorRig = {
  leaves: { pivot: THREE.Object3D; side: number }[];
  bars: { group: THREE.Object3D; side: number }[];
};

const HANDLE_SWING = (82 * Math.PI) / 180;

/**
 * Handles swing out (turning the bars so the cams clear the keepers), then
 * each leaf rotates outward about its hinge line.
 */
export function applyContainerDoors(group: THREE.Object3D, s: { handles: number; doorLeft: number; doorRight: number }) {
  const rig = group.userData.doors as ContainerDoorRig | undefined;
  if (!rig) return;
  for (const b of rig.bars) b.group.rotation.y = b.side * HANDLE_SWING * s.handles;
  for (const l of rig.leaves) l.pivot.rotation.y = -l.side * (l.side < 0 ? s.doorRight : s.doorLeft);
}

const CODES: Record<ContainerKind, string> = {
  white: "PLTU 401258 7",
  navy: "PLTU 288410 2",
  orange: "PLTU 519036 5",
};

const geoCache = new Map<string, THREE.BufferGeometry>();
const geo = (key: string, make: () => THREE.BufferGeometry) => {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key)!;
};

export function buildContainer(kind: ContainerKind): THREE.Group {
  const { length: L, width: W, height: H } = CONTAINER;
  const M = getJourneyMaterials().materials;
  const paint = M[kind];
  const group = new THREE.Group();
  group.name = `Container_${kind}`;

  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const wallH = H - 0.27;
  const wallY = (0.16 - 0.11) / 2;
  const depth = 0.036;

  // Long side walls
  const side = geo("side", () => corrugatedPanel(L - 0.32, wallH, 0.278, depth));
  add(side, paint, 0, wallY, W / 2 - depth);
  add(side, paint, 0, wallY, -(W / 2 - depth), Math.PI);

  // Front (blind) end wall
  const front = geo("front", () => corrugatedPanel(W - 0.32, wallH, 0.278, depth * 1.1));
  add(front, paint, -(L / 2 - depth), wallY, 0, -Math.PI / 2);

  // Roof + floor
  add(geo("roof", () => meterBox(L - 0.08, 0.04, W - 0.08)), paint, 0, H / 2 - 0.03, 0);
  add(geo("floor", () => new THREE.BoxGeometry(L - 0.1, 0.06, W - 0.1)), M.castings, 0, -H / 2 + 0.06, 0);

  // Rails
  const topRail = geo("topRail", () => meterBox(L, 0.11, 0.1));
  const botRail = geo("botRail", () => meterBox(L, 0.16, 0.13));
  for (const s of [-1, 1]) {
    add(topRail, paint, 0, H / 2 - 0.055, s * (W / 2 - 0.05));
    add(botRail, paint, 0, -H / 2 + 0.08, s * (W / 2 - 0.065));
  }
  const endRail = geo("endRail", () => meterBox(0.17, 0.2, W - 0.1));
  for (const s of [-1, 1]) {
    add(endRail, paint, s * (L / 2 - 0.085), H / 2 - 0.1, 0);
    add(endRail, paint, s * (L / 2 - 0.085), -H / 2 + 0.12, 0);
  }

  // Corner posts + ISO castings
  const post = geo("post", () => meterBox(0.16, H, 0.16));
  const casting = geo("casting", () => new THREE.BoxGeometry(0.178, 0.118, 0.162));
  const hole = geo("hole", () => new THREE.BoxGeometry(0.11, 0.05, 0.01));
  const holeMat = M.chassisBlack;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(post, paint, sx * (L / 2 - 0.08), 0, sz * (W / 2 - 0.08));
      for (const sy of [-1, 1]) {
        const y = sy * (H / 2 - 0.059);
        add(casting, M.castings, sx * (L / 2 - 0.089), y, sz * (W / 2 - 0.081));
        const h = add(hole, holeMat, sx * (L / 2 - 0.089), y, sz * (W / 2 + 0.001));
        h.castShadow = false;
      }
    }
  }

  // Interior: the same corrugated walls seen from inside, in dark charcoal
  // (back faces of the exterior geometry → real interior corrugation).
  add(side, M.interior, 0, wallY, W / 2 - depth);
  add(side, M.interior, 0, wallY, -(W / 2 - depth), Math.PI);
  add(front, M.interior, -(L / 2 - depth), wallY, 0, -Math.PI / 2);
  const ceiling = add(geo("ceiling", () => new THREE.PlaneGeometry(L - 0.12, W - 0.12)), M.interiorCeiling, 0, H / 2 - 0.055, 0);
  ceiling.rotation.x = Math.PI / 2;
  // dark trims over the inside faces of the painted rails + a dark plate at the far end
  const trim = geo("trim", () => meterBox(L - 0.36, 1, 0.012));
  for (const s of [-1, 1]) {
    // covers the top rail's inner face and the slot between it and the wall sheet
    const top = add(trim, M.interiorCeiling, 0, H / 2 - 0.14, s * (W / 2 - 0.108));
    top.scale.y = 0.26;
    const bottom = add(trim, M.interiorCeiling, 0, -H / 2 + 0.13, s * (W / 2 - 0.142));
    bottom.scale.y = 0.24;
    top.castShadow = bottom.castShadow = false;
  }
  const endPlate = add(geo("endPlate", () => new THREE.PlaneGeometry(W - 0.03, H - 0.03)), M.interiorCeiling, -(L / 2 - 0.18), 0, 0, Math.PI / 2);
  endPlate.castShadow = false;
  const deckBoards = add(geo("deck", () => meterBox(L - 0.14, 0.02, W - 0.14, 1.2)), M.floorBoards, 0, -H / 2 + 0.1, 0);
  deckBoards.castShadow = false;

  // Doors (+X end): two leaves on hinge pivots at the outer edges, shallow
  // corrugation outside, flat painted skin inside. Each leaf carries its
  // two locking bars; each bar turns with its handle (cams leave the keepers).
  const leafW = (W - 0.34) / 2;
  const leaf = geo("leaf", () => corrugatedPanel(leafW, H - 0.42, 0.25, 0.022));
  const skin = geo("skin", () => meterBox(0.03, H - 0.44, leafW - 0.02));
  const bar = geo("bar", () => new THREE.CylinderGeometry(0.017, 0.017, H - 0.28, 10));
  const keeper = geo("keeper", () => new THREE.BoxGeometry(0.05, 0.09, 0.07));
  const handle = geo("handle", () => new THREE.BoxGeometry(0.03, 0.035, 0.42));
  const hinge = geo("hinge", () => new THREE.BoxGeometry(0.05, 0.12, 0.06));
  const hingeX = L / 2 + 0.02;
  const barsX = L / 2 + 0.03;
  const doors: ContainerDoorRig = { leaves: [], bars: [] };

  const part = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  for (const sz of [-1, 1]) {
    const pivotZ = sz * (leafW + 0.012);
    const pivot = new THREE.Group();
    pivot.name = sz < 0 ? "Door_Right" : "Door_Left"; // as seen from behind the box
    pivot.position.set(hingeX, 0, pivotZ);
    group.add(pivot);
    doors.leaves.push({ pivot, side: sz });
    const lx = (x: number) => x - hingeX;
    const lz = (z: number) => z - pivotZ;
    const c = sz * (leafW / 2 + 0.01);
    part(pivot, leaf, paint, lx(L / 2 - 0.012), 0.02, lz(c), Math.PI / 2);
    part(pivot, skin, paint, lx(L / 2 - 0.05), 0.02, lz(c));
    for (const o of [-0.22, 0.22]) {
      const z = c + o;
      const barGroup = new THREE.Group();
      barGroup.position.set(lx(barsX), 0, lz(z));
      pivot.add(barGroup);
      part(barGroup, bar, M.bars, 0, 0, 0);
      part(barGroup, handle, M.bars, 0.02, -0.25, sz * 0.2);
      doors.bars.push({ group: barGroup, side: sz });
      for (const y of [H / 2 - 0.2, -H / 2 + 0.2, 0.55, -0.55]) part(pivot, keeper, M.steelDark, lx(barsX - 0.005), y, lz(z));
    }
    // hinge knuckles stay on the corner post
    for (const y of [-0.95, -0.3, 0.35, 0.95]) add(hinge, M.steelDark, L / 2 + 0.01, y, sz * (W / 2 - 0.19));
  }

  // Stencilled markings on the right-hand door
  const mark = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshStandardMaterial({
      map: markings(CODES[kind], kind === "white"),
      transparent: true,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const right = doors.leaves.find((l) => l.side < 0)!.pivot;
  mark.position.set(L / 2 + 0.014 - right.position.x, 0.55, -(leafW / 2 + 0.01) - right.position.z);
  mark.rotation.y = Math.PI / 2;
  right.add(mark);
  group.userData.doors = doors;

  // Portline mark painted onto both long walls (follows the corrugation)
  if (kind === "white") {
    const logoLen = 6.0;
    const logoH = 1.5;
    const wallLen = L - 0.32;
    for (const s of [1, -1]) {
      const g = corrugatedPanel(wallLen, wallH, 0.278, depth, 1); // UVs in metres
      const tex = getJourneyMaterials().textures.logoTex.clone();
      tex.needsUpdate = true;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      // logo centred 2.2 m from the middle, toward the doors, on both sides
      const centreX = s > 0 ? 2.2 : -2.2; // panel-local (the −Z panel is rotated 180°)
      const u0 = centreX + wallLen / 2 - logoLen / 2;
      const v0 = wallH / 2 - logoH / 2 + 0.1;
      tex.repeat.set(1 / logoLen, 1 / logoH);
      tex.offset.set(-u0 / logoLen, -v0 / logoH);
      const mat = (M.logo as THREE.MeshStandardMaterial).clone();
      mat.map = tex;
      const m = new THREE.Mesh(g, mat);
      m.position.set(0, wallY, s * (W / 2 - depth + 0.0025));
      m.rotation.y = s > 0 ? 0 : Math.PI;
      m.renderOrder = 1;
      group.add(m);
    }
  }

  return group;
}
