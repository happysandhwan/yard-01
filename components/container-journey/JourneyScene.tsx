"use client";

/**
 * The 3D layer of the Container Journey.
 *
 * - Transparent canvas over the white stage, so DOM typography ("ON THE ROAD")
 *   can sit *behind* the machinery and the dark hand-off ground can rise under it.
 * - frameloop="demand": nothing renders while the user isn't scrolling.
 * - One useFrame reads progressRef and rebuilds every transform through the
 *   pure computeJourneyState(p) — the scene is reconstructable at any position.
 * - Camera: horizontal (no pitch) with a vertical lens shift, like an
 *   architectural / product shot: verticals stay vertical and the ground
 *   line sits at a fixed fraction of the viewport on every screen shape.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { FRAMING, JOURNEY_MODELS, STACK, CONTAINER } from "@/lib/journeyConfig";
import { computeJourneyState } from "@/lib/journeyAnimation";
import { applyStacker, bindStackerGLB, buildStackerStandIn, type StackerRig } from "./ReachStacker";
import { applyTruck, bindTruckGLB, buildTruckStandIn, type TruckRig } from "./TransportTruck";
import { buildContainer } from "./ShippingContainer";
import { disposeJourneyMaterials, getJourneyMaterials } from "./materials";

export type ModelAvailability = { reachStacker: boolean; truck: boolean };

type Props = {
  progressRef: MutableRefObject<number>;
  invalidateRef?: MutableRefObject<(() => void) | null>;
  models: ModelAvailability;
  lowPower?: boolean;
  onStandIns?: (standIns: string[]) => void;
};

export default function JourneyScene({ progressRef, invalidateRef, models, lowPower, onStandIns }: Props) {
  const maxDpr = lowPower ? 1 : Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 1.75);
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, maxDpr]}
      shadows="percentage"
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: 26, near: 0.5, far: 400, position: [0, 3, 40] }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    >
      <Bridge invalidateRef={invalidateRef} />
      <SceneContent progressRef={progressRef} models={models} lowPower={lowPower} onStandIns={onStandIns} />
    </Canvas>
  );
}

function SceneContent({ progressRef, models, lowPower, onStandIns }: Omit<Props, "invalidateRef">) {
  const keyRef = useRef<THREE.DirectionalLight>(null);
  return (
    <>
      <Studio lowPower={lowPower} keyRef={keyRef} />
      <Suspense fallback={null}>
        <MaybeGLB url={models.reachStacker ? JOURNEY_MODELS.reachStacker.url : null}>
          {(stackerScene) => (
            <MaybeGLB url={models.truck ? JOURNEY_MODELS.truck.url : null}>
              {(truckScene) => (
                <World
                  progressRef={progressRef}
                  stackerScene={stackerScene}
                  truckScene={truckScene}
                  keyRef={keyRef}
                  onStandIns={onStandIns}
                />
              )}
            </MaybeGLB>
          )}
        </MaybeGLB>
      </Suspense>
    </>
  );
}

type SceneRender = (scene: THREE.Object3D | null) => ReactNode;

/** Loads a GLB only when a URL is given (hooks stay unconditional per component). */
function MaybeGLB({ url, children }: { url: string | null; children: SceneRender }) {
  if (!url) return <>{children(null)}</>;
  return <GLBLoader url={url}>{children}</GLBLoader>;
}

function GLBLoader({ url, children }: { url: string; children: SceneRender }) {
  const gltf = useGLTF(url, "/draco/");
  return <>{children(gltf.scene)}</>;
}

/** Lets the scroll timeline request a frame (frameloop="demand"). */
function Bridge({ invalidateRef }: { invalidateRef?: MutableRefObject<(() => void) | null> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!invalidateRef) return;
    invalidateRef.current = invalidate;
    invalidate(); // pick up a progress value set before the scene existed
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);
  return null;
}

