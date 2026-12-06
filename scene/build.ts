/**
 * Builds the terminal and returns a "rig": references to everything that
 * moves. Nothing here animates the story by itself — applyState() places
 * the moving parts from the SceneState numbers (see timeline.ts).
 *
 * Realism comes from:
 *   • a real HDRI sky (CC0, Poly Haven) that lights and reflects on everything
 *   • scanned PBR materials (CC0): container steel, painted metal, asphalt, concrete
 *   • a reflective animated ocean (three's Water shader) with a ship wake
 *   • real-world proportions (ISO containers, ~140 m feeder ship, 60 m cranes)
 *   • optional GLB models that replace the procedural ship/crane/truck
 *     the moment you add them (see docs/ASSETS.md)
 */
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { Water } from "three/examples/jsm/objects/Water.js";
import type { Assets, ModelSlot, PBRSet } from "./assets";
import { COLORS, CONTAINER, LIGHT, WORLD } from "./config";
import { containerColorMap, containerNormalMap, textTexture, STENCIL } from "./textures";
import type { SceneState } from "./timeline";

type V3 = [number, number, number];

export type Rig = {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  sunDir: THREE.Vector3;
  frames: { ship: THREE.Matrix4; truck: THREE.Matrix4 };
  ship: THREE.Group;
  container: THREE.Group;
  truck: THREE.Group;
  wheels: THREE.Object3D[];
  crane: {
    trolley: THREE.Object3D;
    spreader: THREE.Object3D;
    cables: THREE.Mesh[];
    lockLamps: THREE.MeshStandardMaterial;
  };
  barrier: THREE.Object3D;
  wake: THREE.MeshBasicMaterial[];
  shipCurve: THREE.CatmullRomCurve3;
  truckCurve: THREE.CatmullRomCurve3;
  truckRouteLength: number;
  tick: (dt: number) => void;
  dispose: () => void;
};

/* ─── helpers ─── */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Make a colour map neutral grey (keeps dirt, scratches, rust detail) so it
 *  can be tinted to any paint colour. */
function neutralise(tex: THREE.Texture, brightness = 0.82) {
  const img = tex.image as CanvasImageSource & { width: number; height: number };
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  const scale = (brightness * 255) / (sum / (d.length / 4));
  for (let i = 0; i < d.length; i += 4) {
    const l = Math.min(255, (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) * scale);
    d[i] = d[i + 1] = d[i + 2] = l;
  }
  g.putImageData(data, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = tex.anisotropy;
  return t;
}

/** Container box with UVs in metres-per-tile, so corrugation has real spacing. */
function containerGeometry() {
  const { length: L, height: H, width: W } = CONTAINER;
  const g = new THREE.BoxGeometry(L, H, W);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // face order: +x, -x, +y, -y, +z, -z (4 verts each)
  const scaleU = [W / W, W / W, L / W, L / W, L / W, L / W];
  const scaleV = [1, 1, W / H, W / H, 1, 1];
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * scaleU[f], uv.getY(i) * scaleV[f]);
    }
  }
  return g;
}

/**
 * Rotate an equirectangular HDRI around the vertical axis so its sun sits
 * at LIGHT.sunHeading, and return the sun direction. Works on raw pixels,
 * so the light, the reflections and the background all agree.
 */
function alignHDRI(tex: THREE.DataTexture): THREE.Vector3 {
  const { width: W, height: Hh } = tex.image;
  const data = tex.image.data as Uint16Array | Float32Array;
  const half = tex.type === THREE.HalfFloatType;
  const read = (i: number) => (half ? THREE.DataUtils.fromHalfFloat((data as Uint16Array)[i]) : (data as Float32Array)[i]);
  let best = -1;
  let bx = 0;
  let by = 0;
  for (let y = 0; y < Hh / 2; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const i = (y * W + x) * 4;
      const l = 0.2126 * read(i) + 0.7152 * read(i + 1) + 0.0722 * read(i + 2);
      if (l > best) {
        best = l;
        bx = x;
        by = y;
      }
    }
  }
  // three.js equirect convention: u = atan2(z, x)/2π + 0.5, v = asin(y)/π + 0.5
  const elevation = Math.max(0.12, ((1 - (by + 0.5) / Hh) - 0.5) * Math.PI);
  const sunTheta = ((bx + 0.5) / W - 0.5) * Math.PI * 2;
  const wantTheta = Math.atan2(LIGHT.sunHeading[1], LIGHT.sunHeading[0]);
  const shift = Math.round(((wantTheta - sunTheta) / (Math.PI * 2)) * W);
  if (shift !== 0) {
    const copy = data.slice();
    const s = ((shift % W) + W) % W;
    for (let y = 0; y < Hh; y++) {
      for (let x = 0; x < W; x++) {
        const from = (y * W + x) * 4;
        const to = (y * W + ((x + s) % W)) * 4;
        data[to] = copy[from];
        data[to + 1] = copy[from + 1];
        data[to + 2] = copy[from + 2];
        data[to + 3] = copy[from + 3];
      }
    }
    tex.needsUpdate = true;
  }
  return new THREE.Vector3(
    Math.cos(elevation) * Math.cos(wantTheta),
    Math.sin(elevation),
    Math.cos(elevation) * Math.sin(wantTheta),
  ).normalize();
}

// Real container fleets: muted blues, maroons, greys, greens. Never orange.
const FLEET = ["#2c4f73", "#6b2b27", "#8d9398", "#d4d5ce", "#2f5c52", "#1f3047", "#76685a", "#4d5359", "#3c6e8f", "#a7a9a3"];

