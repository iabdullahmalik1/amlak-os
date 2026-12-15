/* Loading for the 3D tour: furniture models (glTF, meshopt-compressed, WebP textures, 1k or 512 px), floor textures
   and sky images. Everything is cached for the session, so re-opening a tour is instant, and loads report progress.
   Models: Poly Haven (CC0) and the Khronos glTF sample "GlamVelvetSofa" (CC BY 4.0, Wayfair). See docs/MEDIA-CREDITS.md. */
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const BASE = `${import.meta.env.BASE_URL}3d/`;

export const MODELS = {
  sofa: "GlamVelvetSofa",
  coffeeTable: "coffee_table_round_01",
  lounge: "mid_century_lounge_chair",
  armchair: "modern_arm_chair_01",
  pendant: "modern_ceiling_lamp_01",
  console: "modern_wooden_cabinet",
  plantBig: "potted_plant_02",
  plantSmall: "potted_plant_04",
  vase: "ceramic_vase_01",
  diningChair: "dining_chair_02",
  sideTable: "side_table_01",
  shelves: "wooden_display_shelves_01",
  frame: "hanging_picture_frame_01",
} as const;
export type ModelKey = keyof typeof MODELS;

export const SKIES = { day: "kloofendal_43d_clear_puresky", sunset: "qwantani_dusk_2_puresky", night: "qwantani_night_puresky" } as const;
export type Light = keyof typeof SKIES;

const gltfCache = new Map<string, Promise<GLTF>>();
const texCache = new Map<string, Promise<THREE.Texture>>();
const skyCache = new Map<string, Promise<THREE.DataTexture>>();

let loader: GLTFLoader | null = null;
function gltfLoader() {
  if (!loader) { loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); }
  return loader;
}

export function loadModel(key: ModelKey): Promise<GLTF> {
  const file = MODELS[key];
  if (!gltfCache.has(file)) gltfCache.set(file, gltfLoader().loadAsync(`${BASE}models/${file}.glb`));
  return gltfCache.get(file)!;
}

/** A copy of a model, scaled so its footprint fits `fit` (metres, width x depth) when given, sitting on y = 0 and
    centred on its own origin. Meshes cast and receive shadows. */
export function instance(g: GLTF, opts: { fit?: [number, number]; height?: number } = {}) {
  const root = g.scene.clone(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  let k = 1;
  if (opts.fit) k = Math.min(opts.fit[0] / size.x, opts.fit[1] / size.z);
  if (opts.height) k = opts.height / size.y;
  root.scale.setScalar(k);
  const centre = box.getCenter(new THREE.Vector3()).multiplyScalar(k);
  const pivot = new THREE.Group();
  root.position.set(-centre.x, -box.min.y * k, -centre.z);
  pivot.add(root);
  pivot.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  pivot.userData.size = size.clone().multiplyScalar(k);
  return pivot;
}

export function loadTexture(file: string, color = true): Promise<THREE.Texture> {
  if (!texCache.has(file)) {
    texCache.set(file, new THREE.TextureLoader().loadAsync(`${BASE}tex/${file}`).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 8;
      return t;
    }));
  }
  return texCache.get(file)!;
}

export function loadSky(light: Light): Promise<THREE.DataTexture> {
  const file = SKIES[light];
  if (!skyCache.has(file)) {
    skyCache.set(file, new HDRLoader().loadAsync(`${BASE}sky/${file}.hdr`).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }));
  }
  return skyCache.get(file)!;
}

/* The view from the windows, with soft alpha edges so it meets the sky. Pexels: Dubai Marina by day (still from a clip
   by Nelemson G), the skyline at sunset (still from a clip by Atif Dar), the Marina at night (Leon Macapagal) and
   Downtown at night (Nihongraphy). Homes near the water see the Marina; the others see the Downtown skyline. */
export const VIEWS: Record<Light, Record<"marina" | "city", string>> = {
  day: { marina: "marina-day", city: "marina-day" },
  sunset: { marina: "skyline-sunset", city: "skyline-sunset" },
  night: { marina: "marina-night", city: "downtown-night" },
};
const viewCache = new Map<string, Promise<THREE.Texture>>();
export function loadView(light: Light, area: "marina" | "city" = "city"): Promise<THREE.Texture> | null {
  const file = VIEWS[light]?.[area];
  if (!file) return null;
  if (!viewCache.has(file)) viewCache.set(file, new THREE.TextureLoader().loadAsync(`${BASE}view/${file}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }));
  return viewCache.get(file)!;
}

/** Runs loads in order of importance and reports how many have finished. */
export async function loadAll<T>(jobs: (() => Promise<T>)[], onProgress: (done: number, total: number) => void, concurrency = 4) {
  let done = 0, next = 0;
  const results: T[] = new Array(jobs.length);
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      try { results[i] = await jobs[i](); } catch (e) { console.warn("tour asset failed", e); }
      onProgress(++done, jobs.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, worker));
  return results;
}
