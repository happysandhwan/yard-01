/**
 * Loads everything the scene needs from /public, and reports REAL
 * progress (bytes for the big HDRI, files for the rest) to the preloader.
 *
 * Nothing here is required: if a file is missing or fails, the scene
 * falls back to its procedural version and the page still works.
 *
 * GLB models are opt-in: list them in /public/models/manifest.json
 * (see docs/ASSETS.md). Draco, Meshopt and KTX2 compression are supported.
 */
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { LIGHT } from "./config";

export type PBRSet = {
  color: THREE.Texture;
  normal: THREE.Texture;
  roughness: THREE.Texture;
  ao: THREE.Texture;
};

export type ModelSlot = "ship" | "crane" | "truck" | "container" | "warehouse";

export type ModelEntry = {
  slot: ModelSlot;
  file: string; // inside /public/models/
  scale?: number;
  rotationY?: number; // degrees
  offset?: [number, number, number];
  tint?: string; // multiply base colour (e.g. orange for the hero container)
  credit?: string;
};

export type Assets = {
  hdri: THREE.DataTexture | null;
  waterNormals: THREE.Texture | null;
  pbr: Partial<Record<"container" | "steel" | "asphalt" | "concrete" | "hull", PBRSet>>;
  models: Partial<Record<ModelSlot, { gltf: GLTF; entry: ModelEntry }>>;
};

const PBR_DIRS = {
  container: "container_side",
  steel: "blue_metal_plate",
  asphalt: "clean_asphalt",
  concrete: "concrete_floor_worn_001",
  hull: "green_metal_rust",
} as const;

export async function loadAssets(
  renderer: THREE.WebGLRenderer,
  onProgress: (p: number) => void,
): Promise<Assets> {
  const out: Assets = { hdri: null, waterNormals: null, pbr: {}, models: {} };

  // Progress: each job has a weight; the HDRI reports bytes as it streams.
  const jobs = new Map<string, { weight: number; done: number }>();
  const report = () => {
    let total = 0;
    let done = 0;
    jobs.forEach((j) => {
      total += j.weight;
      done += j.weight * j.done;
    });
    onProgress(total ? done / total : 1);
  };
  const job = (id: string, weight: number) => {
    jobs.set(id, { weight, done: 0 });
    return (fraction: number) => {
      jobs.get(id)!.done = Math.max(jobs.get(id)!.done, Math.min(1, fraction));
      report();
    };
  };

  // Which models has the user added? (empty list by default)
  let entries: ModelEntry[] = [];
  try {
    const res = await fetch("/models/manifest.json", { cache: "no-cache" });
    if (res.ok) entries = ((await res.json()).models ?? []) as ModelEntry[];
  } catch {
    entries = [];
  }

  const texLoader = new THREE.TextureLoader();
  const loadTex = (url: string, color: boolean, tick: (f: number) => void) =>
    new Promise<THREE.Texture | null>((resolve) => {
      texLoader.load(
        url,
        (t) => {
          if (color) t.colorSpace = THREE.SRGBColorSpace;
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          tick(1);
          resolve(t);
        },
        undefined,
        () => {
          tick(1);
          resolve(null);
        },
      );
    });

  const tasks: Promise<unknown>[] = [];

  // 1. HDRI sky (heaviest file, ~4.5 MB) — weight 10
  const hdrTick = job("hdri", 10);
  tasks.push(
    new Promise<void>((resolve) => {
      new HDRLoader().load(
        LIGHT.hdri,
        (tex) => {
          out.hdri = tex;
          hdrTick(1);
          resolve();
        },
        (e) => e.total && hdrTick(e.loaded / e.total),
        () => {
          hdrTick(1);
          resolve();
        },
      );
    }),
  );

  // 2. PBR texture sets (CC0, Poly Haven) — weight 1 per map
  for (const [key, dir] of Object.entries(PBR_DIRS) as [keyof typeof PBR_DIRS, string][]) {
    const maps = ["color", "normal", "roughness", "ao"] as const;
    tasks.push(
      Promise.all(
        maps.map((m) => loadTex(`/assets/textures/${dir}/${m}.jpg`, m === "color", job(`${dir}/${m}`, 1))),
      ).then(([color, normal, roughness, ao]) => {
        if (color && normal && roughness && ao) out.pbr[key] = { color, normal, roughness, ao };
      }),
    );
  }
  tasks.push(loadTex("/assets/textures/waternormals.jpg", false, job("water", 1)).then((t) => (out.waterNormals = t)));

  // 3. Optional GLB models — weight 6 each, byte progress
  if (entries.length) {
    const draco = new DRACOLoader().setDecoderPath("/draco/");
    const ktx2 = new KTX2Loader().setTranscoderPath("/basis/").detectSupport(renderer);
    const gltfLoader = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
    for (const entry of entries) {
      const tick = job(`model/${entry.file}`, 6);
      tasks.push(
        gltfLoader
          .loadAsync(`/models/${entry.file}`, (e) => e.total && tick(e.loaded / e.total))
          .then((gltf) => {
            out.models[entry.slot] = { gltf, entry };
          })
          .catch((err) => console.warn(`[YARD/01] model ${entry.file} failed, using procedural fallback`, err))
          .finally(() => tick(1)),
      );
    }
    await Promise.allSettled(tasks);
    draco.dispose();
    ktx2.dispose();
  } else {
    await Promise.allSettled(tasks);
  }

  onProgress(1);
  return out;
}