export function buildPort(
  renderer: THREE.WebGLRenderer,
  assets: Assets,
  opts: { shadows: boolean; reflections: boolean },
): Rig {
  const scene = new THREE.Scene();
  const rand = seeded(11);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const disposables: { dispose: () => void }[] = [unit];
  const keep = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);
  const { length: L, height: H, width: W } = CONTAINER;

  /* ─── Materials ─── */
  const anis = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const neutral: Partial<Record<keyof Assets["pbr"], THREE.Texture>> = {};
  for (const k of ["container", "steel", "hull"] as const) {
    if (assets.pbr[k]) neutral[k] = keep(neutralise(assets.pbr[k]!.color));
  }
  const withRepeat = (t: THREE.Texture, r: [number, number]) => {
    const c = keep(t.clone());
    c.repeat.set(...r);
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.anisotropy = anis;
    c.needsUpdate = true;
    return c;
  };
  /** PBR material from a scanned set, tinted to a paint colour. */
  const pbr = (
    set: PBRSet | undefined,
    neutralMap: THREE.Texture | undefined,
    color: string,
    repeat: [number, number],
    o: { metalness?: number; roughness?: number; normalScale?: number } = {},
  ) => {
    const m = keep(
      new THREE.MeshStandardMaterial({ color, metalness: o.metalness ?? 0.3, roughness: o.roughness ?? 1 }),
    );
    if (set) {
      m.map = withRepeat(neutralMap ?? set.color, repeat);
      m.normalMap = withRepeat(set.normal, repeat);
      m.roughnessMap = withRepeat(set.roughness, repeat);
      m.aoMap = withRepeat(set.ao, repeat);
      m.normalScale.setScalar(o.normalScale ?? 1);
    } else {
      m.roughness = 0.6;
    }
    return m;
  };
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const paint = (color: string, rough = 1, metal = 0.35) => {
    const key = `${color}|${rough}|${metal}`;
    if (!cache.has(key)) cache.set(key, pbr(assets.pbr.steel, neutral.steel, color, [2, 2], { metalness: metal, roughness: rough, normalScale: 0.6 }));
    return cache.get(key)!;
  };
  const plain = (color: string, rough = 0.7, metal = 0) => {
    const key = `plain|${color}|${rough}|${metal}`;
    if (!cache.has(key)) cache.set(key, keep(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })));
    return cache.get(key)!;
  };
  const glass = keep(new THREE.MeshStandardMaterial({ color: "#16232d", roughness: 0.05, metalness: 0.9 }));
  const rubber = plain("#141618", 0.92);
  const lamp = (intensity: number, color = "#fff1d6") =>
    keep(new THREE.MeshStandardMaterial({ color: "#1d1d1d", emissive: color, emissiveIntensity: intensity }));
  const dimLamp = lamp(0.8);
  const redBeacon = lamp(3, "#ff2a1a");

  const mesh = (geo: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, pos: V3, cast = true) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(...pos);
    m.castShadow = opts.shadows && cast;
    m.receiveShadow = opts.shadows;
    parent.add(m);
    return m;
  };
  const box = (parent: THREE.Object3D, size: V3, pos: V3, material: THREE.Material, cast = true) => {
    const m = mesh(unit, material, parent, pos, cast);
    m.scale.set(...size);
    return m;
  };
  const beam = (parent: THREE.Object3D, a: V3, b: V3, t: number, material: THREE.Material) => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const m = box(parent, [t, A.distanceTo(B), t], [0, 0, 0], material);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return m;
  };
  const cylGeo = new Map<string, THREE.CylinderGeometry>();
  const cyl = (parent: THREE.Object3D, r: number, h: number, pos: V3, material: THREE.Material, axis: "x" | "y" | "z" = "y", seg = 18) => {
    const key = `${r}|${h}|${axis}|${seg}`;
    if (!cylGeo.has(key)) {
      const g = keep(new THREE.CylinderGeometry(r, r, h, seg));
      if (axis === "x") g.rotateZ(Math.PI / 2);
      if (axis === "z") g.rotateX(Math.PI / 2);
      cylGeo.set(key, g);
    }
    return mesh(cylGeo.get(key)!, material, parent, pos);
  };
  const decal = (parent: THREE.Object3D, tex: THREE.Texture, size: [number, number], pos: V3, rot: V3 = [-Math.PI / 2, 0, 0], opacity = 0.85) => {
    keep(tex);
    const m = keep(
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    const d = mesh(keep(new THREE.PlaneGeometry(...size)), m, parent, pos, false);
    d.rotation.set(...rot);
    return d;
  };
  const words = (text: string, color = "#f1efe6", px = 170, align: CanvasTextAlign = "center") =>
    textTexture((g, w, h) => {
      g.fillStyle = color;
      g.font = STENCIL(px);
      g.textAlign = align;
      g.textBaseline = "middle";
      g.fillText(text, align === "center" ? w / 2 : 30, h / 2 + 8);
    });

  /* ─── Sky, sun, atmosphere ─── */
  let sunDir: THREE.Vector3;
  const pmrem = new THREE.PMREMGenerator(renderer);
  if (assets.hdri) {
    sunDir = alignHDRI(assets.hdri);
    assets.hdri.mapping = THREE.EquirectangularReflectionMapping;
    keep(assets.hdri);
    scene.background = assets.hdri;
    scene.environment = keep(pmrem.fromEquirectangular(assets.hdri)).texture;
  } else {
    // Fallback: physically based procedural sky
    const el = LIGHT.fallbackSunElevation;
    const th = Math.atan2(LIGHT.sunHeading[1], LIGHT.sunHeading[0]);
    sunDir = new THREE.Vector3(Math.cos(el) * Math.cos(th), Math.sin(el), Math.cos(el) * Math.sin(th));
    const sky = new Sky();
    sky.scale.setScalar(9000);
    sky.material.uniforms.sunPosition.value.copy(sunDir);
    sky.material.uniforms.turbidity.value = 4;
    sky.material.uniforms.rayleigh.value = 1.6;
    keep(sky.geometry);
    keep(sky.material);
    scene.add(sky);
    const env = new THREE.Scene();
    const sky2 = sky.clone();
    env.add(sky2);
    scene.environment = keep(pmrem.fromScene(env)).texture;
  }
  pmrem.dispose();
  scene.environmentIntensity = LIGHT.environment;
  scene.fog = new THREE.FogExp2(LIGHT.haze, LIGHT.hazeDensity);

  const sun = new THREE.DirectionalLight("#fff0dc", LIGHT.sunIntensity);
  sun.position.copy(sunDir).multiplyScalar(300);
  scene.add(sun, sun.target);
  if (opts.shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -95;
    sc.right = sc.top = 95;
    sc.near = 50;
    sc.far = 700;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.5;
  }

  /* ─── Ocean ─── */
  const waterGeo = keep(new THREE.PlaneGeometry(12000, 12000));
  let water: Water | null = null;
  let cheapWater: THREE.MeshStandardMaterial | null = null;
  if (opts.reflections && assets.waterNormals) {
    water = new Water(waterGeo, {
      textureWidth: 768,
      textureHeight: 768,
      waterNormals: assets.waterNormals,
      sunDirection: sunDir.clone(),
      sunColor: new THREE.Color("#fff1dc"),
      waterColor: new THREE.Color("#0a2533"),
      distortionScale: 2.6,
      fog: true,
    });
    water.material.uniforms.size.value = 1.6;
    keep(water.material);
    water.rotation.x = -Math.PI / 2;
    water.position.y = WORLD.waterY;
    scene.add(water);
  } else {
    cheapWater = keep(new THREE.MeshStandardMaterial({ color: "#0c2a3a", roughness: 0.12, metalness: 0.05 }));
    if (assets.waterNormals) {
      cheapWater.normalMap = withRepeat(assets.waterNormals, [220, 220]);
      cheapWater.normalScale.setScalar(0.5);
    }
    const w = new THREE.Mesh(waterGeo, cheapWater);
    w.rotation.x = -Math.PI / 2;
    w.position.y = WORLD.waterY;
    scene.add(w);
  }

  /* ─── Distant skyline across the water and inland ─── */
  const far = plain("#5d6d79", 0.95);
  const farDark = plain("#43525e", 0.95);
  box(scene, [5200, 14, 300], [-900, 2, -1750], far, false);
  for (let i = 0; i < 70; i++) {
    const h = 25 + rand() * rand() * 170;
    box(scene, [25 + rand() * 50, h, 30 + rand() * 30], [-3000 + rand() * 4200, h / 2 + 5, -1650 - rand() * 180], rand() < 0.5 ? far : farDark, false);
  }
  for (let i = 0; i < 9; i++) {
    const x = -2400 + i * 260 + rand() * 80;
    beam(scene, [x, 5, -1600], [x, 70, -1600], 4, farDark); // a distant terminal's cranes
    beam(scene, [x, 70, -1640], [x, 70, -1540], 4, farDark);
  }
  for (let i = 0; i < 40; i++) {
    const h = 20 + rand() * rand() * 120;
    box(scene, [30 + rand() * 50, h, 40], [-700 + rand() * 1500, h / 2, 650 + rand() * 500], rand() < 0.5 ? far : farDark, false);
  }
  for (const x of [-380, 420]) {
    cyl(scene, 4, 110, [x, 55, 820], farDark, "y", 12); // chimneys
  }

  /* ─── Quay & terminal surfaces ─── */
  const concrete = pbr(assets.pbr.concrete, undefined, "#c9c7c0", [1, 1], { metalness: 0, roughness: 1 });
  const asphalt = pbr(assets.pbr.asphalt, undefined, "#9a9a98", [1, 1], { metalness: 0, roughness: 1 });
  const slab = (mat: THREE.MeshStandardMaterial, w: number, d: number, pos: V3, tile: number) => {
    const g = keep(new THREE.PlaneGeometry(w, d));
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / tile), uv.getY(i) * (d / tile));
    const m = mesh(g, mat, scene, pos, false);
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  box(scene, [700, 3.4, 360], [0, -1.7, 180], plain("#56595a", 0.95), false); // quay body / sea wall
  slab(concrete, 700, 38, [0, 0.005, 19], 7); // apron
  slab(asphalt, 700, 322, [0, 0.005, 199], 9); // yard

  const white = plain("#e9e7de", 0.8);
  const yellow = plain("#d9b545", 0.8);
  const steelDark = paint("#3b4148", 0.9, 0.5);
  box(scene, [700, 0.02, 0.25], [0, 0.03, 0.6], yellow, false); // quay edge line
  for (const rz of [3, 27]) box(scene, [700, 0.18, 0.3], [0, 0.09, rz], steelDark, false); // crane rails
  for (let x = -320; x <= 320; x += 9) {
    box(scene, [4.5, 0.02, 0.18], [x, 0.03, 8], white, false);
    box(scene, [4.5, 0.02, 0.18], [x, 0.03, 18], white, false);
  }
  for (let x = -300; x <= 300; x += 14) {
    cyl(scene, 0.4, 0.9, [x, 0.45, 1.3], paint("#2a2e33", 0.9, 0.4), "y", 12); // bollards
    box(scene, [1, 2.2, 0.8], [x + 7, -1.4, -0.4], rubber, false); // fenders
  }
  decal(scene, words("BERTH 01"), [20, 5], [-38, 0.04, 32]);

  /* ─── Containers: shared geometry + material ─── */
  const cGeo = keep(containerGeometry());
  const containerMats = (() => {
    const set = assets.pbr.container;
    if (set) return pbr(set, neutral.container, "#ffffff", [1, 1], { metalness: 0.35, roughness: 1, normalScale: 1.3 });
    const m = keep(new THREE.MeshStandardMaterial({ map: keep(containerColorMap()), normalMap: keep(containerNormalMap()), roughness: 0.6, metalness: 0.3 }));
    return m;
  })();
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  /** One instanced mesh for a whole field of containers (one draw call). */
  const fleet = (parent: THREE.Object3D, slots: { pos: V3; color: string }[]) => {
    const im = keep(new THREE.InstancedMesh(cGeo, containerMats, slots.length));
    slots.forEach((s, i) => {
      im.setMatrixAt(i, m4.makeTranslation(...s.pos));
      im.setColorAt(i, col.set(s.color).multiplyScalar(0.85 + rand() * 0.3));
    });
    im.castShadow = opts.shadows;
    im.receiveShadow = opts.shadows;
    parent.add(im);
    return im;
  };
  const pick = () => FLEET[Math.floor(rand() * FLEET.length)];

  /* ─── Ship ─── */
  const hullPaint = pbr(assets.pbr.hull, neutral.hull, "#22313f", [6, 2], { metalness: 0.4, roughness: 0.9 });
  const antifoul = pbr(assets.pbr.hull, neutral.hull, "#7b2b25", [6, 1], { metalness: 0.2, roughness: 1 });
  const superWhite = paint("#e7e6e0", 0.8, 0.2);

  function buildShip(withHero: boolean) {
    const g = new THREE.Group();
    g.userData.proc = true;
    const shape = new THREE.Shape();
    // top view: x along the ship, shape-y = -world z
    shape.moveTo(-80, 24);
    shape.lineTo(36, 24);
    shape.bezierCurveTo(52, 24, 60, 19, 64, 14);
    shape.bezierCurveTo(60, 9, 52, 4, 36, 4);
    shape.lineTo(-80, 4);
    shape.bezierCurveTo(-83, 8, -83, 20, -80, 24);
    const extrude = (depth: number, y: number) => {
      const geo = keep(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 }));
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, y, 0);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 24, uv.getY(i) / 24);
      return geo;
    };
    mesh(extrude(12.5, -8.5), hullPaint, g, [0, 0, 0]);
    const boot = mesh(extrude(7.2, -9.2), antifoul, g, [0, 0, 0], false);
    boot.scale.set(1.002, 1, 1.004);
    // deck, hatch covers, rails
    box(g, [114, 0.3, 19.6], [-22, WORLD.deckY - 0.1, -14], paint("#3f474f", 1, 0.4), false);
    for (let k = -8; k <= 7; k++) box(g, [6.3, 0.5, 18], [k * 6.6, WORLD.deckY + 0.2, -14], paint("#4a535c", 1, 0.4), false);
    for (const rz of [-4.2, -23.8]) {
      box(g, [118, 0.06, 0.06], [-20, WORLD.deckY + 1.1, rz], steelDark, false);
      box(g, [118, 0.06, 0.06], [-20, WORLD.deckY + 0.6, rz], steelDark, false);
    }
    // lashing bridges between bays
    for (let k = -8; k < 7; k++) {
      const x = k * 6.6 + 3.3;
      box(g, [0.35, 0.3, 18], [x, WORLD.deckY + 5.4, -14], paint("#8a9095", 0.9, 0.5));
      for (const pz of [-5.4, -14, -22.6]) box(g, [0.3, 5.2, 0.3], [x, WORLD.deckY + 2.8, pz], paint("#8a9095", 0.9, 0.5), false);
    }
    // accommodation block + bridge + funnel (aft)
    const decks = 7;
    for (let d = 0; d < decks; d++) {
      const y = WORLD.deckY + d * 3;
      box(g, [12, 3, 17 - (d > 5 ? 2 : 0)], [-70, y + 1.5, -14], superWhite);
      box(g, [12.05, 0.9, 17.05 - (d > 5 ? 2 : 0)], [-70, y + 1.9, -14], glass, false); // window band
    }
    box(g, [6, 0.6, 26], [-66, WORLD.deckY + 21.3, -14], superWhite); // bridge wings
    box(g, [6.05, 1.4, 22], [-66, WORLD.deckY + 20.4, -14], glass, false);
    box(g, [4.5, 9, 5], [-77.5, WORLD.deckY + 25, -14], superWhite);
    box(g, [4.6, 1.5, 5.1], [-77.5, WORLD.deckY + 29.8, -14], plain("#141618"));
    beam(g, [-67, WORLD.deckY + 22, -14], [-67, WORLD.deckY + 30, -14], 0.4, superWhite); // radar mast
    box(g, [0.3, 0.3, 5], [-67, WORLD.deckY + 29, -14], superWhite);
    cyl(g, 1.3, 6.5, [-73, WORLD.deckY + 9, -3.2], superWhite, "x"); // lifeboat (white: orange is reserved for the hero box)
    beam(g, [58, WORLD.deckY, -14], [58, WORLD.deckY + 14, -14], 0.6, superWhite); // foremast
    decal(g, words("YARD ONE", "#f1efe6", 150, "left"), [16, 4], [34, 0.8, -3.98], [0, 0, 0], 0.95);

    // cargo
    const slots: { pos: V3; color: string }[] = [];
    for (let k = -8; k <= 7; k++) {
      for (let j = 0; j < 8; j++) {
        const z = -5.5 - 2.5 * j;
        if (k >= 6 && (j === 0 || j === 7)) continue; // the bow narrows
        let tiers = 2 + Math.floor(rand() * 4);
        if (k >= 6) tiers = Math.min(tiers, 3);
        if (k === 0 && j <= 1) tiers = 2; // keep the hero box visible from the quay side
        if (k === 0 && j === 2) tiers = withHero ? 2 : 3; // the hero sits on top of this stack
        for (let t = 0; t < tiers; t++) slots.push({ pos: [k * 6.6, WORLD.deckY + H / 2 + t * H, z], color: pick() });
      }
    }
    fleet(g, slots);

    // wake: foam trailing the stern + bow wave (opacity follows speed)
    const wakeMats: THREE.MeshBasicMaterial[] = [];
    const wakeTex = keep(
      textTexture(
        (c, w, h) => {
          c.clearRect(0, 0, w, h);
          for (let i = 0; i < 1600; i++) {
            const x = Math.random() * w;
            const spread = 0.1 + (x / w) * 0.9;
            const side = Math.random() < 0.5 ? -1 : 1;
            const centre = Math.random() < 0.45;
            const y = h / 2 + (centre ? (Math.random() - 0.5) * spread * h * 0.25 : side * spread * h * 0.45 + (Math.random() - 0.5) * 18);
            c.fillStyle = `rgba(255,255,255,${(1 - x / w) * (centre ? 0.35 : 0.5) * Math.random()})`;
            c.beginPath();
            c.ellipse(w - x, y, 2 + Math.random() * 10, 1 + Math.random() * 3, 0, 0, Math.PI * 2);
            c.fill();
          }
        },
        1024,
        256,
      ),
    );
    const wm = keep(new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, opacity: 0, depthWrite: false, fog: true }));
    wakeMats.push(wm);
    const wake = mesh(keep(new THREE.PlaneGeometry(320, 90)), wm, g, [-82 - 160, WORLD.waterY + 0.06, -14], false);
    wake.rotation.x = -Math.PI / 2;
    return { group: g, wakeMats };
  }

  const shipBuilt = buildShip(true);
  const ship = new THREE.Group();
  ship.add(shipBuilt.group);
  scene.add(ship);
  const ship2 = buildShip(false);
  ship2.group.position.set(225, 0, 0);
  scene.add(ship2.group);

  /* ─── Ship-to-shore cranes ─── */
  const craneBlue = paint("#33586f", 0.85, 0.45);
  const craneWhite = paint("#e9e8e1", 0.8, 0.35);
  function craneStructure() {
    const g = new THREE.Group();
    g.userData.proc = true;
    const top = 38;
    for (const lx of [-9, 9]) {
      for (const lz of [3, 27]) {
        box(g, [1.7, top, 1.7], [lx, top / 2, lz], craneBlue);
        box(g, [3, 1.8, 6], [lx, 0.9, lz], steelDark);
        for (const wx of [-1.9, -0.6, 0.6, 1.9]) cyl(g, 0.45, 0.6, [lx, 0.45, lz + wx], steelDark, "x", 12);
      }
      box(g, [1.3, 1.3, 24], [lx, 9, 15], craneBlue);
      box(g, [1.9, 2.2, 25.8], [lx, top, 15], craneBlue);
      beam(g, [lx, 10, 4], [lx, top - 1.5, 26], 0.7, craneBlue);
      beam(g, [lx, 10, 26], [lx, top - 1.5, 4], 0.7, craneBlue);
    }
    for (const lz of [3, 27]) box(g, [19.7, 2.2, 1.9], [0, top, lz], craneBlue);
    // boom (white) from over the water to the backreach
    for (const gx of [-2.6, 2.6]) {
      box(g, [1.1, 2.6, 90], [gx, 41, -3], craneWhite);
      box(g, [0.06, 0.06, 90], [gx + Math.sign(gx) * 1.1, 43.1, -3], steelDark, false);
    }
    for (let z = -46; z <= 40; z += 5) box(g, [6.2, 0.35, 0.35], [0, 42.4, z], craneWhite, false);
    for (const gx of [-2.6, 2.6]) {
      for (const pz of [9, 21]) box(g, [1.1, 18, 1.1], [gx, 51, pz], craneWhite);
      beam(g, [gx, 60, 9], [gx, 42.3, -47], 0.45, craneWhite);
      beam(g, [gx, 60, 21], [gx, 42.3, 41], 0.45, craneWhite);
      beam(g, [gx, 43, 9], [gx, 59, 21], 0.35, craneWhite);
    }
    box(g, [6.2, 1.1, 13], [0, 60.4, 15], craneWhite);
    cyl(g, 0.3, 0.5, [0, 61.2, 9], redBeacon, "y", 10);
    box(g, [8, 5.2, 12], [0, 45.2, 33], craneWhite); // machinery house
    box(g, [8.05, 0.6, 12.05], [0, 46.5, 33], craneBlue, false);
    // stairs up the land-side leg
    for (let i = 0; i < 8; i++) {
      const y0 = 1.5 + i * 4.5;
      beam(g, [10.4, y0, i % 2 ? 25 : 28.5], [10.4, y0 + 4.5, i % 2 ? 28.5 : 25], 0.2, steelDark);
    }
    // floodlights under the boom
    for (const z of [-30, -12, 6, 24]) {
      box(g, [1, 0.35, 0.7], [-3.6, 39.6, z], dimLamp, false);
      box(g, [1, 0.35, 0.7], [3.6, 39.6, z], dimLamp, false);
    }
    return g;
  }
  const craneProto = craneStructure();
  const cranes: THREE.Group[] = [];
  for (const x of [-66, WORLD.craneX, 66, 195]) {
    const holder = new THREE.Group();
    holder.position.x = x;
    holder.add(x === WORLD.craneX ? craneProto : craneProto.clone());
    scene.add(holder);
    cranes.push(holder);
  }
  const mainCrane = cranes[1];

  // Moving parts of the working crane (kept even if a crane GLB is added)
  const trolley = new THREE.Group();
  mainCrane.add(trolley);
  box(trolley, [6.4, 1.8, 4.8], [0, 0, 0], steelDark);
  box(trolley, [2.8, 2.8, 3.2], [-3.9, -2.7, -1.5], glass);
  box(trolley, [3, 0.3, 3.4], [-3.9, -1.2, -1.5], craneWhite);
  trolley.position.y = WORLD.craneTrolleyY;
  const spreader = new THREE.Group();
  mainCrane.add(spreader);
  const sprMat = paint("#c6b24a", 0.8, 0.4); // spreaders are yellow in real life
  for (const sz of [-1.1, 1.1]) box(spreader, [6.2, 0.5, 0.35], [0, 0.3, sz], sprMat);
  box(spreader, [1.2, 0.5, 2.6], [-2.6, 0.3, 0], sprMat);
  box(spreader, [1.2, 0.5, 2.6], [2.6, 0.3, 0], sprMat);
  box(spreader, [2.6, 1.1, 2.8], [0, 0.85, 0], steelDark); // headblock
  const lockLamps = keep(new THREE.MeshStandardMaterial({ color: "#222", emissive: "#ffb020", emissiveIntensity: 2 }));
  for (const lx of [-2.9, 2.9]) for (const lz of [-1.1, 1.1]) box(spreader, [0.2, 0.2, 0.2], [lx, 0.7, lz], lockLamps, false);
  const cableMat = plain("#1b1e22", 0.4, 0.8);
  const cables: THREE.Mesh[] = [];
  for (const cx of [-1.2, 1.2]) for (const cz of [-1.1, 1.1]) {
    const c = box(mainCrane, [0.06, 1, 0.06], [cx, 0, cz], cableMat, false);
    c.userData.offset = [cx, cz];
    cables.push(c);
  }
  // parked spreaders on the other cranes
  for (const c of cranes) {
    if (c === mainCrane) continue;
    const sp = new THREE.Group();
    for (const sz of [-1.1, 1.1]) box(sp, [6.2, 0.5, 0.35], [0, 0.3, sz], sprMat);
    box(sp, [2.6, 1.1, 2.8], [0, 0.85, 0], steelDark);
    sp.position.set(0, 28, 10);
    c.add(sp);
    box(c, [6.4, 1.8, 4.8], [0, WORLD.craneTrolleyY, 10], steelDark);
    for (const cx of [-1.2, 1.2]) box(c, [0.06, WORLD.craneTrolleyY - 29.8, 0.06], [cx, (WORLD.craneTrolleyY + 29.8) / 2, 10], cableMat, false);
  }

  /* ─── Yard: blocks, RTGs, light towers ─── */
  const yardSlots: { pos: V3; color: string }[] = [];
  const blockZ = [42, 66, 90, 114];
  const addBlock = (kFrom: number, kTo: number) => {
    for (let k = kFrom; k <= kTo; k++) {
      for (const z0 of blockZ) {
        for (let j = 0; j < 6; j++) {
          if (rand() < 0.06) continue;
          const tiers = 1 + Math.floor(rand() * 4);
          for (let t = 0; t < tiers; t++) yardSlots.push({ pos: [k * 6.6, H / 2 + t * H, z0 + j * 2.6], color: pick() });
        }
      }
    }
  };
  addBlock(-23, 3); // x ≈ -152 … 20
  addBlock(11, 26); // x ≈ 73 … 172
  fleet(scene, yardSlots);
  for (const z0 of blockZ) {
    for (const [a, b] of [
      [-156, 23],
      [69, 175],
    ]) {
      box(scene, [b - a, 0.02, 0.15], [(a + b) / 2, 0.03, z0 - 1.9], white, false);
      box(scene, [b - a, 0.02, 0.15], [(a + b) / 2, 0.03, z0 + 14.9], white, false);
    }
  }
  const rtgMat = paint("#e3e2da", 0.85, 0.35);
  const rtg = (x: number, z0: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, 0);
    const z1 = z0 - 3.2;
    const z2 = z0 + 16.8;
    const h = 18;
    for (const lx of [-3.6, 3.6]) {
      for (const lz of [z1, z2]) {
        box(g, [1, h, 1], [lx, h / 2 + 1.2, lz], rtgMat);
        for (const tz of [-1, 1]) cyl(g, 0.75, 0.8, [lx, 0.75, lz + tz], rubber, "x", 16);
        box(g, [1.6, 0.9, 3.4], [lx, 1.6, lz], steelDark);
      }
      box(g, [1, 1.6, z2 - z1 + 1], [lx, h + 0.6, (z1 + z2) / 2], rtgMat);
    }
    for (const lz of [z1, z2]) box(g, [8.2, 1.6, 1], [0, h + 0.6, lz], rtgMat);
    box(g, [8, 1.2, 3], [0, h + 1.9, z0 + 6], steelDark);
    box(g, [2.4, 2.4, 3.2], [-5, h - 3, z2], glass);
    box(g, [3, 3, 5], [5.2, 4, z1 + 2], paint("#9aa3aa"));
    scene.add(g);
  };
  rtg(-40, 66);
  rtg(-112, 90);
  rtg(128, 42);
  rtg(-20, 114);

  const mast = (x: number, z: number) => {
    cyl(scene, 0.45, 36, [x, 18, z], paint("#8a9196", 0.9, 0.6), "y", 10);
    box(scene, [5, 0.4, 0.4], [x, 36.2, z], steelDark);
    for (const dx of [-1.8, -0.6, 0.6, 1.8]) box(scene, [0.9, 0.7, 0.4], [x + dx, 35.5, z + 0.3], dimLamp, false);
  };
  for (const [x, z] of [
    [24, 58],
    [24, 110],
    [68, 82],
    [68, 134],
    [-100, 34],
    [120, 34],
    [-130, 34],
  ])
    mast(x, z);

  /* ─── Truck route markings ─── */
  const truckCurve = new THREE.CatmullRomCurve3(
    WORLD.truckPath.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "centripetal",
  );
  const truckRouteLength = truckCurve.getLength();
  const dash = new THREE.Vector3();
  const tan = new THREE.Vector3();
  for (let s = 6; s < truckRouteLength - 10; s += 7) {
    const u = s / truckRouteLength;
    truckCurve.getPointAt(u, dash);
    truckCurve.getTangentAt(u, tan);
    const d = box(scene, [3.2, 0.02, 0.16], [dash.x, 0.03, dash.z], white, false);
    d.rotation.y = Math.atan2(-tan.z, tan.x);
  }

  /* ─── Gate complex ─── */
  const gz = WORLD.gateZ;
  const gateWhite = paint("#dcdcd4", 0.85, 0.3);
  for (const px of [30, 40, 52, 62]) box(scene, [0.8, 7.2, 0.8], [px, 3.6, gz], gateWhite);
  box(scene, [36, 0.8, 12], [46, 7.6, gz], gateWhite);
  box(scene, [36.1, 0.6, 12.1], [46, 7.1, gz], plain("#2a2f35"), false);
  decal(scene, words("GATE 03  ·  EXIT", "#f1efe6", 120), [16, 4], [46, 6, gz - 6.06], [0, Math.PI, 0], 1);
  decal(scene, words("GATE 03", "#f1efe6", 130), [12, 3], [46, 6, gz + 6.06], [0, 0, 0], 1);
  for (const bx of [35, 57]) {
    box(scene, [3.4, 3, 3], [bx, 1.5, gz], plain("#c9cbc5", 0.6));
    box(scene, [3.45, 1.1, 2.2], [bx, 2.1, gz], glass, false);
  }
  const barrier = new THREE.Group();
  barrier.position.set(41.2, 1.2, gz - 2);
  for (let i = 0; i < 4; i++) box(barrier, [2, 0.2, 0.2], [1 + i * 2, 0, 0], i % 2 ? white : plain("#b3352b", 0.6), false);
  scene.add(barrier);
  box(scene, [0.6, 1.3, 0.6], [41.2, 0.65, gz - 2], gateWhite);
  // perimeter fence
  for (const [a, b] of [
    [-170, 29],
    [63, 190],
  ]) {
    box(scene, [b - a, 0.08, 0.08], [(a + b) / 2, 2.2, gz], steelDark, false);
    box(scene, [b - a, 0.08, 0.08], [(a + b) / 2, 1.2, gz], steelDark, false);
    for (let x = a; x <= b; x += 4) box(scene, [0.12, 2.4, 0.12], [x, 1.2, gz], steelDark, false);
  }

  /* ─── Warehouses + admin building ─── */
  const shedWall = pbr(assets.pbr.container, neutral.container, "#c3c6c4", [1, 1], { metalness: 0.4, roughness: 1 });
  const roof = paint("#5a6066", 0.9, 0.5);
  const shed = (x: number, z: number, w: number, d: number) => {
    const g = new THREE.Group();
    g.userData.proc = true;
    g.position.set(x, 0, z);
    const wall = new THREE.Mesh(keep(new THREE.BoxGeometry(w, 14, d)), shedWall);
    const uv = wall.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / 2.5), uv.getY(i) * (14 / 2.6));
    wall.position.y = 7;
    wall.castShadow = wall.receiveShadow = opts.shadows;
    g.add(wall);
    const r = box(g, [w + 1, 0.6, d / 2 + 1.5], [0, 15.3, -d / 4], roof);
    r.rotation.x = 0.12;
    const r2 = box(g, [w + 1, 0.6, d / 2 + 1.5], [0, 15.3, d / 4], roof);
    r2.rotation.x = -0.12;
    for (let dx = -w / 2 + 8; dx < w / 2 - 4; dx += 12) box(g, [6, 6.5, 0.2], [dx, 3.25, -d / 2 - 0.1], plain("#2b3035"), false);
    scene.add(g);
    return g;
  };
  const sheds = [shed(-120, 200, 64, 40), shed(-45, 200, 64, 40), shed(110, 200, 70, 40), shed(-82, 250, 140, 36)];
  const admin = new THREE.Group();
  admin.position.set(88, 0, 162);
  for (let f = 0; f < 3; f++) {
    box(admin, [26, 3.6, 12], [0, 1.8 + f * 3.8, 0], plain("#d7d6d0", 0.6));
    box(admin, [26.1, 1.6, 12.1], [0, 2.2 + f * 3.8, 0], glass, false);
  }
  scene.add(admin);

  /* ─── Truck: tractor + 20 ft skeletal chassis ─── */
  const truck = new THREE.Group();
  const truckBody = new THREE.Group();
  truckBody.userData.proc = true;
  truck.add(truckBody);
  scene.add(truck);
  const chassis = paint("#24292f", 0.85, 0.5);
  const cabPaint = paint("#1d3a52", 0.55, 0.4); // deep ocean-blue cab
  const deck = WORLD.truck.deckY;
  for (const rz of [-0.5, 0.5]) box(truckBody, [7.2, 0.35, 0.22], [0.4, deck - 0.2, rz], chassis);
  for (const fx of [-3, -1, 1, 3]) box(truckBody, [0.22, 0.3, 2.4], [fx, deck - 0.12, 0], chassis);
  for (const cx of [-3.03, 3.03]) for (const cz of [-1.1, 1.1]) box(truckBody, [0.3, 0.35, 0.3], [cx, deck + 0.05, cz], chassis);
  for (const gz2 of [-1.05, 1.05]) box(truckBody, [2.8, 0.08, 0.55], [-2.3, 1.35, gz2], chassis);
  box(truckBody, [0.12, 1.1, 0.12], [1.6, 0.65, 0.85], chassis);
  box(truckBody, [0.12, 1.1, 0.12], [1.6, 0.65, -0.85], chassis);
  // tractor unit
  box(truckBody, [5.2, 0.45, 1.1], [6.6, 1.05, 0], chassis);
  box(truckBody, [1.4, 0.18, 1.5], [5.1, 1.35, 0], chassis); // fifth wheel
  box(truckBody, [2.3, 2.6, 2.5], [8.2, 2.6, 0], cabPaint);
  box(truckBody, [1.9, 0.6, 2.4], [8, 4.2, 0], cabPaint);
  box(truckBody, [0.07, 1.05, 2.15], [9.36, 3.05, 0], glass, false);
  box(truckBody, [1.3, 0.85, 0.05], [8.3, 3.05, 1.26], glass, false);
  box(truckBody, [1.3, 0.85, 0.05], [8.3, 3.05, -1.26], glass, false);
  box(truckBody, [0.15, 0.55, 2.45], [9.42, 1.2, 0], plain("#9ea4a8", 0.3, 0.9)); // bumper
  box(truckBody, [0.1, 0.9, 1.7], [9.38, 1.95, 0], plain("#2a2e33", 0.5, 0.6)); // grille
  for (const hz of [-0.95, 0.95]) {
    box(truckBody, [0.06, 0.18, 0.35], [9.45, 1.55, hz], lamp(1.5), false);
    box(truckBody, [0.5, 0.08, 0.08], [9.5, 3.6, hz * 1.55], chassis, false);
    box(truckBody, [0.1, 0.5, 0.25], [9.72, 3.3, hz * 1.55], plain("#1d1d1d"), false);
  }
  for (const tz of [-0.95, 0.95]) box(truckBody, [0.06, 0.2, 0.3], [-3.3, 1.15, tz], lamp(1.2, "#ff2a1a"), false);
  cyl(truckBody, 0.35, 1.4, [6.6, 1.15, -1.1], plain("#b8bec2", 0.3, 0.9), "x");
  cyl(truckBody, 0.1, 2.4, [7, 3.6, -1.05], plain("#b8bec2", 0.3, 0.9));
  // wheels: tyre + rim, rolled by distance travelled
  const tyreGeo = keep(new THREE.CylinderGeometry(0.52, 0.52, 0.32, 24));
  tyreGeo.rotateX(Math.PI / 2);
  const rimGeo = keep(new THREE.CylinderGeometry(0.3, 0.3, 0.34, 10));
  rimGeo.rotateX(Math.PI / 2);
  const rim = plain("#9aa0a4", 0.35, 0.85);
  const wheels: THREE.Object3D[] = [];
  for (const [wx, dual] of [
    [-2.9, true],
    [-1.6, true],
    [5.7, true],
    [6.95, true],
    [8.4, false],
  ] as [number, boolean][]) {
    for (const side of [-1, 1]) {
      const offsets = dual ? [0.78, 1.12] : [1.05];
      for (const o of offsets) {
        const w = new THREE.Group();
        w.position.set(wx, 0.52, side * o);
        mesh(tyreGeo, rubber, w, [0, 0, 0]);
        mesh(rimGeo, rim, w, [0, 0, 0], false);
        truckBody.add(w);
        wheels.push(w);
      }
    }
  }

  /* ─── THE orange container ─── */
  const container = new THREE.Group();
  container.userData.proc = true;
  scene.add(container);
  const heroMat = (() => {
    const set = assets.pbr.container;
    const m = set
      ? pbr(set, neutral.container, COLORS.orange, [1, 1], { metalness: 0.3, roughness: 1, normalScale: 1.3 })
      : keep(new THREE.MeshStandardMaterial({ color: COLORS.orange, map: keep(containerColorMap()), normalMap: keep(containerNormalMap()), roughness: 0.55, metalness: 0.25 }));
    return m;
  })();
  mesh(cGeo, heroMat, container, [0, 0, 0]);
  const casting = plain("#2b2c2e", 0.6, 0.6);
  for (const cx of [-1, 1]) for (const cy of [-1, 1]) for (const cz of [-1, 1])
    box(container, [0.2, 0.18, 0.2], [cx * (L / 2 - 0.08), cy * (H / 2 - 0.07), cz * (W / 2 - 0.08)], casting, false);
  const bar = paint(COLORS.orange, 0.7, 0.5);
  for (const bz of [-0.95, -0.38, 0.38, 0.95]) {
    cyl(container, 0.035, H - 0.25, [L / 2 + 0.06, 0, bz], bar, "y", 8);
    box(container, [0.07, 0.06, 0.32], [L / 2 + 0.1, -0.15, bz + 0.13], casting, false);
    for (const hy of [-0.95, 0.95]) box(container, [0.06, 0.12, 0.12], [L / 2 + 0.06, hy, bz], casting, false);
  }
  for (const hy of [-0.9, 0, 0.9]) for (const hz of [-1.16, 1.16]) box(container, [0.08, 0.22, 0.1], [L / 2 + 0.05, hy, hz], casting, false); // hinges
  const code = (side: number) =>
    decal(
      container,
      textTexture((c, w, h) => {
        c.fillStyle = "#f3f1ea";
        c.font = '700 96px "Arial", sans-serif';
        c.textBaseline = "middle";
        c.fillText("YRDU 014701 4", 24, h / 2 - 30);
        c.font = '600 64px "Arial", sans-serif';
        c.fillText("22G1", 24, h / 2 + 60);
      }),
      [2.6, 0.65],
      [side * 1.4, H / 2 - 0.55, side * (W / 2 + 0.015)],
      [0, side < 0 ? Math.PI : 0, 0],
      0.95,
    );
  code(1);
  code(-1);

  /* ─── Optional GLB models: replace procedural parts when present ─── */
  const attach = (slot: ModelSlot, holders: THREE.Object3D[]) => {
    const m = assets.models[slot];
    if (!m) return;
    holders.forEach((holder, i) => {
      const root = i === 0 ? m.gltf.scene : m.gltf.scene.clone(true);
      root.scale.setScalar(m.entry.scale ?? 1);
      root.rotation.y = THREE.MathUtils.degToRad(m.entry.rotationY ?? 0);
      root.position.set(...(m.entry.offset ?? [0, 0, 0]));
      root.traverse((o) => {
        const me = o as THREE.Mesh;
        if (me.isMesh) {
          me.castShadow = opts.shadows;
          me.receiveShadow = opts.shadows;
          if (m.entry.tint && me.material) {
            const mats = Array.isArray(me.material) ? me.material : [me.material];
            mats.forEach((mm) => (mm as THREE.MeshStandardMaterial).color?.set(m.entry.tint!));
          }
        }
      });
      holder.children.filter((c) => c.userData.proc).forEach((c) => (c.visible = false));
      holder.add(root);
    });
  };
  attach("ship", [ship]);
  attach("crane", cranes);
  attach("truck", [truck]);
  attach("container", [container]);
  attach("warehouse", sheds);

  /* ─── Ship path ─── */
  const shipCurve = new THREE.CatmullRomCurve3(
    WORLD.shipPath.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "centripetal",
  );

  let time = 0;
  return {
    scene,
    sun,
    sunDir,
    frames: { ship: new THREE.Matrix4(), truck: new THREE.Matrix4() },
    ship,
    container,
    truck,
    wheels,
    crane: { trolley, spreader, cables, lockLamps },
    barrier,
    wake: shipBuilt.wakeMats,
    shipCurve,
    truckCurve,
    truckRouteLength,
    tick: (dt) => {
      time += dt;
      if (water) water.material.uniforms.time.value += dt * 0.45;
      if (cheapWater?.normalMap) cheapWater.normalMap.offset.set(time * 0.004, time * 0.0025);
      for (const m of shipBuilt.wakeMats) if (m.map) m.map.offset.x = (time * 0.02) % 1;
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
      (water?.material.uniforms.mirrorSampler.value as THREE.Texture | undefined)?.dispose();
    },
  };
}

