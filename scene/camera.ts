/**
 * Turns the CAMERA keys from config.ts into a smooth camera move.
 *
 * Every frame, each key is converted to world space using its frame
 * (ship / truck / world) at the CURRENT moment, then a centripetal
 * Catmull-Rom curve is run through those points. Because the curve passes
 * exactly through key i at time keys[i].t, scroll time maps to one exact
 * camera pose: deterministic and reversible.
 */
import * as THREE from "three";
import { CAMERA, type CameraKey } from "./config";

export type Frames = { ship: THREE.Matrix4; truck: THREE.Matrix4 };

const keys: CameraKey[] = CAMERA;
const n = keys.length;
const posPts = keys.map(() => new THREE.Vector3());
const tgtPts = keys.map(() => new THREE.Vector3());
const posCurve = new THREE.CatmullRomCurve3(posPts, false, "centripetal");
const tgtCurve = new THREE.CatmullRomCurve3(tgtPts, false, "centripetal");
const identity = new THREE.Matrix4();

const smooth = (f: number) => f * f * (3 - 2 * f);

export function updateCamera(camera: THREE.PerspectiveCamera, t: number, frames: Frames, target: THREE.Vector3) {
  keys.forEach((k, i) => {
    const m = k.frame === "ship" ? frames.ship : k.frame === "truck" ? frames.truck : identity;
    posPts[i].set(...k.pos).applyMatrix4(m);
    tgtPts[i].set(...k.target).applyMatrix4(m);
  });

  // Which segment are we in, and how far along?
  let i = 0;
  while (i < n - 2 && t >= keys[i + 1].t) i++;
  const span = keys[i + 1].t - keys[i].t;
  const f = THREE.MathUtils.clamp((t - keys[i].t) / span, 0, 1);
  // Mostly constant speed, with a gentle ease in/out at each key: the
  // camera breathes at story moments without ever coming to a dead stop.
  const fe = f * 0.6 + smooth(f) * 0.4;
  const u = (i + fe) / (n - 1);

  posCurve.getPoint(u, camera.position);
  tgtCurve.getPoint(u, target);
  camera.lookAt(target);
  const fov = THREE.MathUtils.lerp(keys[i].fov, keys[i + 1].fov, smooth(f));
  if (Math.abs(camera.fov - fov) > 0.001) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}
