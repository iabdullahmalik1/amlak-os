/* Headsets and augmented reality for the tour.
   VR: a WebXR immersive session on a headset (Quest, Vision Pro, Pico). Controllers point and select: rings on the
   floor move you, and a panel at hand height offers Buy, Rent, Invest, Book a viewing, rooms and the time of day.
   Phone headset: where WebXR VR is missing (most phones), the view splits for a cardboard-style viewer, the phone's
   gyroscope turns the view and you select by looking at something for a moment.
   AR: Quick Look on iPhone and iPad (a USDZ model made on the device), WebXR hit-test placement on Android Chrome.
   The AR model is a table-top scale model of the apartment or the tower. */
import * as THREE from "three";
import { StereoEffect } from "three/examples/jsm/effects/StereoEffect.js";
import { USDZExporter } from "three/examples/jsm/exporters/USDZExporter.js";
import type { TourEngine } from "./engine";
import type { Light } from "./assets";

export type Action = "buy" | "rent" | "invest" | "viewing";
export interface Offer { buy: boolean; rent: boolean; invest: boolean; price: string; title: string }
type Btn = { id: string; label: string; sub?: string; x: number; y: number; w: number; h: number; on: boolean; tone: "gold" | "green" | "plain" };

/* ------------------------------------------------ the panel ------------------------------------------------ */

/** A panel drawn on a canvas and shown on a plane, so it works in any headset. */
class Panel {
  mesh: THREE.Mesh;
  private canvas = document.createElement("canvas");
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  btns: Btn[] = [];
  hover = "";
  progress = 0;
  constructor(private offer: Offer, private rooms: { id: string; name: string }[], private room: () => string, private light: () => Light) {
    this.canvas.width = 1024; this.canvas.height = 680;
    this.ctx = this.canvas.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false }));
    this.mesh.renderOrder = 10;
    this.layout(); this.draw();
  }
  private layout() {
    const o = this.offer;
    const b: Btn[] = [];
    const W = 1024, pad = 40, gap = 18, bw = (W - pad * 2 - gap * 2) / 3;
    b.push({ id: "buy", label: "Buy", sub: o.buy ? o.price : "Not for sale", x: pad, y: 170, w: bw, h: 120, on: o.buy, tone: "green" });
    b.push({ id: "rent", label: "Rent", sub: o.rent ? o.price : "Not for rent", x: pad + bw + gap, y: 170, w: bw, h: 120, on: o.rent, tone: "green" });
    b.push({ id: "invest", label: "Invest", sub: o.invest ? "From AED 500" : "No shares on offer", x: pad + (bw + gap) * 2, y: 170, w: bw, h: 120, on: o.invest, tone: "gold" });
    b.push({ id: "viewing", label: "Book a viewing", x: pad, y: 310, w: (W - pad * 2 - gap) / 2, h: 92, on: true, tone: "plain" });
    b.push({ id: "next", label: "Next room", x: pad + (W - pad * 2 - gap) / 2 + gap, y: 310, w: (W - pad * 2 - gap) / 2, h: 92, on: true, tone: "plain" });
    const lw = (W - pad * 2 - gap * 3) / 4;
    (["day", "sunset", "night"] as const).forEach((l, i) => b.push({ id: `light:${l}`, label: l === "day" ? "Day" : l === "sunset" ? "Sunset" : "Night", x: pad + i * (lw + gap), y: 422, w: lw, h: 78, on: true, tone: "plain" }));
    b.push({ id: "exit", label: "Exit", x: pad + 3 * (lw + gap), y: 422, w: lw, h: 78, on: true, tone: "plain" });
    this.btns = b;
  }
  draw() {
    const c = this.ctx, W = 1024, H = 680;
    c.clearRect(0, 0, W, H);
    const rr = (x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "rgba(6,45,27,0.94)"); g.addColorStop(1, "rgba(3,23,15,0.94)");
    rr(0, 0, W, H, 48); c.fillStyle = g; c.fill();
    c.strokeStyle = "rgba(223,196,43,0.45)"; c.lineWidth = 3; c.stroke();
    c.fillStyle = "#ffffff"; c.font = "600 46px -apple-system, Inter, sans-serif"; c.fillText(this.offer.title, 40, 78);
    const room = this.rooms.find((r) => r.id === this.room())?.name ?? "";
    c.fillStyle = "rgba(255,255,255,0.62)"; c.font = "500 30px -apple-system, Inter, sans-serif"; c.fillText(`You are in: ${room}`, 40, 128);
    for (const b of this.btns) {
      const hov = this.hover === b.id;
      const sel = b.id === `light:${this.light()}`;
      rr(b.x, b.y, b.w, b.h, 26);
      c.fillStyle = !b.on ? "rgba(255,255,255,0.06)" : b.tone === "gold" ? (hov ? "#f2e188" : "#dfc42b") : b.tone === "green" ? (hov ? "#1f8a52" : "#0c653a") : hov || sel ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.1)";
      c.fill();
      c.fillStyle = !b.on ? "rgba(255,255,255,0.35)" : b.tone === "gold" ? "#1d1700" : "#ffffff";
      c.font = `600 ${b.sub ? 40 : 34}px -apple-system, Inter, sans-serif`;
      c.fillText(b.label, b.x + 26, b.y + (b.sub ? 54 : b.h / 2 + 12));
      if (b.sub) { c.font = "500 26px -apple-system, Inter, sans-serif"; c.globalAlpha = 0.75; c.fillText(b.sub, b.x + 26, b.y + 94); c.globalAlpha = 1; }
      if (hov && this.progress > 0) { c.fillStyle = "rgba(255,255,255,0.35)"; rr(b.x, b.y + b.h - 10, b.w * this.progress, 10, 5); c.fill(); }
    }
    c.fillStyle = "rgba(255,255,255,0.45)"; c.font = "500 24px -apple-system, Inter, sans-serif";
    c.fillText("Layout drawn from the listing. Check the official floor plan before you decide.", 40, 560);
    c.fillText("Point at a ring on the floor to move.", 40, 600);
    this.tex.needsUpdate = true;
  }
  hit(uv: THREE.Vector2) {
    const x = uv.x * 1024, y = (1 - uv.y) * 680;
    return this.btns.find((b) => b.on && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  }
  dispose() { this.tex.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.geometry.dispose(); }
}

