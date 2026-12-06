"use client";

/**
 * Hero scroll moment: the white Portline container, on a yellow top-lift
 * spreader hanging from four crane ropes, is lowered into the frame in front
 * of the drone film, turns slowly as it settles, then is hoisted out again.
 *
 * - Transparent canvas layered between the film and the headline.
 * - frameloop="demand": a frame renders only when the scroll timeline asks.
 * - Everything is a pure function of progress (heroLoadState), and screen
 *   placement is solved from the camera each frame, so any reload / resize /
 *   reverse scroll lands on the same picture.
 * - Reuses the journey's container, spreader and materials (shared, ref-counted).
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { CONTAINER, STACKER } from "@/lib/journeyConfig";
import { buildContainer } from "@/components/container-journey/ShippingContainer";
import { buildSpreader } from "@/components/container-journey/ReachStacker";
import { getJourneyMaterials, retainJourneyMaterials } from "@/components/container-journey/materials";

type Props = {
  progressRef: MutableRefObject<number>;
  invalidateRef: MutableRefObject<(() => void) | null>;
  lowPower?: boolean;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Phases of the pinned hero (0…1): lower in, hold, hoist out. */
export const HERO_LOAD = { lowerStart: 0.1, lowerEnd: 0.58, hoistStart: 0.75 };

/**
 * Pure scroll state. `lift` is 1 with the load fully above the frame and 0 at
 * its resting place; `sway` is a lateral pendulum offset (metres) that dies
 * away as the crane slows to a stop.
 */
export function heroLoadState(p: number) {
  const d = clamp01((p - HERO_LOAD.lowerStart) / (HERO_LOAD.lowerEnd - HERO_LOAD.lowerStart));
  const down = 1 - (1 - d) ** 3; // crane decelerates as the load arrives
  const h = clamp01((p - HERO_LOAD.hoistStart) / (1 - HERO_LOAD.hoistStart));
  const up = h * h; // and accelerates away
  const settle = (1 - d) ** 1.4;
  const hold = clamp01((p - HERO_LOAD.lowerEnd) / (HERO_LOAD.hoistStart - HERO_LOAD.lowerEnd));
  return {
    lift: 1 - down + up,
    yaw: lerp(-1.5, -0.8, down) + hold * 0.06 + up * 0.25,
    sway: 0.42 * Math.sin(d * Math.PI * 3.2) * settle + 0.05 * Math.sin(p * 40) * (1 - up),
    tilt: 0.012 * Math.sin(d * Math.PI * 3.2 + 0.6) * settle,
    visible: p > HERO_LOAD.lowerStart - 0.005 && up < 0.999,
  };
}

/** Where the load rests on screen (NDC) and how much of the width it fills. */
function framing(aspect: number) {
  return aspect >= 1
    ? { fov: 28, x: 0.34, y: -0.2, fill: 0.46 }
    : { fov: 34, x: 0.0, y: -0.3, fill: 0.92 };
}

const PITCH = THREE.MathUtils.degToRad(-8); // looking slightly down onto the roof

export default function HeroContainerScene({ progressRef, invalidateRef, lowPower }: Props) {
  const maxDpr = lowPower ? 1 : Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 1.75);
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, maxDpr]}
      shadows="percentage"
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: 28, near: 0.5, far: 400, position: [0, 0, 0] }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      aria-hidden="true"
    >
      <Bridge invalidateRef={invalidateRef} />
      <Daylight lowPower={lowPower} />
      <Load progressRef={progressRef} lowPower={lowPower} />
    </Canvas>
  );
}

function Bridge({ invalidateRef }: { invalidateRef: MutableRefObject<(() => void) | null> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidateRef.current = invalidate;
    invalidate();
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);
  return null;
}

/** Hazy coastal daylight to sit the load in the drone film: sun high from the left, cool sky, sea-green bounce. */
function Daylight({ lowPower }: { lowPower?: boolean }) {
  return (
    <>
      <hemisphereLight args={["#e8f0f6", "#5f7468", 0.7]} />
      <Environment resolution={lowPower ? 128 : 256} frames={1}>
        <color attach="background" args={["#dde6ec"]} />
        <Lightformer form="rect" intensity={2.6} position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-14, 5, 10]} rotation-y={Math.PI / 4} scale={[18, 8, 1]} />
        <Lightformer form="rect" intensity={0.9} position={[14, 4, 12]} rotation-y={-Math.PI / 4} scale={[18, 6, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#7f988a" position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[60, 60, 1]} />
      </Environment>
    </>
  );
}

