/**
 * Geometry builders for the journey scene: real trapezoidal corrugation,
 * lathe-profiled tyres with tread lugs, and small helpers.
 */
import * as THREE from "three";

/**
 * Trapezoidal corrugated sheet in the XY plane, ribs vertical, bulging toward +Z.
 * Flat-shaded quads so the folds catch light like pressed steel.
 * UVs are in metres / tile so the scanned weathering keeps real scale.
 */
export function corrugatedPanel(length: number, height: number, pitch = 0.278, depth = 0.036, tile = 2.4) {
  const ribs = Math.max(1, Math.round(length / pitch));
  const p = length / ribs;
  // profile within one pitch: inner flat, slope, outer flat, slope
  const f = [0, 0.3, 0.48, 0.82, 1];
  const zf = [0, 0, depth, depth, 0];
  const xs: number[] = [];
  const zs: number[] = [];
  for (let r = 0; r < ribs; r++) {
    for (let k = 0; k < 4; k++) {
      xs.push(-length / 2 + (r + f[k]) * p, -length / 2 + (r + f[k + 1]) * p);
      zs.push(zf[k], zf[k + 1]);
    }
  }
  const pos: number[] = [];
  const uv: number[] = [];
  const y0 = -height / 2;
  const y1 = height / 2;
  for (let i = 0; i < xs.length; i += 2) {
    const [xa, xb, za, zb] = [xs[i], xs[i + 1], zs[i], zs[i + 1]];
    // two triangles per strip, counter-clockwise when seen from +Z
    pos.push(xa, y0, za, xb, y0, zb, xb, y1, zb, xa, y0, za, xb, y1, zb, xa, y1, za);
    const ua = (xa + length / 2) / tile;
    const ub = (xb + length / 2) / tile;
    const va = 0;
    const vb = height / tile;
    uv.push(ua, va, ub, va, ub, vb, ua, va, ub, vb, ua, vb);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Box with UVs scaled to metres (so textures don't stretch on long parts). */
export function meterBox(x: number, y: number, z: number, tile = 2.4) {
  const g = new THREE.BoxGeometry(x, y, z);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const faces: [number, number][] = [
    [z, y],
    [z, y],
    [x, z],
    [x, z],
    [x, y],
    [x, y],
  ];
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, (uv.getX(i) * faces[f][0]) / tile, (uv.getY(i) * faces[f][1]) / tile);
    }
  }
  return g;
}

/**
 * Tyre carcass: lathe of a rounded section, axis along Z.
 * radius = outer radius, width = section width, rim = rim radius.
 */
export function tyreGeometry(radius: number, width: number, rim: number) {
  const pts: THREE.Vector2[] = [];
  const w = width / 2;
  const shoulder = Math.min(width * 0.22, (radius - rim) * 0.35);
  const steps = 10;
  pts.push(new THREE.Vector2(rim, -w * 0.86));
  pts.push(new THREE.Vector2(radius - shoulder * 1.6, -w));
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI / 2 - (i / steps) * (Math.PI / 2);
    pts.push(new THREE.Vector2(radius - shoulder + Math.cos(a) * shoulder, -w + shoulder - Math.sin(a) * shoulder));
  }
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2);
    pts.push(new THREE.Vector2(radius - shoulder + Math.cos(a) * shoulder, w - shoulder + Math.sin(a) * shoulder));
  }
  pts.push(new THREE.Vector2(radius - shoulder * 1.6, w));
  pts.push(new THREE.Vector2(rim, w * 0.86));
  const g = new THREE.LatheGeometry(pts, 72);
  g.rotateX(Math.PI / 2); // lathe axis Y → Z
  return g;
}

/** Instanced tread lugs around a tyre (chevron / block pattern). */
export function treadLugs(radius: number, width: number, material: THREE.Material, count = 40, style: "chevron" | "block" = "block") {
  const lug = new THREE.BoxGeometry(radius * 0.06, 0.075, width * 0.42); // radial, tangential, across
  const mesh = new THREE.InstancedMesh(lug, material, count * 2);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  for (let i = 0; i < count * 2; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const a = ((Math.floor(i / 2) + (side > 0 ? 0.5 : 0)) / count) * Math.PI * 2;
    const r = radius - radius * 0.012;
    p.set(Math.cos(a) * r, Math.sin(a) * r, side * width * 0.22);
    const twist = style === "chevron" ? side * 0.45 : 0;
    q.setFromEuler(new THREE.Euler(twist, 0, a));
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
  }
  mesh.castShadow = true;
  return mesh;
}