/* ------------------------------------------------ shared ------------------------------------------------ */

function placeRig(engine: TourEngine) {
  const s = engine.standing();
  const room = engine.plan.rooms.find((r) => r.id === engine.room);
  const sx = room && engine.mode !== "walk" ? room.x + room.w / 2 : s.x, sz = room && engine.mode !== "walk" ? room.z + room.d / 2 : s.z;
  engine.rig.position.set(engine.origin.x + sx, engine.origin.y, engine.origin.z + sz);
  engine.rig.rotation.set(0, engine.yaw, 0);
}

function handle(engine: TourEngine, id: string, onAction: (a: Action) => void, exit: () => void) {
  if (id === "exit") return exit();
  if (id === "next") {
    const order = engine.plan.spots.map((s) => s.room);
    const next = order[(order.indexOf(engine.room) + 1) % order.length];
    const s = engine.plan.spots.find((x) => x.room === next)!;
    engine.rig.position.set(engine.origin.x + s.x, engine.origin.y, engine.origin.z + s.z);
    engine.room = next;
    return;
  }
  if (id.startsWith("light:")) { void engine.applyLight(id.slice(6) as Light); return; }
  exit();
  setTimeout(() => onAction(id as Action), 250);
}

function teleportFromHit(engine: TourEngine, hit: THREE.Intersection) {
  let o: THREE.Object3D | null = hit.object;
  while (o && !o.userData.spot && !o.userData.floor) o = o.parent;
  if (!o) return false;
  const local = engine.shell.root.worldToLocal(hit.point.clone());
  const s = o.userData.spot ? engine.plan.spots.find((x) => x.id === o!.userData.spot) : null;
  const x = s ? s.x : local.x, z = s ? s.z : local.z;
  engine.rig.position.set(engine.origin.x + x, engine.origin.y, engine.origin.z + z);
  const r = engine.plan.rooms.find((q) => x >= q.x && x <= q.x + q.w && z >= q.z && z <= q.z + q.d);
  if (r) engine.room = r.id;
  return true;
}

