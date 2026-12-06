/**
 * Destination: a minimal white industrial warehouse with an open loading dock.
 * Built procedurally to real proportions: insulated sheet cladding, a raised
 * concrete dock platform (1.2 m, truck-bed height), insulated sectional doors,
 * rubber dock bumpers, a cantilevered canopy, orange safety markings, steel
 * bollards and Portline branding. No sky, trees or city: just the building
 * on the white stage.
 *
 * Everything is positioned from JOURNEY_LAYOUT.dock (derived from where the
 * truck route ends), so the parked trailer is always centred on its bay.
 */
import * as THREE from "three";
import { JOURNEY_LAYOUT } from "@/lib/journeyAnimation";
import { meterBox } from "./geometry";
import { getJourneyMaterials } from "./materials";

const PLATFORM_H = 1.2;
const PLATFORM_D = 3.5;
const BAY_PITCH = 5;
const BAYS = [0, 1, 2, 3, 4, 5, 6]; // the journey's truck takes bay 0 (west end)
const DOOR_W = 3.2;
const DOOR_H = 3.4;
const BUILDING_H = 11.5;
const BUILDING_D = 34;

function box(parent: THREE.Object3D, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, opts: { cast?: boolean; tile?: number } = {}) {
  const m = new THREE.Mesh(meterBox(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), opts.tile), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildWarehouse(): THREE.Group {
  const M = getJourneyMaterials().materials;
  const { bayX, edgeZ } = JOURNEY_LAYOUT.dock;
  const root = new THREE.Group();
  root.name = "Warehouse";

  const facadeZ = edgeZ - PLATFORM_D;
  const x0 = bayX + BAYS[0] * BAY_PITCH - 11;
  const x1 = bayX + BAYS[BAYS.length - 1] * BAY_PITCH + 12;

  /* Building shell */
  box(root, x0, x1, 0, BUILDING_H, facadeZ - BUILDING_D, facadeZ, M.cladding);
  // parapet flashing + base course
  box(root, x0 - 0.08, x1 + 0.08, BUILDING_H, BUILDING_H + 0.35, facadeZ - BUILDING_D - 0.08, facadeZ + 0.08, M.claddingPlain);
  box(root, x0 - 0.03, x1 + 0.03, 0, 0.5, facadeZ - BUILDING_D - 0.03, facadeZ + 0.03, M.concrete, { cast: false });
  // horizontal panel joint + ribbon glazing above the canopy
  box(root, x0, x1, 7.05, 7.11, facadeZ, facadeZ + 0.03, M.shelter, { cast: false });
  box(root, x0 + 3, x1 - 3, 7.6, 8.3, facadeZ, facadeZ + 0.04, M.glass, { cast: false });

  /* Dock platform (cast concrete) */
  const px0 = bayX + BAYS[0] * BAY_PITCH - 6;
  const px1 = bayX + BAYS[BAYS.length - 1] * BAY_PITCH + 5;
  box(root, px0, px1, 0, PLATFORM_H, facadeZ, edgeZ, M.concrete);
  // safety: orange/white stripe on the edge face, orange line on the deck
  const stripe = box(root, px0, px1, PLATFORM_H - 0.16, PLATFORM_H, edgeZ, edgeZ + 0.012, M.safetyStripe, { cast: false, tile: 1.6 });
  stripe.renderOrder = 1;
  box(root, px0, px1, PLATFORM_H, PLATFORM_H + 0.004, edgeZ - 0.42, edgeZ - 0.3, M.markingOrange, { cast: false });
  // steps at the west end
  for (let i = 0; i < 5; i++) {
    const h = (PLATFORM_H / 5) * (i + 1);
    box(root, px0 - 1.6 + i * 0.3, px0, 0, h, edgeZ - 1.6, edgeZ - 0.2, M.concrete, { cast: false });
  }

  /* Canopy over the doors */
  box(root, px0 + 1, px1 - 1, 5.75, 6.0, facadeZ, edgeZ + 0.4, M.claddingPlain);
  box(root, px0 + 1, px1 - 1, 5.6, 5.75, edgeZ + 0.2, edgeZ + 0.4, M.claddingPlain);

  /* Bays: sectional doors, frames, bumpers, bollards, ground guides */
  const doorGeo = new THREE.PlaneGeometry(DOOR_W, DOOR_H);
  const bollardGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.15, 20);
  const capGeo = new THREE.SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const bollard = (x: number, y: number, z: number) => {
    const b = new THREE.Mesh(bollardGeo, M.safetyOrange);
    b.position.set(x, y + 0.575, z);
    b.castShadow = true;
    b.receiveShadow = true;
    root.add(b);
    const c = new THREE.Mesh(capGeo, M.safetyOrange);
    c.position.set(x, y + 1.15, z);
    root.add(c);
  };

  for (const k of BAYS) {
    const cx = bayX + k * BAY_PITCH;
    const door = new THREE.Mesh(doorGeo, M.sectional);
    door.position.set(cx, PLATFORM_H + DOOR_H / 2, facadeZ + 0.03);
    door.receiveShadow = true;
    root.add(door);
    // frame (steel angle) + header box
    box(root, cx - DOOR_W / 2 - 0.14, cx - DOOR_W / 2, PLATFORM_H, PLATFORM_H + DOOR_H + 0.1, facadeZ, facadeZ + 0.12, M.shelter);
    box(root, cx + DOOR_W / 2, cx + DOOR_W / 2 + 0.14, PLATFORM_H, PLATFORM_H + DOOR_H + 0.1, facadeZ, facadeZ + 0.12, M.shelter);
    box(root, cx - DOOR_W / 2 - 0.14, cx + DOOR_W / 2 + 0.14, PLATFORM_H + DOOR_H, PLATFORM_H + DOOR_H + 0.38, facadeZ, facadeZ + 0.3, M.claddingPlain);
    // dock leveller lip at the edge
    box(root, cx - 1.0, cx + 1.0, PLATFORM_H - 0.02, PLATFORM_H + 0.012, edgeZ - 0.5, edgeZ + 0.02, M.steelDark, { cast: false });
    // rubber bumpers on the edge face
    for (const s of [-1, 1]) box(root, cx + s * 1.05 - 0.13, cx + s * 1.05 + 0.13, 0.62, 1.08, edgeZ, edgeZ + 0.14, M.dockRubber);
    // bollards between bays (ground) + bay guide lines on the apron
    if (k !== BAYS[BAYS.length - 1]) {
      bollard(cx + BAY_PITCH / 2, 0, edgeZ + 0.55);
      box(root, cx + BAY_PITCH / 2 - 0.06, cx + BAY_PITCH / 2 + 0.06, 0.004, 0.008, edgeZ + 1.2, edgeZ + 19, M.markingOrange, { cast: false });
    }
  }
  bollard(px0 + 0.4, PLATFORM_H, edgeZ - 0.4);
  bollard(px1 - 0.4, PLATFORM_H, edgeZ - 0.4);

  /* Portline branding on the facade */
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.75), M.logo);
  logo.position.set((x0 + x1) / 2 + 2, 9.55, facadeZ + 0.05);
  root.add(logo);

  /* Concrete apron (the yard between the road and the dock) */
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M.apron);
  const ax0 = x0 - 14;
  const ax1 = x1 + 18;
  const az0 = edgeZ;
  const az1 = JOURNEY_LAYOUT.truckLaneZ + 16;
  apron.scale.set(ax1 - ax0, az1 - az0, 1);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set((ax0 + ax1) / 2, 0.002, (az0 + az1) / 2);
  apron.receiveShadow = true;
  // concrete tile UVs in metres
  const uv = apron.geometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (ax1 - ax0)) / 6, (uv.getY(i) * (az1 - az0)) / 6);
  root.add(apron);

  return root;
}

