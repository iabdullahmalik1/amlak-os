/* The 3D tour engine: one WebGL renderer, one scene with the city, the tower and the apartment inside it at its
   real floor. Three ways to look: the building from outside (orbit), the apartment as a cut-away dollhouse (orbit),
   and a walk-through at eye height (drag to look, tap a ring or the floor to move). Lighting follows the time of day
   from real sky images. The loop renders only while the tab is visible. */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { makePlan, roomAt, type Plan, type RoomKind } from "./spec";
import { buildShell, furnish, makeMaterials, texture, type Mats, type Shell } from "./build";
import { loadSky, loadView, type Light } from "./assets";
import { makeCity, makeTower, makeVilla, seedOf, STOREY, type City, type Tower } from "./world";

export type Mode = "building" | "dollhouse" | "walk";
export interface TourHome { id: string; type: string; beds: number; baths: number; area: number; floor?: number; building: string; community?: string }
export interface TourEvents {
  mode?: (m: Mode) => void;
  room?: (id: string) => void;
  progress?: (label: string, done: number, total: number) => void;
  ready?: () => void;
  light?: (l: Light) => void;
  /** The walking stick under a thumb: where it was put down, and how far it is pushed (-1 to 1 on each axis). */
  stick?: (s: { ox: number; oy: number; x: number; y: number } | null) => void;
}
export interface Overlay { labels: Map<string, HTMLElement>; pin: HTMLElement | null; fade: HTMLElement | null; cone: SVGGElement | null }

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Walking eases in and out like a person setting off and arriving (sine), rather than a camera dolly. */
const walkEase = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
/** Depth range per view: a near plane close to the eye only when the eye is inside, so the far city keeps its precision. */
const DEPTH: Record<Mode, [number, number]> = { building: [1, 6000], dollhouse: [0.2, 3000], walk: [0.05, 2500] };
const VIEW_R = 720, VIEW_ARC = 1.5;
const YAW: Partial<Record<RoomKind, number>> = { living: 0.35, kitchen: Math.PI, entry: 0.15, bath: Math.PI, ensuite: Math.PI, store: Math.PI, corridor: -Math.PI / 2, bedroom: 0, master: 0.25, balcony: 0 };
let nightTex: THREE.Texture | null = null;
function nightSky() {
  if (nightTex) return nightTex;
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1024;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#020409"); grad.addColorStop(0.36, "#07101d"); grad.addColorStop(0.49, "#1d2d42"); grad.addColorStop(0.5, "#16233a"); grad.addColorStop(1, "#070b12");
  g.fillStyle = grad; g.fillRect(0, 0, 2048, 1024);
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    const y = r() * r() * 470, a = 0.25 + r() * 0.65, s = r() < 0.06 ? 1.6 : 0.9;
    g.fillStyle = `rgba(235,240,255,${a * (1 - y / 520)})`; g.beginPath(); g.arc(r() * 2048, y, s, 0, Math.PI * 2); g.fill();
  }
  nightTex = new THREE.CanvasTexture(c);
  nightTex.mapping = THREE.EquirectangularReflectionMapping; nightTex.colorSpace = THREE.SRGBColorSpace;
  return nightTex;
}

/* envIn is the sky's share of the light indoors: the sky map has no walls or ceiling in it, so at full strength it lights a
   room as if it stood outside and flattens it. Indoors the sun through the glass, the coves and the lamps do the work. */
const LIGHTS: Record<Light, { sun: number; sunColor: string; sunPos: [number, number, number]; hemi: number; env: number; envIn: number; exposure: number; city: number; lamps: number; downlights: number; cove: number; fog: string }> = {
  day: { sun: 3.6, sunColor: "#fff1da", sunPos: [-45, 55, -80], hemi: 0.4, env: 1, envIn: 0.5, exposure: 1.0, city: 0, lamps: 0, downlights: 0.35, cove: 0.7, fog: "#cbdbe2" },
  sunset: { sun: 2.8, sunColor: "#ffad66", sunPos: [-90, 20, -70], hemi: 0.26, env: 0.75, envIn: 0.36, exposure: 1.05, city: 0.45, lamps: 4.5, downlights: 1.4, cove: 1.8, fog: "#d6a888" },
  night: { sun: 0.12, sunColor: "#9fb8ff", sunPos: [40, 80, -60], hemi: 0.08, env: 0.08, envIn: 0.05, exposure: 1.15, city: 1, lamps: 7, downlights: 2.6, cove: 2.6, fog: "#0b1220" },
};