/* ------------------------------------------------ WebXR VR ------------------------------------------------ */

export async function vrSupported() {
  try { return !!(navigator as Navigator & { xr?: XRSystem }).xr && (await (navigator as Navigator & { xr: XRSystem }).xr.isSessionSupported("immersive-vr")); } catch { return false; }
}

export async function enterVR(engine: TourEngine, offer: Offer, onAction: (a: Action) => void, onEnd: () => void) {
  const xr = (navigator as Navigator & { xr: XRSystem }).xr;
  const session = await xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor", "hand-tracking"] });
  if (engine.mode !== "walk") engine.setMode("walk", true);
  engine.shell.ceilings.visible = true;
  const cam = engine.camera.position.clone(), camQ = engine.camera.quaternion.clone();
  engine.camera.position.set(0, 0, 0); engine.camera.quaternion.identity();
  placeRig(engine);
  engine.renderer.xr.setReferenceSpaceType("local-floor");
  await engine.renderer.xr.setSession(session);

  const panel = new Panel(offer, engine.plan.rooms.filter((r) => r.kind !== "corridor"), () => engine.room, () => engine.light);
  panel.mesh.position.set(0, 1.05, -0.95); panel.mesh.rotation.x = -0.35;
  engine.rig.add(panel.mesh);
  const ray = new THREE.Raycaster();
  const lines: THREE.Line[] = [];
  const controllers = [0, 1].map((i) => {
    const c = engine.renderer.xr.getController(i);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: "#dfc42b" }));
    line.scale.z = 4; c.add(line); lines.push(line);
    c.addEventListener("select", () => select(c));
    engine.rig.add(c);
    return c;
  });
  const m4 = new THREE.Matrix4();
  const aim = (c: THREE.Object3D) => { m4.identity().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m4); };
  const exit = () => { void session.end(); };
  const select = (c: THREE.Object3D) => {
    aim(c);
    const p = ray.intersectObject(panel.mesh)[0];
    if (p?.uv) { const b = panel.hit(p.uv); if (b) handle(engine, b.id, onAction, exit); panel.draw(); return; }
    const hit = ray.intersectObjects([engine.shell.spots, engine.shell.floors], true)[0];
    if (hit) teleportFromHit(engine, hit);
    panel.draw();
  };
  engine.xrHook = () => {
    let hov = "";
    for (let i = 0; i < controllers.length; i++) {
      aim(controllers[i]);
      const p = ray.intersectObject(panel.mesh)[0];
      if (p?.uv) hov = panel.hit(p.uv)?.id ?? hov;
      lines[i].scale.z = p ? p.distance : 4;
    }
    if (hov !== panel.hover) { panel.hover = hov; panel.draw(); }
  };
  session.addEventListener("end", () => {
    engine.xrHook = null;
    controllers.forEach((c) => engine.rig.remove(c));
    engine.rig.remove(panel.mesh); panel.dispose();
    engine.rig.position.set(0, 0, 0); engine.rig.rotation.set(0, 0, 0);
    engine.camera.position.copy(cam); engine.camera.quaternion.copy(camQ);
    engine.resize();
    onEnd();
  });
}

/* ------------------------------------------------ phone headset ------------------------------------------------ */