/* ─── State → objects (the only place moving parts are positioned) ─── */
const v = new THREE.Vector3();
const tangent = new THREE.Vector3();
const q = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);
const one = new THREE.Vector3(1, 1, 1);
const local = new THREE.Vector3();

export function applyState(rig: Rig, s: SceneState) {
  const { height: H } = CONTAINER;

  // Ship along its voyage, heading along the path
  rig.shipCurve.getPointAt(s.ship, v);
  rig.shipCurve.getTangentAt(Math.min(s.ship, 0.999), tangent);
  const shipYaw = s.ship >= 1 ? 0 : Math.atan2(-tangent.z, tangent.x);
  q.setFromAxisAngle(up, shipYaw);
  rig.ship.position.copy(v);
  rig.ship.quaternion.copy(q);
  rig.frames.ship.compose(v, q, one);
  for (const m of rig.wake) m.opacity = Math.min(0.85, Math.max(0, (1 - s.ship) * 1.6 - 0.05));

  // Crane trolley, spreader, cables (with a small pendulum sway in transit)
  const sway = Math.sin(s.travel * Math.PI * 2) * -0.6 * Math.sin(s.travel * Math.PI);
  rig.crane.trolley.position.z = s.trolleyZ;
  rig.crane.spreader.position.set(0, s.spreaderY, s.trolleyZ + (s.carrier === 1 ? sway : 0));
  const top = WORLD.craneTrolleyY - 0.9;
  for (const c of rig.crane.cables) {
    const [cx, cz] = c.userData.offset as [number, number];
    const a = new THREE.Vector3(cx, top, s.trolleyZ + cz);
    const b = new THREE.Vector3(cx * 0.6, s.spreaderY + 1.4, rig.crane.spreader.position.z + cz * 0.6);
    c.position.copy(a).add(b).multiplyScalar(0.5);
    c.scale.y = a.distanceTo(b);
    c.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
  }
  const locked = Math.round(s.carrier) === 1;
  rig.crane.lockLamps.emissive.set(locked ? "#3dff6e" : "#ffb020");

  // Truck along its route; wheels roll by the real distance travelled
  rig.truckCurve.getPointAt(s.truck, v);
  rig.truckCurve.getTangentAt(Math.min(s.truck, 0.999), tangent);
  q.setFromAxisAngle(up, Math.atan2(-tangent.z, tangent.x));
  rig.truck.position.copy(v);
  rig.truck.quaternion.copy(q);
  rig.frames.truck.compose(v, q, one);
  const roll = -(s.truck * rig.truckRouteLength) / 0.52;
  for (const w of rig.wheels) w.rotation.z = roll;
  // Gate barrier lifts as the truck approaches
  const toGate = WORLD.gateZ - v.z;
  rig.barrier.rotation.z = THREE.MathUtils.clamp((40 - toGate) / 18, 0, 1) * 1.45;

  // Who holds the container?
  const c = rig.container;
  switch (Math.round(s.carrier)) {
    case 0: // on deck: ride with the ship
      local.set(WORLD.craneX, WORLD.slot.bottomY + H / 2, WORLD.slot.z).applyMatrix4(rig.frames.ship);
      c.position.copy(local);
      c.quaternion.setFromAxisAngle(up, shipYaw);
      break;
    case 1: // hanging from the spreader
      c.position.set(WORLD.craneX, s.spreaderY - H / 2, rig.crane.spreader.position.z);
      c.quaternion.identity();
      break;
    default: // on the trailer
      local.set(0, WORLD.truck.deckY + H / 2, 0).applyMatrix4(rig.frames.truck);
      c.position.copy(local);
      c.quaternion.copy(q);
  }
}

/** Keep the shadow map centred on what the camera is looking at. */
export function followShadow(rig: Rig, target: THREE.Vector3) {
  rig.sun.target.position.copy(target);
  rig.sun.position.copy(target).addScaledVector(rig.sunDir, 320);
}