export class TourEngine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly rig = new THREE.Group();
  readonly plan: Plan;
  readonly shell: Shell;
  readonly mats: Mats;
  readonly tower: Tower;
  readonly city: City;
  readonly controls: OrbitControls;
  readonly villa: boolean;
  private mobile = false;
  /** Which photographed view the windows show: the marina, or the Downtown skyline. */
  area: "marina" | "city" = "city";
  mode: Mode = "building";
  light: Light = "day";
  room = "living";
  yaw = 0;
  pitch = -0.05;
  /** Set by the VR and phone headset modes, which take over rendering and the camera. */
  xrHook: ((dt: number) => void) | null = null;
  renderHook: (() => boolean) | null = null;
  private sun = new THREE.DirectionalLight("#ffffff", 3);
  private hemi = new THREE.HemisphereLight("#dfeaf2", "#8a7d68", 0.4);
  private pmrem: THREE.PMREMGenerator;
  private envs = new Map<Light, THREE.Texture>();
  private clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  private tween: { t: number; dur: number; from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; done?: () => void; look?: [number, number, number, number] } | null = null;
  private last = performance.now();
  private ray = new THREE.Raycaster();
  private down: { x: number; y: number; yaw: number; pitch: number; id: number } | null = null;
  /** Touch in walk mode: the left half of the screen is a stick that appears where the thumb lands, the right half
      turns the view, so one thumb walks while the other looks, as in games. */
  private stickPtr: { id: number; ox: number; oy: number; moved: boolean } | null = null;
  private stickV = new THREE.Vector2();
  static readonly STICK_R = 56;
  private hover: THREE.Object3D | null = null;
  /** Look direction the drag asks for; the camera follows it with damping, so turning glides rather than snaps. */
  private aim = { yaw: 0, pitch: -0.05 };
  private keys = new Set<string>();
  private vel = new THREE.Vector2();
  private view: THREE.Mesh;
  private running = false;
  private disposed = false;
  private lastPose = 0;
  private overlay: Overlay;
  private events: TourEvents;
  private container: HTMLElement;
  private ro: ResizeObserver;
  readonly origin = new THREE.Vector3();

  constructor(container: HTMLElement, home: TourHome, events: TourEvents, overlay: Overlay) {
    this.container = container; this.events = events; this.overlay = overlay;
    const mobile = matchMedia("(pointer: coarse)").matches;
    this.mobile = mobile;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.localClippingEnabled = true;
    this.renderer.xr.enabled = true;
    this.renderer.domElement.className = "block size-full touch-none select-none outline-none";
    this.renderer.domElement.setAttribute("aria-label", `3D tour of ${home.building}`);
    container.appendChild(this.renderer.domElement);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.05, 6000);
    this.rig.add(this.camera);
    this.scene.add(this.rig);

    this.villa = home.type === "Villa" || home.type === "Townhouse";
    const seed = seedOf(home.building + home.id);
    this.plan = makePlan({ beds: home.beds, baths: home.baths, areaSqft: home.area, type: home.type });
    this.mats = makeMaterials();
    this.shell = buildShell(this.plan, this.mats);
    const floor = this.villa ? 0 : Math.max(5, home.floor ?? 12);
    this.tower = this.villa ? makeVilla(seed, home.type === "Townhouse") : makeTower({ seed, floor, width: Math.max(34, this.plan.width + 10), depth: Math.max(26, this.plan.depth * 2 + 6), unitWidth: this.plan.width, unitX: (Math.max(34, this.plan.width + 10) - this.plan.width) / 2, name: home.building });
    this.area = /marina|lake|palm|jbr|bluewaters|majara/i.test(`${home.community ?? ""} ${home.building}`) ? "marina" : "city";
    this.city = makeCity(seed, this.tower.size[1] / 2 + 40);
    this.origin.set(-this.plan.width / 2, this.villa ? 0.08 : this.tower.unitY + 0.02, this.tower.front + 0.25);
    this.shell.root.position.copy(this.origin);
    // A floor plate under the apartment, so the dollhouse sits on something.
    const plate = new THREE.Mesh(new THREE.BoxGeometry(this.plan.width + 0.6, 0.3, this.plan.depth + 2.4), this.mats.lacquer);
    plate.position.set(this.plan.width / 2, -0.19, this.plan.depth / 2 - 1.0); plate.receiveShadow = true;
    this.shell.root.add(plate);
    this.scene.add(this.city.root, this.tower.root, this.shell.root);
    // The city outside the windows: a photograph on a wide arc in front of the facade, far enough away for no parallax.
    const vg = new THREE.CylinderGeometry(VIEW_R, VIEW_R, (VIEW_R * VIEW_ARC * 9) / 16, 96, 1, true, Math.PI - VIEW_ARC / 2, VIEW_ARC);
    this.view = new THREE.Mesh(vg, new THREE.MeshBasicMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }));
    this.view.position.set(this.origin.x + this.plan.width / 2, this.origin.y + 1.6 - VIEW_R * 0.12, this.origin.z);
    this.view.renderOrder = -1; this.view.visible = false; this.view.frustumCulled = false;
    this.scene.add(this.view);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target, this.hemi);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.08;
    this.controls.addEventListener("start", () => { this.controls.autoRotate = false; });

    const el = this.renderer.domElement;
    el.addEventListener("pointerdown", this.onDown);
    el.addEventListener("pointermove", this.onMove);
    el.addEventListener("pointerup", this.onUp);
    el.addEventListener("pointercancel", this.onUp);
    el.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("visibilitychange", this.onVisible);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
    this.applyLight("day", true);
    this.setMode("building", true);
    this.start();
  }

  /** Builds what loads quickly first, then textures and furniture, reporting progress. */
  async load() {
    try {
      this.events.progress?.("Sky and light", 0, 3);
      await this.applyLight("day");
      this.events.progress?.("Floors and finishes", 1, 3);
      await texture(this.mats);
      this.events.progress?.("Furniture", 2, 3);
      this.events.ready?.();
      await furnish(this.plan, this.shell, this.mats, (d, t) => this.events.progress?.(`Furniture ${d} of ${t}`, d, t));
      if (this.mode === "dollhouse") this.setClipping(true);
      this.events.progress?.("Ready", 1, 1);
    } catch (e) {
      console.warn(e);
      this.events.ready?.();
    }
  }

  /* ------------------------------------------------ modes ------------------------------------------------ */

  setMode(mode: Mode, instant = false, spot?: string) {
    const prev = this.mode;
    this.mode = mode;
    this.events.mode?.(mode);
    const apt = this.shell.root, tower = this.tower.root;
    const cx = this.origin.x + this.plan.width / 2, cz = this.origin.z + this.plan.depth / 2, cy = this.origin.y;
    if (mode === "building") {
      this.controls.enabled = true;
      this.controls.minDistance = 30; this.controls.maxDistance = Math.max(320, this.tower.height * 3);
      this.controls.maxPolarAngle = Math.PI * 0.48; this.controls.minPolarAngle = 0.2;
      this.controls.autoRotate = true; this.controls.autoRotateSpeed = 0.35;
      const h = this.tower.height;
      const target = new THREE.Vector3(0, this.villa ? 3 : Math.min(h * 0.45, this.tower.unitY + 10), 0);
      const pos = this.villa ? new THREE.Vector3(-26, 14, -42) : new THREE.Vector3(-h * 0.42 - 20, target.y + h * 0.18 + 12, -h * 1.15 - 70);
      this.fitPortrait(pos, target);
      this.swap(prev, instant, () => { apt.visible = false; tower.visible = true; this.setClipping(false); this.shell.ceilings.visible = true; }, pos, target);
      this.camera.fov = 45;
    } else if (mode === "dollhouse") {
      this.controls.enabled = true;
      const R = Math.max(this.plan.width, this.plan.depth);
      this.controls.minDistance = R * 0.6; this.controls.maxDistance = R * 3;
      this.controls.maxPolarAngle = Math.PI * 0.44; this.controls.minPolarAngle = 0.15;
      this.controls.autoRotate = false;
      const target = new THREE.Vector3(cx, cy + 0.8, cz);
      const pos = new THREE.Vector3(cx - R * 0.55, cy + R * 1.05, cz - R * 1.05);
      this.camera.fov = 45; this.camera.updateProjectionMatrix();
      this.fitPortrait(pos, target, Math.hypot(this.plan.width, this.plan.depth + 1.9) / 2 + 0.6);
      this.swap(prev, instant, () => { apt.visible = true; tower.visible = false; this.shell.ceilings.visible = false; this.shell.spots.visible = true; this.setClipping(true); }, pos, target);
      this.camera.fov = 45;
    } else {
      this.controls.enabled = false;
      const s = this.plan.spots.find((x) => x.id === (spot ?? this.room)) ?? this.plan.spots[0];
      this.room = s.room;
      const r = this.plan.rooms.find((x) => x.id === s.room)!;
      this.yaw = YAW[r.kind] ?? 0; this.pitch = -0.06; this.aim = { yaw: this.yaw, pitch: this.pitch };
      const pos = new THREE.Vector3(this.origin.x + s.x, cy + 1.6, this.origin.z + s.z);
      this.swap(prev, instant, () => { apt.visible = true; tower.visible = false; this.shell.ceilings.visible = true; this.shell.spots.visible = true; this.setClipping(false); }, pos, null);
      this.camera.fov = 70;
      this.events.room?.(s.room);
    }
    [this.camera.near, this.camera.far] = DEPTH[mode];
    if (this.scene.environment) this.scene.environmentIntensity = mode === "building" ? LIGHTS[this.light].env : LIGHTS[this.light].envIn;
    this.camera.updateProjectionMatrix();
    this.fitShadow();
    this.syncView();
  }

  /** Inside, by day and at sunset, the windows look onto the photographed city; the model city stays for the night and
      for the views from outside. */
  private syncView() {
    const inside = this.mode === "walk";
    const photo = inside && !!(this.view.material as THREE.MeshBasicMaterial).map;
    this.view.visible = photo;
    this.city.root.visible = !photo;
  }

  /** Moves the camera to a new view; between the outside and the inside it fades through, so the change of scale reads. */
  private swap(prev: Mode, instant: boolean, apply: () => void, pos: THREE.Vector3, target: THREE.Vector3 | null) {
    const fade = this.overlay.fade;
    const lookTarget = target ?? new THREE.Vector3().copy(pos).add(this.dir());
    const jump = () => {
      apply();
      this.camera.position.copy(pos);
      if (target) { this.controls.target.copy(target); this.camera.lookAt(target); }
      else this.applyLook();
    };
    const crossing = prev !== this.mode && (prev === "building" || this.mode === "building");
    if (instant) { jump(); return; }
    if (crossing && fade) {
      fade.style.opacity = "1";
      setTimeout(() => { jump(); requestAnimationFrame(() => { fade.style.opacity = "0"; }); }, 380);
      return;
    }
    apply();
    this.tween = { t: 0, dur: this.mode === "walk" ? 0.9 : 1.1, from: this.camera.position.clone(), to: pos, tFrom: this.controls.target.clone(), tTo: lookTarget, look: this.mode === "walk" ? [this.yaw, this.pitch, this.yaw, this.pitch] : undefined };
  }

  /** Walks to a spot or a point on the floor (apartment coordinates). */
  walkTo(x: number, z: number, roomId?: string) {
    const r = roomId ? this.plan.rooms.find((q) => q.id === roomId) : roomAt(this.plan, x, z);
    if (!r) return;
    if (this.mode !== "walk") { this.setMode("walk", false, roomId ?? r.id); return; }
    const px = Math.min(r.x + r.w - 0.35, Math.max(r.x + 0.35, x)), pz = Math.min(r.z + r.d - 0.35, Math.max(r.z + 0.35, z));
    const to = new THREE.Vector3(this.origin.x + px, this.origin.y + 1.6, this.origin.z + pz);
    const newYaw = roomId ? YAW[r.kind] ?? this.yaw : this.yaw;
    // About 1.4 m/s, a relaxed walking pace, with a floor and a ceiling on the time so short and long moves both feel right.
    this.tween = { t: 0, dur: Math.min(2.2, Math.max(0.7, to.distanceTo(this.camera.position) / 1.4)), from: this.camera.position.clone(), to, tFrom: new THREE.Vector3(), tTo: new THREE.Vector3(), look: [this.yaw, this.pitch, newYaw, -0.06] };
    if (r.id !== this.room) { this.room = r.id; this.events.room?.(r.id); }
  }

  goRoom(id: string) {
    const s = this.plan.spots.find((x) => x.room === id);
    if (!s) return;
    if (this.mode !== "walk") this.setMode("walk", false, s.id);
    else this.walkTo(s.x, s.z, s.room);
  }

  /** On a portrait phone the horizontal field of view is narrow, so the orbit camera backs off to keep the subject in frame. */
  private fitPortrait(pos: THREE.Vector3, target: THREE.Vector3, radius?: number) {
    const a = this.camera.aspect;
    if (radius) {
      // Keep a sphere round the subject inside the narrower of the two fields of view.
      const v = THREE.MathUtils.degToRad(this.camera.fov) / 2, h = Math.atan(Math.tan(v) * a);
      const need = radius / Math.sin(Math.min(v, h)) * 0.9;
      const dir = pos.clone().sub(target).normalize();
      pos.copy(target).addScaledVector(dir, Math.max(need, pos.distanceTo(target) * (a >= 1 ? 1 : 0)));
      this.controls.maxDistance = Math.max(this.controls.maxDistance, need * 1.6);
      return;
    }
    if (a >= 1) return;
    const k = Math.min(1.9, 0.85 / a);
    pos.sub(target).multiplyScalar(k).add(target);
    this.controls.maxDistance = Math.max(this.controls.maxDistance, pos.distanceTo(target) * 1.4);
  }

  setFurnished(on: boolean) { this.shell.furniture.visible = on; }

  async applyLight(l: Light, instantOnly = false) {
    this.light = l;
    const p = LIGHTS[l];
    this.sun.color.set(p.sunColor); this.sun.intensity = p.sun;
    this.hemi.intensity = p.hemi;
    this.renderer.toneMappingExposure = p.exposure;
    this.scene.fog = new THREE.FogExp2(p.fog, l === "night" ? 0.00028 : 0.00022);
    this.city.setNight(p.city);
    if (this.tower.glass) this.tower.glass.emissiveIntensity = p.city * 0.9;
    this.mats.light.emissiveIntensity = p.downlights;
    this.mats.cove.emissiveIntensity = p.cove; this.mats.shade.emissiveIntensity = p.cove * 0.7;
    // Lamps that are off are taken out of the scene, so phones do not shade every surface for lights giving nothing.
    // On phones only the four largest rooms keep a lamp; the coves and shades still glow everywhere.
    const keep = this.mobile ? new Set([...this.plan.rooms].sort((a, b) => b.w * b.d - a.w * a.d).slice(0, 4).map((r) => r.id)) : null;
    this.shell.lights.children.forEach((c) => { (c as THREE.PointLight).intensity = p.lamps; c.visible = p.lamps > 0 && (!keep || keep.has(c.userData.room)); });
    this.fitShadow();
    this.events.light?.(l);
    const vm = this.view.material as THREE.MeshBasicMaterial;
    const vt = loadView(l, this.area);
    if (!vt) { vm.map = null; vm.opacity = 0; this.syncView(); }
    else void vt.then((t) => { if (this.light !== l || this.disposed) return; vm.map = t; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; vm.opacity = 1; vm.color.setScalar(l === "sunset" ? 0.92 : l === "night" ? 0.95 : 1); vm.needsUpdate = true; this.syncView(); }).catch(() => undefined);
    if (instantOnly || !this.envs.has(l)) this.scene.background = new THREE.Color(p.fog);
    if (instantOnly) return;
    let env = this.envs.get(l);
    const sky = await loadSky(l);
    if (!env) { env = this.pmrem.fromEquirectangular(sky).texture; this.envs.set(l, env); }
    if (this.light !== l) return;
    this.scene.environment = env;
    this.scene.environmentIntensity = this.mode === "building" ? p.env : p.envIn;
    /* The night background is a painted gradient with stars: the Poly Haven night map is normalised too bright to read as night. */
    this.scene.background = l === "night" ? nightSky() : sky;
    this.scene.backgroundIntensity = l === "sunset" ? 0.8 : 1;
  }

  private fitShadow() {
    const p = LIGHTS[this.light];
    const s = this.sun.shadow.camera;
    if (this.mode === "building") {
      const R = Math.max(this.tower.size[0], this.tower.size[1]) + 40;
      s.left = -R; s.right = R; s.top = R + this.tower.height * 0.3; s.bottom = -R; s.near = 1; s.far = 900;
      this.sun.target.position.set(0, 0, 0);
      this.sun.position.set(p.sunPos[0] * 4, p.sunPos[1] * 4, p.sunPos[2] * 4);
    } else {
      const R = Math.max(this.plan.width, this.plan.depth) * 0.75 + 3;
      const c = new THREE.Vector3(this.origin.x + this.plan.width / 2, this.origin.y, this.origin.z + this.plan.depth / 2);
      s.left = -R; s.right = R; s.top = R; s.bottom = -R; s.near = 1; s.far = 400;
      this.sun.target.position.copy(c);
      this.sun.position.set(c.x + p.sunPos[0], c.y + p.sunPos[1], c.z + p.sunPos[2]);
    }
    s.updateProjectionMatrix();
    this.sun.target.updateMatrixWorld();
  }

  private setClipping(on: boolean) {
    this.clip.constant = this.origin.y + 2.15;
    const planes = on ? [this.clip] : [];
    this.shell.root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m) return;
      for (const x of Array.isArray(m) ? m : [m]) { if (x.clippingPlanes?.length !== planes.length) { x.clippingPlanes = planes; x.needsUpdate = true; } }
    });
  }

  /* ------------------------------------------------ input ------------------------------------------------ */

  private dir() { return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  private applyLook() { this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, "YXZ")); }

  private pick(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    const targets: THREE.Object3D[] = [];
    if (this.mode === "building") targets.push(this.tower.highlight, this.tower.facade);
    else targets.push(this.shell.spots, this.shell.floors);
    return this.ray.intersectObjects(targets, true)[0];
  }

  private onDown = (e: PointerEvent) => {
    if (this.mode === "walk") { try { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); } catch { /* synthetic or ended pointer */ } }
    if (this.mode === "walk" && e.pointerType === "touch") {
      const r = this.renderer.domElement.getBoundingClientRect();
      if (!this.stickPtr && e.clientX - r.left < r.width * 0.5) {
        this.stickPtr = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false };
        this.stickV.set(0, 0); this.tween = null;
        this.events.stick?.({ ox: this.stickPtr.ox, oy: this.stickPtr.oy, x: 0, y: 0 });
        return;
      }
      if (this.down) return; // a second finger on the look side is ignored
    }
    this.down = { x: e.clientX, y: e.clientY, yaw: this.aim.yaw, pitch: this.aim.pitch, id: e.pointerId };
  };
  private onMove = (e: PointerEvent) => {
    if (this.stickPtr && this.stickPtr.id === e.pointerId) {
      const r = this.renderer.domElement.getBoundingClientRect();
      let dx = e.clientX - r.left - this.stickPtr.ox, dy = e.clientY - r.top - this.stickPtr.oy;
      const len = Math.hypot(dx, dy), R = TourEngine.STICK_R;
      if (len > R) { dx = (dx / len) * R; dy = (dy / len) * R; }
      if (len > 8) this.stickPtr.moved = true;
      this.stickV.set(dx / R, -dy / R);
      this.events.stick?.({ ox: this.stickPtr.ox, oy: this.stickPtr.oy, x: dx / R, y: dy / R });
      return;
    }
    if (this.down && this.mode === "walk" && this.down.id === e.pointerId) {
      this.aim.yaw = this.down.yaw + (e.clientX - this.down.x) * 0.0045;
      this.aim.pitch = Math.max(-1.1, Math.min(1.0, this.down.pitch + (e.clientY - this.down.y) * 0.0035));
      if (this.tween?.look) { this.tween.look[2] = this.aim.yaw; this.tween.look[3] = this.aim.pitch; }
      return;
    }
    if (e.pointerType === "mouse" && !this.down) {
      const hit = this.pick(e);
      let o: THREE.Object3D | null = hit?.object ?? null;
      while (o && !o.userData.spot && o !== this.tower.highlight) o = o.parent;
      if (o !== this.hover) {
        if (this.hover) this.hover.scale.setScalar(1);
        this.hover = o; if (o) o.scale.setScalar(o === this.tower.highlight ? 1.06 : 1.25);
        this.renderer.domElement.style.cursor = o || (this.mode === "walk" && hit) ? "pointer" : this.mode === "walk" ? "grab" : "";
      }
    }
  };
  private onUp = (e: PointerEvent) => {
    if (this.stickPtr && this.stickPtr.id === e.pointerId) {
      const moved = this.stickPtr.moved;
      this.stickPtr = null; this.stickV.set(0, 0); this.events.stick?.(null);
      if (moved) return;
      // A tap on the stick side without moving still walks to the point tapped.
      this.down = { x: e.clientX, y: e.clientY, yaw: this.aim.yaw, pitch: this.aim.pitch, id: e.pointerId };
    }
    if (this.down && this.down.id !== e.pointerId) return;
    const d = this.down; this.down = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) return;
    const hit = this.pick(e);
    if (!hit) return;
    let o: THREE.Object3D | null = hit.object;
    while (o && !o.userData.spot && !o.userData.floor && o !== this.tower.highlight && o !== this.tower.facade) o = o.parent;
    if (!o) return;
    if (this.mode === "building") { this.setMode("dollhouse"); return; }
    if (o.userData.spot) { const s = this.plan.spots.find((x) => x.id === o!.userData.spot)!; this.walkTo(s.x, s.z, s.room); return; }
    const local = this.shell.root.worldToLocal(hit.point.clone());
    if (this.mode === "dollhouse") { const r = roomAt(this.plan, local.x, local.z); if (r) this.goRoom(r.id); return; }
    this.walkTo(local.x, local.z);
  };
  private onWheel = (e: WheelEvent) => {
    if (this.mode !== "walk") return;
    e.preventDefault();
    this.camera.fov = Math.max(38, Math.min(85, this.camera.fov + e.deltaY * 0.03));
    this.camera.updateProjectionMatrix();
  };
  private onKey = (e: KeyboardEvent) => {
    if (this.mode !== "walk" || (e.target as HTMLElement)?.tagName === "INPUT") return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (["w", "a", "s", "d", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "q", "e"].includes(k)) { this.keys.add(k); this.tween = null; e.preventDefault(); }
  };
  private onKeyUp = (e: KeyboardEvent) => { this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); };
  /** Held keys walk at up to 1.5 m/s with a short ramp up and down; arrows left and right turn. Walls stop you, doorways
      let you through, so you can walk the whole home. */
  private stepKeys(dt: number) {
    if (this.mode !== "walk") { this.keys.clear(); this.vel.set(0, 0); if (this.stickPtr) { this.stickPtr = null; this.stickV.set(0, 0); this.events.stick?.(null); } return; }
    const has = (...k: string[]) => k.some((x) => this.keys.has(x));
    const turn = (has("ArrowLeft", "q") ? 1 : 0) - (has("ArrowRight", "e") ? 1 : 0);
    if (turn) this.aim.yaw += turn * 1.6 * dt;
    const fwd = (has("w", "ArrowUp") ? 1 : 0) - (has("s", "ArrowDown") ? 1 : 0) + this.stickV.y, side = (has("d") ? 1 : 0) - (has("a") ? 1 : 0) + this.stickV.x;
    const f = new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw)), r = new THREE.Vector2(Math.cos(this.yaw), -Math.sin(this.yaw));
    const want = f.multiplyScalar(fwd).add(r.multiplyScalar(side));
    if (want.lengthSq() > 1) want.normalize();
    want.multiplyScalar(1.5);
    this.vel.lerp(want, 1 - Math.exp(-dt * 7));
    if (this.vel.lengthSq() < 1e-5) return;
    const local = this.shell.root.worldToLocal(this.camera.position.clone());
    const nx = local.x + this.vel.x * dt, nz = local.z + this.vel.y * dt;
    const from = roomAt(this.plan, local.x, local.z), to = roomAt(this.plan, nx, nz);
    const ok = to && (to.id === from?.id ? nx > to.x + 0.3 && nx < to.x + to.w - 0.3 && nz > to.z + 0.3 && nz < to.z + to.d - 0.3 : this.throughDoor(local.x, local.z, nx, nz));
    if (!ok) { this.vel.multiplyScalar(0.3); return; }
    this.camera.position.x += nx - local.x; this.camera.position.z += nz - local.z;
    if (to && to.id !== this.room) { this.room = to.id; this.events.room?.(to.id); }
  }
  /** True when a step from one room to the next crosses a wall at an opening. */
  private throughDoor(x0: number, z0: number, x1: number, z1: number) {
    for (const w of this.plan.walls) {
      if (w.kind === "glass" && !w.openings.length) continue;
      const [ax, az] = w.a, [bx, bz] = w.b;
      const d = (bx - ax) * (z1 - z0) - (bz - az) * (x1 - x0);
      if (Math.abs(d) < 1e-9) continue;
      const t = ((x0 - ax) * (z1 - z0) - (z0 - az) * (x1 - x0)) / d;
      const u = ((x0 - ax) * (bz - az) - (z0 - az) * (bx - ax)) / d;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const L = Math.hypot(bx - ax, bz - az), s = t * L;
      return w.openings.some((o) => s > o.t + 0.15 && s < o.t + o.w - 0.15);
    }
    return true;
  }
  private onVisible = () => { if (document.hidden) this.stop(); else this.start(); };

  /* ------------------------------------------------ loop ------------------------------------------------ */

  start() { if (this.running || this.disposed) return; this.running = true; this.last = performance.now(); this.renderer.setAnimationLoop(this.frame); }
  stop() { if (this.renderer.xr.isPresenting) return; this.running = false; this.renderer.setAnimationLoop(null); }

  private frame = () => {
    const now = performance.now(); const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const k = ease(tw.t);
      this.camera.position.lerpVectors(tw.from, tw.to, k);
      const kw = tw.look ? walkEase(tw.t) : k;
      if (tw.look) { this.camera.position.lerpVectors(tw.from, tw.to, kw); this.aim.yaw = tw.look[0] + (tw.look[2] - tw.look[0]) * kw; this.aim.pitch = tw.look[1] + (tw.look[3] - tw.look[1]) * kw; }
      else { this.controls.target.lerpVectors(tw.tFrom, tw.tTo, k); this.camera.lookAt(this.controls.target); }
      if (tw.t >= 1) { this.tween = null; tw.done?.(); }
    } else if (this.controls.enabled) this.controls.update();
    if (this.mode === "walk" && !this.renderer.xr.isPresenting) {
      this.stepKeys(dt);
      const a = 1 - Math.exp(-dt * 12);
      this.yaw += (this.aim.yaw - this.yaw) * a; this.pitch += (this.aim.pitch - this.pitch) * a;
      this.applyLook();
    }
    this.xrHook?.(dt);
    // Spot rings breathe gently, so they read as places to go.
    const t = performance.now() / 1000;
    this.shell.spots.children.forEach((s, i) => { if (s !== this.hover) s.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.04); });
    if (!this.renderHook?.()) this.renderer.render(this.scene, this.camera);
    this.updateOverlay(t);
  };

  private v = new THREE.Vector3();
  private updateOverlay(t: number) {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    const place = (el: HTMLElement | null, p: THREE.Vector3, show: boolean) => {
      if (!el) return;
      this.v.copy(p).project(this.camera);
      const vis = show && this.v.z < 1 && Math.abs(this.v.x) < 1.1 && Math.abs(this.v.y) < 1.1;
      el.style.opacity = vis ? "1" : "0";
      el.style.visibility = vis ? "visible" : "hidden";
      el.style.transform = `translate3d(${((this.v.x + 1) / 2) * w}px, ${((1 - this.v.y) / 2) * h}px, 0) translate(-50%, -100%)`;
    };
    place(this.overlay.pin, this.tower.unitAnchor, this.mode === "building" && !this.renderer.xr.isPresenting);
    // Room pins: larger rooms first, and a pin that would overlap one already placed waits until the view turns.
    const placed: [number, number, number, number][] = [];
    const order = [...this.overlay.labels.entries()].map(([id, el]) => ({ id, el, r: this.plan.rooms.find((x) => x.id === id) })).filter((x) => x.r).sort((a, b) => b.r!.w * b.r!.d - a.r!.w * a.r!.d);
    for (const { el, r } of order) {
      const room = r!;
      const p = new THREE.Vector3(this.origin.x + room.x + room.w / 2, this.origin.y + 0.4, this.origin.z + room.z + room.d / 2);
      let show = this.mode === "dollhouse";
      if (show) {
        this.v.copy(p).project(this.camera);
        const x = ((this.v.x + 1) / 2) * w, y = ((1 - this.v.y) / 2) * h;
        const bw = el.offsetWidth || 120, bh = el.offsetHeight || 40;
        const box: [number, number, number, number] = [x - bw / 2, y - bh, x + bw / 2, y];
        if (placed.some((q) => box[0] < q[2] + 4 && box[2] > q[0] - 4 && box[1] < q[3] + 4 && box[3] > q[1] - 4)) show = false;
        else placed.push(box);
      }
      place(el, p, show);
    }
    // Position and heading on the floor plan, at most 20 times a second.
    if (this.overlay.cone && this.mode === "walk" && t - this.lastPose > 0.05) {
      this.lastPose = t;
      const local = this.shell.root.worldToLocal(this.camera.position.clone());
      const deg = (-this.yaw * 180) / Math.PI;
      this.overlay.cone.setAttribute("transform", `translate(${local.x} ${local.z}) rotate(${deg})`);
    }
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h || this.renderer.xr.isPresenting) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Where the camera stands, in apartment coordinates, for VR to start from the same place. */
  standing() { const l = this.shell.root.worldToLocal(this.camera.position.clone()); return { x: l.x, z: l.z, yaw: this.yaw }; }
  dollhouseCenter() { return new THREE.Vector3(this.origin.x + this.plan.width / 2, this.origin.y, this.origin.z + this.plan.depth / 2); }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.ro.disconnect();
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("visibilitychange", this.onVisible);
    this.controls.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (mat) for (const x of Array.isArray(mat) ? mat : [mat]) x.dispose();
    });
    for (const t of this.envs.values()) t.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

export { STOREY };