/** Split view with gyroscope look and look-to-select, for phones in a cardboard-style viewer. Returns a stop function. */
export async function enterPhoneVR(engine: TourEngine, host: HTMLElement, offer: Offer, onAction: (a: Action) => void, onEnd: () => void) {
  const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (typeof DOE?.requestPermission === "function") { const ok = await DOE.requestPermission().catch(() => "denied"); if (ok !== "granted") throw new Error("motion"); }
  try { await host.requestFullscreen?.(); } catch { /* not allowed, carry on */ }
  try { await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape"); } catch { /* not supported */ }
  if (engine.mode !== "walk") engine.setMode("walk", true);
  const stereo = new StereoEffect(engine.renderer);
  stereo.setEyeSeparation(0.064);
  const size = () => stereo.setSize(host.clientWidth, host.clientHeight);
  size();
  const cam = engine.camera.position.clone();
  placeRig(engine);
  engine.camera.position.set(0, 1.6, 0);
  const startYaw = engine.yaw;
  engine.rig.rotation.set(0, 0, 0);

  const panel = new Panel(offer, engine.plan.rooms, () => engine.room, () => engine.light);
  const anchor = new THREE.Group();
  anchor.rotation.y = startYaw;
  panel.mesh.position.set(0, 0.95, -1.15); panel.mesh.rotation.x = -0.6;
  anchor.add(panel.mesh); engine.rig.add(anchor);
  // Gaze cursor: a ring in front of the eyes that fills while you hold your look.
  const reticle = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.018, 32), new THREE.MeshBasicMaterial({ color: "#ffffff", depthTest: false, transparent: true }));
  const fill = new THREE.Mesh(new THREE.CircleGeometry(0.012, 32), new THREE.MeshBasicMaterial({ color: "#dfc42b", depthTest: false, transparent: true }));
  reticle.position.z = fill.position.z = -1; reticle.renderOrder = fill.renderOrder = 20; fill.scale.setScalar(0.001);
  engine.camera.add(reticle, fill);

  // Gyroscope to camera orientation (the standard device-orientation to quaternion mapping).
  const q = new THREE.Quaternion(), euler = new THREE.Euler(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), z = new THREE.Vector3(0, 0, 1), q0 = new THREE.Quaternion();
  let alpha0: number | null = null;
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.alpha === null) return;
    if (alpha0 === null) alpha0 = e.alpha;
    const a = THREE.MathUtils.degToRad((e.alpha - alpha0) + THREE.MathUtils.radToDeg(startYaw)), b = THREE.MathUtils.degToRad(e.beta ?? 0), g = THREE.MathUtils.degToRad(e.gamma ?? 0);
    const orient = THREE.MathUtils.degToRad((screen.orientation?.angle ?? 0));
    euler.set(b, a, -g, "YXZ");
    q.setFromEuler(euler).multiply(q1).multiply(q0.setFromAxisAngle(z, -orient));
    engine.camera.quaternion.copy(q);
  };
  window.addEventListener("deviceorientation", onOrient);
  window.addEventListener("resize", size);

  const ray = new THREE.Raycaster();
  let target = "", held = 0;
  const stop = () => {
    window.removeEventListener("deviceorientation", onOrient);
    window.removeEventListener("resize", size);
    engine.xrHook = null; engine.renderHook = null;
    engine.camera.remove(reticle, fill); engine.rig.remove(anchor); panel.dispose();
    engine.rig.position.set(0, 0, 0); engine.rig.rotation.set(0, 0, 0);
    engine.camera.position.copy(cam);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    engine.resize();
    onEnd();
  };
  engine.xrHook = (dt) => {
    ray.setFromCamera(new THREE.Vector2(0, 0), engine.camera);
    let id = "";
    const p = ray.intersectObject(panel.mesh)[0];
    if (p?.uv) id = panel.hit(p.uv)?.id ?? "";
    else { const h = ray.intersectObjects([engine.shell.spots], true)[0]; if (h) { let o: THREE.Object3D | null = h.object; while (o && !o.userData.spot) o = o.parent; if (o) id = `spot:${o.userData.spot}`; } }
    if (id !== target) { target = id; held = 0; panel.hover = id; }
    if (id) held += dt;
    const k = Math.min(1, held / 1.4);
    fill.scale.setScalar(Math.max(0.001, k));
    panel.progress = id.startsWith("spot:") ? 0 : k;
    if (id && !id.startsWith("spot:")) panel.draw();
    if (k >= 1) {
      held = -0.8;
      if (id.startsWith("spot:")) { const s = engine.plan.spots.find((x) => x.id === id.slice(5))!; engine.rig.position.set(engine.origin.x + s.x, engine.origin.y, engine.origin.z + s.z); engine.room = s.room; panel.draw(); }
      else handle(engine, id, onAction, stop);
    }
  };
  engine.renderHook = () => { stereo.render(engine.scene, engine.camera); return true; };
  return stop;
}

/* ------------------------------------------------ AR ------------------------------------------------ */