/** White cyclorama lighting: big soft boxes for reflections + one shadow key. */
function Studio({ lowPower, keyRef }: { lowPower?: boolean; keyRef: RefObject<THREE.DirectionalLight | null> }) {
  return (
    <>
      <hemisphereLight args={["#ffffff", "#e9e9e9", 0.55]} />
      <directionalLight
        ref={keyRef}
        position={[-14, 26, 20]}
        intensity={1.6}
        castShadow
        shadow-mapSize={lowPower ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={6}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={90}
      />
      <directionalLight position={[18, 10, -12]} intensity={0.35} />
      <Environment resolution={lowPower ? 128 : 256} frames={1}>
        <color attach="background" args={["#f4f4f4"]} />
        <Lightformer form="rect" intensity={3} position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-14, 5, 10]} rotation-y={Math.PI / 4} scale={[18, 8, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[14, 4, 12]} rotation-y={-Math.PI / 4} scale={[18, 6, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[0, 3, -16]} scale={[30, 6, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#d8d8d8" position={[0, -2, 0]} rotation-x={-Math.PI / 2} scale={[60, 60, 1]} />
      </Environment>
    </>
  );
}

type WorldProps = {
  progressRef: MutableRefObject<number>;
  stackerScene: THREE.Object3D | null;
  truckScene: THREE.Object3D | null;
  keyRef: RefObject<THREE.DirectionalLight | null>;
  onStandIns?: (standIns: string[]) => void;
};

function World({ progressRef, stackerScene, truckScene, keyRef, onStandIns }: WorldProps) {
  const { size, invalidate } = useThree();

  const materialsReady = useMemo(() => getJourneyMaterials().ready, []);
  const stacker: StackerRig = useMemo(
    () => (stackerScene && bindStackerGLB(stackerScene.clone(true))) || buildStackerStandIn(),
    [stackerScene],
  );
  const truck: TruckRig = useMemo(() => (truckScene ? bindTruckGLB(truckScene.clone(true)) : buildTruckStandIn()), [truckScene]);
  const boxes = useMemo(() => {
    const navy = buildContainer("navy");
    navy.position.set(STACK.navy.x, CONTAINER.height / 2, STACK.navy.z);
    navy.rotation.y = -Math.PI / 2;
    const orange = buildContainer("orange");
    orange.position.set(STACK.orange.x, CONTAINER.height / 2, STACK.orange.z);
    orange.rotation.y = -Math.PI / 2;
    const white = buildContainer("white");
    return { navy, orange, white };
  }, []);

  useEffect(() => {
    const list = [stacker.standIn && "reach stacker", truck.standIn && "truck"].filter(Boolean) as string[];
    onStandIns?.(list);
  }, [stacker, truck, onStandIns]);

  useEffect(() => {
    let live = true;
    materialsReady.then(() => live && invalidate());
    return () => {
      live = false;
      disposeJourneyMaterials();
    };
  }, [invalidate, materialsReady]);
  useLayoutEffect(() => invalidate(), [size, invalidate]);

  const shadowTarget = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => renderJourneyFrame(progressRef.current, state.camera as THREE.PerspectiveCamera, state.size, { stacker, truck, boxes, shadowTarget, key: keyRef.current }));

  return (
    <>
      <primitive object={stacker.root} />
      <primitive object={truck.root} />
      <primitive object={boxes.navy} />
      <primitive object={boxes.orange} />
      <primitive object={boxes.white} />
      <primitive object={shadowTarget} />
      {/* Transparent ground: only the shadows are drawn, the white stage shows through */}
      <mesh rotation-x={-Math.PI / 2} position={[-10, 0, -8]} receiveShadow>
        <planeGeometry args={[220, 220]} />
        <shadowMaterial transparent opacity={0.16} />
      </mesh>
      <ContactShadows position={[-10, 0.005, -8]} scale={90} resolution={1024} far={5} blur={2.2} opacity={0.55} color="#1a1a1a" frames={Infinity} />
    </>
  );
}

/**
 * One frame of the journey, rebuilt from progress alone. Kept outside the
 * component: it mutates three.js objects (scene graph, camera), which is the
 * point of a render loop, not React state.
 */
function renderJourneyFrame(
  progress: number,
  cam: THREE.PerspectiveCamera,
  size: { width: number; height: number },
  w: { stacker: StackerRig; truck: TruckRig; boxes: { white: THREE.Object3D }; shadowTarget: THREE.Object3D; key: THREE.DirectionalLight | null },
) {
  const { stacker, truck, boxes, shadowTarget, key } = w;
  const s = computeJourneyState(progress);
  applyStacker(stacker, s.stacker);
  applyTruck(truck, s.truck);
  boxes.white.position.set(s.container.x, s.container.y, s.container.z);
  boxes.white.rotation.y = s.container.yaw;

  // Camera: fit subject width + height, horizontal view, lens-shifted ground line
  const aspect = size.width / Math.max(1, size.height);
  const f = aspect < 0.9 ? FRAMING.portrait : FRAMING.desktop;
  const tanV = Math.tan(THREE.MathUtils.degToRad(f.fov / 2));
  const tanH = tanV * aspect;
  const dW = s.camera.w / f.fill / 2 / tanH;
  const dH = s.camera.h / ((f.groundY - f.topReserve) * 2 * tanV);
  const D = Math.max(dW, dH);
  cam.fov = f.fov;
  cam.aspect = aspect;
  cam.position.set(s.camera.x + Math.sin(s.camera.yaw) * D, f.eye, s.camera.z + Math.cos(s.camera.yaw) * D);
  cam.lookAt(s.camera.x, f.eye, s.camera.z);
  cam.updateProjectionMatrix();
  const groundNdc = -f.eye / (D * tanV);
  cam.projectionMatrix.elements[9] = groundNdc - (1 - 2 * f.groundY);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

  // Keep the shadow camera centred on the action
  if (key) {
    shadowTarget.position.set(s.camera.x, 0, s.camera.z - 8);
    key.target = shadowTarget;
    key.position.set(s.camera.x - 14, 26, s.camera.z + 12);
    shadowTarget.updateMatrixWorld();
  }
}