/**
 * Road markings for the chapter 03 run: solid edge lines and a dashed centre
 * line (UK/EU 3 m dash, 6 m gap). They're static in the world, so they stream
 * past opposite to the truck while the camera tracks it.
 */
export function buildRoadMarkings(): { group: THREE.Group; material: THREE.MeshStandardMaterial } {
  const M = getJourneyMaterials().materials;
  const material = M.marking as THREE.MeshStandardMaterial;
  const group = new THREE.Group();
  group.name = "RoadMarkings";
  const { truckLaneZ: lane, roadStartX } = JOURNEY_LAYOUT;
  const end = JOURNEY_LAYOUT.dock.bayX - 40;
  const len = end - roadStartX;
  const strip = (z: number, w: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, w), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set(roadStartX + len / 2, 0.006, z);
    m.receiveShadow = true;
    group.add(m);
  };
  strip(lane + 2.1, 0.16); // near edge (in front of the truck)
  strip(lane - 5.9, 0.16); // far edge
  const count = Math.floor(len / 9);
  const dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(3, 0.14), material, count);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  for (let i = 0; i < count; i++) {
    m4.compose(new THREE.Vector3(roadStartX + 1.5 + i * 9, 0.006, lane - 1.9), q, new THREE.Vector3(1, 1, 1));
    dashes.setMatrixAt(i, m4);
  }
  dashes.receiveShadow = true;
  group.add(dashes);
  return { group, material };
}