export function arKind(): Promise<"quicklook" | "webxr" | null> {
  const a = document.createElement("a");
  if (a.relList?.supports?.("ar")) return Promise.resolve("quicklook");
  const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
  if (!xr) return Promise.resolve(null);
  return xr.isSessionSupported("immersive-ar").then((ok) => (ok ? "webxr" : null)).catch(() => null);
}

/** A table-top scale model of what the tour is showing: the tower (1:500) or the apartment without its ceilings (1:40). */
export function scaleModel(engine: TourEngine) {
  const g = new THREE.Group();
  if (engine.mode === "building") {
    const t = engine.tower.root.clone(true);
    t.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.visible = false; });
    g.add(t); g.scale.setScalar(1 / 500);
  } else {
    const a = engine.shell.root.clone(true);
    a.position.set(-engine.plan.width / 2, 0, -engine.plan.depth / 2);
    // Children follow buildShell: walls, ceilings, floors, lights, spots, furniture, then the floor plate.
    a.children[1].visible = false;
    a.children[3].visible = false;
    a.children[4].visible = false;
    g.add(a); g.scale.setScalar(1 / 40);
  }
  // Remove what Quick Look and the AR view cannot show, and plain the clipping planes.
  g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && "clippingPlanes" in m) m.clippingPlanes = []; if ((o as THREE.Light).isLight) o.visible = false; });
  return g;
}

export async function quickLook(engine: TourEngine, title: string) {
  const model = scaleModel(engine);
  const scene = new THREE.Scene();
  // Keep only visible meshes, so the exporter sees a clean tree.
  model.traverse((o) => { if (!o.visible) o.parent?.remove(o); });
  scene.add(model);
  const data = await new USDZExporter().parseAsync(scene, { quickLookCompatible: true, maxTextureSize: 1024 });
  const url = URL.createObjectURL(new Blob([data], { type: "model/vnd.usdz+zip" }));
  const a = document.createElement("a");
  a.rel = "ar"; a.href = `${url}#allowsContentScaling=1&canonicalWebPageURL=${encodeURIComponent(location.href)}&checkoutTitle=${encodeURIComponent(title)}`;
  a.appendChild(document.createElement("img"));
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** WebXR AR with hit testing: a ring shows where the model will go; tap to place it, tap again to move it. */
export async function webxrAR(engine: TourEngine, overlay: HTMLElement, onEnd: () => void) {
  const xr = (navigator as Navigator & { xr: XRSystem }).xr;
  const session = await xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay", "local-floor"], domOverlay: { root: overlay } } as XRSessionInit);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#ffffff", "#bbbbbb", 2.2));
  const sun = new THREE.DirectionalLight("#ffffff", 1.5); sun.position.set(1, 2, 1); scene.add(sun);
  scene.environment = engine.scene.environment;
  const model = scaleModel(engine); model.visible = false; scene.add(model);
  const reticle = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#dfc42b" }));
  reticle.matrixAutoUpdate = false; reticle.visible = false; scene.add(reticle);
  const camera = new THREE.PerspectiveCamera();
  const bg = engine.scene.background;
  engine.renderer.setClearAlpha(0);
  engine.renderer.xr.setReferenceSpaceType("local");
  await engine.renderer.xr.setSession(session);
  const viewer = await session.requestReferenceSpace("viewer");
  const source = await session.requestHitTestSource!({ space: viewer });
  session.addEventListener("select", () => { if (reticle.visible) { model.visible = true; model.position.setFromMatrixPosition(reticle.matrix); } });
  engine.renderHook = () => {
    const frame = engine.renderer.xr.getFrame();
    const ref = engine.renderer.xr.getReferenceSpace();
    if (frame && ref && source) {
      const hits = frame.getHitTestResults(source);
      if (hits.length) { const pose = hits[0].getPose(ref); if (pose) { reticle.visible = true; reticle.matrix.fromArray(pose.transform.matrix); } }
      else reticle.visible = false;
    }
    engine.renderer.render(scene, camera);
    return true;
  };
  session.addEventListener("end", () => {
    engine.renderHook = null;
    source?.cancel?.();
    engine.renderer.setClearAlpha(1);
    engine.scene.background = bg;
    engine.resize();
    onEnd();
  });
  return () => void session.end();
}