function Load({ progressRef, lowPower }: { progressRef: MutableRefObject<number>; lowPower?: boolean }) {
  const { size, invalidate } = useThree();
  const sunRef = useRef<THREE.DirectionalLight>(null);

  const rig = useMemo(() => {
    const M = getJourneyMaterials().materials;
    const root = new THREE.Group();
    root.name = "HeroLoad";

    const box = buildContainer("white");
    root.add(box);

    // Spreader seated on the top castings (its long axis is Z, the container's is X)
    const { spreader } = buildSpreader();
    spreader.rotation.y = Math.PI / 2;
    spreader.position.y = CONTAINER.height / 2 + STACKER.spreaderHalfH + 0.02;
    root.add(spreader);

    // Crane headblock + four hoist ropes running up out of frame
    const headY = spreader.position.y + STACKER.headDrop + 0.1;
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 1.3), M.spreaderYellow);
    head.position.y = headY + 0.25;
    head.castShadow = head.receiveShadow = true;
    root.add(head);
    const ropeLen = 120;
    const rope = new THREE.CylinderGeometry(0.028, 0.028, ropeLen, 8);
    for (const sx of [-0.85, 0.85]) {
      for (const sz of [-0.42, 0.42]) {
        const r = new THREE.Mesh(rope, M.steelDark);
        r.position.set(sx, headY + 0.5 + ropeLen / 2, sz);
        r.castShadow = true;
        root.add(r);
      }
    }
    root.userData.ownGeometry = [head.geometry, rope];
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.frustumCulled = false; // long ropes: never pop at the frame edge
    });
    root.visible = false;
    return root;
  }, []);

  useEffect(() => {
    let live = true;
    const release = retainJourneyMaterials();
    getJourneyMaterials().ready.then(() => live && invalidate());
    return () => {
      live = false;
      release();
      // headblock + ropes are this scene's own geometry (container parts are cached and shared)
      for (const g of rig.userData.ownGeometry as THREE.BufferGeometry[]) g.dispose();
    };
  }, [invalidate, rig]);
  useLayoutEffect(() => invalidate(), [size, invalidate]);

  const tmp = useMemo(() => ({ v: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(PITCH, 0, 0, "YXZ") }), []);

  useFrame((state) => renderHeroFrame(progressRef.current, state.camera as THREE.PerspectiveCamera, size, rig, sunRef.current, tmp));

  return (
    <>
      <primitive object={rig} />
      <directionalLight
        ref={sunRef}
        intensity={1.9}
        color="#fff6ea"
        castShadow
        shadow-mapSize={lowPower ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={70}
      />
      <directionalLight position={[16, 6, -10]} intensity={0.3} color="#cfe0ea" />
    </>
  );
}

type Scratch = { v: THREE.Vector3; q: THREE.Quaternion; e: THREE.Euler };

/**
 * One frame, rebuilt from progress alone. Kept outside the component: it
 * mutates three.js objects (camera, scene graph), which is the render loop's job.
 */
function renderHeroFrame(progress: number, cam: THREE.PerspectiveCamera, size: { width: number; height: number }, rig: THREE.Object3D, sun: THREE.DirectionalLight | null, tmp: Scratch) {
  const aspect = size.width / Math.max(1, size.height);
  const f = framing(aspect);
  const s = heroLoadState(progress);

  cam.fov = f.fov;
  cam.aspect = aspect;
  cam.position.set(0, 0, 0);
  cam.quaternion.setFromEuler(tmp.e);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  rig.visible = s.visible;
  if (!s.visible) return;

  // Depth that makes the container fill `fill` of the width, then place it in camera space
  const tan = Math.tan(THREE.MathUtils.degToRad(f.fov / 2));
  const restYaw = -0.8;
  const restProjected = CONTAINER.length * Math.cos(restYaw) + CONTAINER.width * Math.abs(Math.sin(restYaw));
  const depth = restProjected / (f.fill * 2 * tan * aspect);
  const halfH = depth * tan;
  const halfW = halfH * aspect;
  const restY = f.y * halfH;
  const aboveY = halfH + CONTAINER.height / 2 + 4.2; // clear of the top edge, spreader + headblock included
  const yCam = lerp(restY, aboveY, s.lift);
  tmp.v.set(f.x * halfW + s.sway, yCam, -depth).applyQuaternion(cam.quaternion);
  rig.position.copy(tmp.v);
  rig.rotation.set(0, s.yaw, s.tilt);

  if (sun) {
    sun.target = rig;
    sun.position.set(rig.position.x - 14, rig.position.y + 22, rig.position.z + 12);
  }
}
