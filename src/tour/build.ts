/* Builds an apartment in three.js from a floor plan (./spec): floors, walls with door openings, a glass facade with
   mullions and a sliding door, a balcony, ceilings with downlights, and furniture. Built-in pieces (kitchen, beds,
   bathrooms, dining table) are modelled here; loose furniture comes from the CC0 models in ./assets. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Plan, Room, Wall } from "./spec";
import { instance, loadAll, loadModel, loadTexture, type ModelKey } from "./assets";

export type Mats = ReturnType<typeof makeMaterials>;

export function makeMaterials() {
  const std = (color: string, roughness = 0.8, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  return {
    // Warm limewash plaster rather than flat white; the slight bump comes from a generated plaster map.
    wall: std("#e9e1d3", 0.92, 0, { emissive: new THREE.Color("#efe4d2"), emissiveIntensity: 0.04 }),
    accent: std("#cdbfa9", 0.95),
    travertine: std("#d9cbb4", 0.55),
    sheer: new THREE.MeshStandardMaterial({ color: "#f4efe5", roughness: 1, transparent: true, opacity: 0.82, side: THREE.DoubleSide, emissive: new THREE.Color("#fff3df"), emissiveIntensity: 0.08 }),
    drape: std("#8f7f6a", 1, 0, { side: THREE.DoubleSide }),
    brass: std("#b8934a", 0.32, 1),
    cove: new THREE.MeshStandardMaterial({ color: "#fff6e6", emissive: new THREE.Color("#ffdcaa"), emissiveIntensity: 1.2, roughness: 1 }),
    shade: new THREE.MeshStandardMaterial({ color: "#f7efe0", emissive: new THREE.Color("#ffd9a3"), emissiveIntensity: 0.7, roughness: 1, side: THREE.DoubleSide }),
    // A little emission stands in for light bounced off the floor, which real-time lighting does not compute.
    ceiling: std("#f3efe7", 1, 0, { emissive: new THREE.Color("#f4ecdf"), emissiveIntensity: 0.24 }),
    wood: std("#b58a5d", 0.55),
    stone: std("#ebe8e3", 0.22),
    glass: new THREE.MeshPhysicalMaterial({ color: "#d9ecea", roughness: 0.03, metalness: 0, transparent: true, opacity: 0.1, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false }),
    frame: std("#2b2926", 0.35, 0.75),
    oak: std("#c69c70", 0.5),
    walnut: std("#5a3a25", 0.45),
    lacquer: std("#f1eee8", 0.32),
    greige: std("#b9ae9c", 0.6),
    fabric: std("#d8d0c2", 1),
    fabricDark: std("#5f6b63", 1),
    linen: std("#f7f5f0", 0.95),
    throw: std("#c9a227", 0.9),
    gold: std("#d6b24a", 0.25, 1),
    steel: std("#c8cbcd", 0.28, 1),
    mirror: std("#ffffff", 0.02, 1),
    black: std("#0c0d0e", 0.18, 0.3),
    ceramic: std("#ffffff", 0.12),
    rug: std("#ffffff", 1),
    rugB: std("#ffffff", 1),
    water: std("#6fb7c7", 0.05, 0, { transparent: true, opacity: 0.85 }),
    leaf: std("#3f6b3a", 0.7),
    light: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color("#fff1d6"), emissiveIntensity: 0.6, roughness: 1 }),
  };
}

/** Loads the parquet and marble maps into the shared floor materials. ARM maps carry AO, roughness and metalness. */
export async function texture(mats: Mats) {
  const [wd, wn, wa, sd, sn, sa] = await Promise.all([
    loadTexture("herringbone_parquet_Diffuse.webp"), loadTexture("herringbone_parquet_nor_gl.webp", false), loadTexture("herringbone_parquet_arm.webp", false),
    loadTexture("marble_01_Diffuse.webp"), loadTexture("marble_01_nor_gl.webp", false), loadTexture("marble_01_arm.webp", false),
  ]);
  Object.assign(mats.wood, { map: wd, normalMap: wn, roughnessMap: wa, aoMap: wa, color: new THREE.Color("#ffffff"), roughness: 1 });
  Object.assign(mats.stone, { map: sd, normalMap: sn, roughnessMap: sa, color: new THREE.Color("#ffffff"), roughness: 0.6 });
  mats.wood.normalScale.set(0.6, 0.6);
  mats.wood.needsUpdate = true; mats.stone.needsUpdate = true;
  const plaster = canvasTex(512, (g, n) => {
    g.fillStyle = "#808080"; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) { const v = 110 + Math.random() * 40; g.fillStyle = `rgba(${v},${v},${v},0.16)`; g.beginPath(); g.ellipse(Math.random() * n, Math.random() * n, 6 + Math.random() * 30, 3 + Math.random() * 14, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
  }, false, 3);
  Object.assign(mats.wall, { roughnessMap: plaster, bumpMap: plaster, bumpScale: 0.35 }); mats.wall.needsUpdate = true;
  mats.rug.map = rugTexture("#d9ccb4", "#b9a684", "#8d7a5c"); mats.rug.needsUpdate = true;
  mats.rugB.map = rugTexture("#c9c3b6", "#7f8a7d", "#4f5d52"); mats.rugB.needsUpdate = true;
}

function canvasTex(n: number, draw: (g: CanvasRenderingContext2D, n: number) => void, color = true, repeat = 1) {
  const c = document.createElement("canvas"); c.width = c.height = n;
  draw(c.getContext("2d")!, n);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  return t;
}
/** A hand-knotted style rug: a field with soft mottling, a border and a fine inner line. */
function rugTexture(field: string, border: string, line: string) {
  return canvasTex(1024, (g, n) => {
    g.fillStyle = field; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "0,0,0"},0.035)`; g.fillRect(Math.random() * n, Math.random() * n, 2 + Math.random() * 6, 1); }
    g.strokeStyle = border; g.lineWidth = n * 0.05; g.strokeRect(n * 0.06, n * 0.06, n * 0.88, n * 0.88);
    g.strokeStyle = line; g.lineWidth = n * 0.006; g.strokeRect(n * 0.115, n * 0.115, n * 0.77, n * 0.77);
    g.globalAlpha = 0.25; g.strokeStyle = line; g.lineWidth = n * 0.004;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(n / 2, n / 2, n * (0.06 + i * 0.045), 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1;
  });
}
/** Abstract canvases for the walls, in the warm sand, olive and gold of the scheme. */
const ART: [string, string, string][] = [["#e6dccb", "#b48a4f", "#3f5547"], ["#d9d3c7", "#2f4a3f", "#c9a227"], ["#efe7da", "#8f6a46", "#c2b39b"]];
const artCache: THREE.Texture[] = [];
function artTexture(i: number) {
  if (artCache[i]) return artCache[i];
  const [bg, a, b] = ART[i % ART.length];
  const t = canvasTex(512, (g, n) => {
    g.fillStyle = bg; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 1800; k++) { g.fillStyle = "rgba(0,0,0,0.025)"; g.fillRect(Math.random() * n, Math.random() * n, 1, 1 + Math.random() * 3); }
    g.fillStyle = a; g.beginPath(); g.arc(n * (0.38 + 0.1 * i), n * 0.56, n * 0.27, 0, Math.PI * 2); g.fill();
    g.fillStyle = b; g.globalAlpha = 0.9; g.fillRect(n * 0.16, n * (0.18 + 0.05 * i), n * 0.5, n * 0.07);
    g.globalAlpha = 0.6; g.beginPath(); g.moveTo(0, n * 0.82); g.bezierCurveTo(n * 0.3, n * 0.7, n * 0.6, n * 0.95, n, n * 0.78); g.lineTo(n, n); g.lineTo(0, n); g.closePath(); g.fill();
    g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  artCache[i] = t;
  return t;
}

const shadows = (o: THREE.Object3D, cast = true) => { o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
/** A box, optionally with softened edges, placed by its centre. */
function B(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0, r = 0) {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/* ------------------------------------------------ shell ------------------------------------------------ */

export interface Shell { root: THREE.Group; walls: THREE.Group; ceilings: THREE.Group; floors: THREE.Group; lights: THREE.Group; spots: THREE.Group; furniture: THREE.Group; glass: THREE.Mesh[] }

export function buildShell(plan: Plan, mats: Mats): Shell {
  const root = new THREE.Group(); root.name = "apartment";
  const walls = new THREE.Group(); const ceilings = new THREE.Group(); const floors = new THREE.Group(); const lights = new THREE.Group(); const spots = new THREE.Group(); const furniture = new THREE.Group();
  root.add(walls, ceilings, floors, lights, spots, furniture);
  const H = plan.height;
  const glass: THREE.Mesh[] = [];

  // Floors, with UVs in metres so one texture tile covers 1.8 m whichever room it is in.
  for (const r of plan.rooms) {
    const g = new THREE.PlaneGeometry(r.w, r.d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r.w / 1.8 + r.x / 1.8, uv.getY(i) * r.d / 1.8 + r.z / 1.8);
    const m = new THREE.Mesh(g, r.floor === "wood" ? mats.wood : mats.stone);
    m.rotation.x = -Math.PI / 2;
    m.position.set(r.x + r.w / 2, 0, r.z + r.d / 2);
    m.receiveShadow = true;
    m.userData = { floor: true, room: r.id };
    m.name = `floor:${r.id}`;
    floors.add(m);
    if (r.kind === "balcony") continue;
    const c = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), mats.ceiling);
    c.rotation.x = Math.PI / 2;
    c.position.set(r.x + r.w / 2, H, r.z + r.d / 2);
    c.castShadow = true; // the slab above shades the floor, so sunlight only comes in through the glass
    ceilings.add(c);
    // A plaster bulkhead round the room with a warm LED line in its shadow gap, as in most new Dubai apartments.
    if (r.kind !== "corridor" && r.kind !== "store" && r.w > 2.2 && r.d > 2.2) {
      const bw = 0.32, bh = 0.14;
      const sides: [number, number, number, number][] = [[r.x + r.w / 2, r.z + bw / 2, r.w, bw], [r.x + r.w / 2, r.z + r.d - bw / 2, r.w, bw], [r.x + bw / 2, r.z + r.d / 2, bw, r.d - 2 * bw], [r.x + r.w - bw / 2, r.z + r.d / 2, bw, r.d - 2 * bw]];
      for (const [x, z, w, d] of sides) { const b = B(w, bh, d, mats.ceiling, x, H - bh / 2, z); b.castShadow = false; ceilings.add(b); }
      const strips: [number, number, number, number][] = [[r.x + r.w / 2, r.z + bw + 0.012, r.w - 2 * bw, 0.012], [r.x + r.w / 2, r.z + r.d - bw - 0.012, r.w - 2 * bw, 0.012], [r.x + bw + 0.012, r.z + r.d / 2, 0.012, r.d - 2 * bw], [r.x + r.w - bw - 0.012, r.z + r.d / 2, 0.012, r.d - 2 * bw]];
      for (const [x, z, w, d] of strips) { const l = B(w, 0.02, d, mats.cove, x, H - bh - 0.012, z); l.castShadow = false; l.receiveShadow = false; ceilings.add(l); }
    }
    // Downlights on a grid, and one warm light per room for the evening.
    const nx = Math.max(1, Math.round(r.w / 1.9)), nz = Math.max(1, Math.round(r.d / 1.9));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 16), mats.light);
      dl.position.set(r.x + (i + 0.5) * r.w / nx, H - 0.006, r.z + (j + 0.5) * r.d / nz);
      dl.castShadow = false;
      ceilings.add(dl);
    }
    const pl = new THREE.PointLight("#ffd2a1", 0, Math.max(r.w, r.d) * 1.6, 2);
    pl.position.set(r.x + r.w / 2, H - 0.35, r.z + r.d / 2);
    pl.userData.room = r.id;
    lights.add(pl);
  }

  for (const w of plan.walls) walls.add(w.kind === "glass" ? glassWall(w, H, mats, glass) : solidWall(w, H, mats));
  walls.add(balcony(plan, mats, glass));

  // Where a person can stand: a soft ring on the floor of each room.
  for (const s of plan.spots) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.14, depthWrite: false }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.27, 0.32, 48), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false }));
    disc.rotation.x = ring.rotation.x = -Math.PI / 2;
    g.add(disc, ring);
    g.position.set(s.x, 0.012, s.z);
    g.userData = { spot: s.id };
    g.name = `spot:${s.id}`;
    spots.add(g);
  }
  return { root, walls, ceilings, floors, lights, spots, furniture, glass };
}

function along(w: Wall) {
  const [ax, az] = w.a, [bx, bz] = w.b;
  const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
  return { ax, az, L, ux, uz, rot: -Math.atan2(uz, ux) };
}

function solidWall(w: Wall, H: number, mats: Mats) {
  const g = new THREE.Group();
  const { ax, az, L, ux, uz, rot } = along(w);
  const t = w.kind === "ext" ? 0.2 : 0.12;
  const put = (s: number, e: number, y0: number, y1: number) => {
    if (e - s < 0.005 || y1 - y0 < 0.005) return;
    const m = B(e - s, y1 - y0, t, mats.wall, 0, 0, 0);
    const c = (s + e) / 2;
    m.position.set(ax + ux * c, (y0 + y1) / 2, az + uz * c);
    m.rotation.y = rot;
    m.userData.wall = true;
    g.add(m);
  };
  let s = 0;
  for (const o of [...w.openings].sort((a, b) => a.t - b.t)) {
    put(s, o.t, 0, H);
    put(o.t, o.t + o.w, o.h, H);
    if (o.kind === "door") g.add(doorSet(o.t, o.w, o.h, t, { ax, az, ux, uz, rot }, mats, w.kind === "ext"));
    s = o.t + o.w;
  }
  put(s, L, 0, H);
  // Skirting on both faces.
  const sk = B(L, 0.08, t + 0.02, mats.lacquer, ax + ux * L / 2, 0.04, az + uz * L / 2);
  sk.rotation.y = rot; sk.castShadow = false;
  g.add(sk);
  return g;
}

function doorSet(t: number, w: number, h: number, depth: number, a: { ax: number; az: number; ux: number; uz: number; rot: number }, mats: Mats, front: boolean) {
  const g = new THREE.Group();
  const at = (s: number) => [a.ax + a.ux * s, a.az + a.uz * s] as const;
  // Frame.
  for (const s of [t + 0.02, t + w - 0.02]) { const [x, z] = at(s); const f = B(0.04, h, depth + 0.03, mats.lacquer, x, h / 2, z); f.rotation.y = a.rot; g.add(f); }
  const [hx, hz] = at(t + w / 2); const head = B(w, 0.05, depth + 0.03, mats.lacquer, hx, h - 0.025, hz); head.rotation.y = a.rot; g.add(head);
  // Leaf: the front door is shut, inner doors stand open.
  const leaf = new THREE.Group();
  const panel = B(w - 0.06, h - 0.04, 0.04, front ? mats.walnut : mats.lacquer, (w - 0.06) / 2, (h - 0.04) / 2, 0);
  const handle = B(0.14, 0.02, 0.02, mats.gold, w - 0.18, 1.02, front ? -0.04 : 0.04);
  leaf.add(panel, handle);
  const [px, pz] = at(t + 0.03);
  leaf.position.set(px, 0.01, pz);
  leaf.rotation.y = a.rot + (front ? 0 : -1.35);
  g.add(leaf);
  return g;
}

function glassWall(w: Wall, H: number, mats: Mats, glass: THREE.Mesh[]) {
  const g = new THREE.Group();
  const { ax, az, L, ux, uz, rot } = along(w);
  const at = (s: number, y: number, mesh: THREE.Mesh) => { mesh.position.set(ax + ux * s, y, az + uz * s); mesh.rotation.y = rot; g.add(mesh); return mesh; };
  at(L / 2, 0.03, B(L, 0.06, 0.12, mats.frame));
  at(L / 2, H - 0.03, B(L, 0.06, 0.12, mats.frame));
  const n = Math.max(1, Math.round(L / 1.45));
  for (let i = 0; i <= n; i++) at((i * L) / n, H / 2, B(0.05, H, 0.1, mats.frame));
  const slide = w.openings.find((o) => o.kind === "slide");
  for (let i = 0; i < n; i++) {
    const s0 = (i * L) / n, s1 = ((i + 1) * L) / n;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(s1 - s0 - 0.05, H - 0.12, 0.012), mats.glass);
    pane.castShadow = false; pane.receiveShadow = false; pane.renderOrder = 2;
    const open = slide && s0 < slide.t + slide.w && s1 > slide.t;
    at((s0 + s1) / 2 + (open ? (s1 - s0) * 0.82 : 0), H / 2, pane);
    if (open) pane.position.z -= 0.07;
    glass.push(pane);
  }
  return g;
}

function balcony(plan: Plan, mats: Mats, glass: THREE.Mesh[]) {
  const g = new THREE.Group();
  const b = plan.rooms.find((r) => r.kind === "balcony");
  if (!b) return g;
  const slab = B(b.w + 0.3, 0.22, b.d + 0.15, mats.lacquer, b.x + b.w / 2, -0.12, b.z + b.d / 2 - 0.05);
  g.add(slab);
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), rot = -Math.atan2(z1 - z0, x1 - x0);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(L, 1.05, 0.015), mats.glass); pane.position.set((x0 + x1) / 2, 0.55, (z0 + z1) / 2); pane.rotation.y = rot; pane.renderOrder = 2; g.add(pane); glass.push(pane);
    const top = B(L, 0.04, 0.06, mats.frame, (x0 + x1) / 2, 1.1, (z0 + z1) / 2); top.rotation.y = rot; g.add(top);
  };
  rail(b.x, b.z, b.x + b.w, b.z);
  rail(b.x, b.z, b.x, 0);
  rail(b.x + b.w, b.z, b.x + b.w, 0);
  return g;
}

/* ------------------------------------------------ furniture ------------------------------------------------ */

type Place = { key: ModelKey; x: number; z: number; rot: number; fit?: [number, number]; height?: number; y?: number; hang?: number };

/** Builds the fitted pieces now, and loads the loose furniture in order of importance, reporting progress. */
export async function furnish(plan: Plan, shell: Shell, mats: Mats, onProgress: (done: number, total: number) => void) {
  const H = plan.height;
  const f = shell.furniture;
  const places: Place[] = [];
  for (const r of plan.rooms) {
    if (r.kind === "living") living(r, plan, f, mats, places);
    else if (r.kind === "kitchen") kitchen(r, plan, f, mats);
    else if (r.kind === "entry") entry(r, plan, f, mats, places);
    else if (r.kind === "bedroom" || r.kind === "master") bedroom(r, f, mats, places, r.kind === "master");
    else if (r.kind === "bath" || r.kind === "ensuite") bath(r, f, mats, r.kind === "ensuite");
    else if (r.kind === "store") store(r, f, mats);
    else if (r.kind === "balcony") terrace(r, f, mats, places);
    if (r.z === 0 && r.kind !== "balcony") curtains(r, H, f, mats);
  }
  // Order: what you see first from the living room loads first.
  const order: ModelKey[] = ["sofa", "coffeeTable", "console", "diningChair", "pendant", "lounge", "plantBig", "armchair", "sideTable", "shelves", "frame", "plantSmall", "vase"];
  places.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const keys = [...new Set(places.map((p) => p.key))];
  await loadAll(keys.map((k) => async () => {
    const g = await loadModel(k);
    for (const p of places.filter((q) => q.key === k)) {
      const o = instance(g, { fit: p.fit, height: p.height });
      const y = p.hang !== undefined ? H - p.hang - (o.userData.size as THREE.Vector3).y : p.y ?? 0;
      o.position.set(p.x, y, p.z);
      o.rotation.y = p.rot;
      o.userData.furniture = k;
      f.add(o);
    }
  }), onProgress);
}

/** Sheer curtains gathered at each end of the glass, hung from a pocket in the bulkhead. */
function curtains(r: Room, H: number, f: THREE.Group, m: Mats) {
  const h = H - 0.17, w = Math.min(0.7, r.w * 0.16);
  const geo = new THREE.PlaneGeometry(w, h, 28, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / w + 0.5) * Math.PI * 9) * 0.035);
  geo.computeVertexNormals();
  for (const x of [r.x + 0.12 + w / 2, r.x + r.w - 0.12 - w / 2]) {
    const c = new THREE.Mesh(geo, m.sheer); c.position.set(x, 0.015 + h / 2, 0.2); c.castShadow = false; c.receiveShadow = true; f.add(c);
  }
}

/** A framed canvas hung flat on a wall; `rot` turns it to face into the room. */
function art(i: number, w: number, h: number, x: number, y: number, z: number, rot: number, f: THREE.Group, m: Mats) {
  const g = new THREE.Group();
  g.add(B(w + 0.06, h + 0.06, 0.035, m.walnut, 0, 0, 0));
  const canvas = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: artTexture(i), roughness: 0.9 }));
  canvas.position.z = 0.019; g.add(canvas);
  g.position.set(x, y, z); g.rotation.y = rot;
  shadows(g); f.add(g);
}

/** A floor lamp with a linen shade that glows. */
function floorLamp(x: number, z: number, f: THREE.Group, m: Mats) {
  f.add(B(0.32, 0.025, 0.32, m.black, x, 0.0125, z, 0.01), B(0.025, 1.5, 0.025, m.brass, x, 0.76, z));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.3, 32, 1, true), m.shade); shade.position.set(x, 1.58, z); f.add(shade);
}

/** A wall light: a brass arm and a small glowing shade. */
function sconce(x: number, y: number, z: number, rot: number, f: THREE.Group, m: Mats) {
  const g = new THREE.Group();
  g.add(B(0.06, 0.12, 0.02, m.brass, 0, 0, 0), B(0.02, 0.02, 0.16, m.brass, 0, 0, 0.08));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 24, 1, true), m.shade); shade.position.set(0, 0.04, 0.17); g.add(shade);
  g.position.set(x, y, z); g.rotation.y = rot; f.add(g);
}

function living(r: Room, plan: Plan, f: THREE.Group, m: Mats, places: Place[]) {
  const H = plan.height;
  const studio = r.name.startsWith("Living and sleeping");
  const xr = r.x + r.w; // the TV wall
  const zc = r.d * 0.42;
  // Lounge zone: TV wall on the right, sofa facing it.
  places.push({ key: "console", x: xr - 0.24, z: zc, rot: -Math.PI / 2, fit: [1.8, 0.45] });
  const tv = B(1.42, 0.82, 0.035, m.black, xr - 0.08, 1.45, zc); tv.rotation.y = -Math.PI / 2; f.add(tv);
  const panel = B(0.02, 2.2, 2.6, m.oak, xr - 0.07, 1.1, zc); f.add(panel); // oak slat wall behind the TV
  for (let i = -6; i <= 6; i++) f.add(B(0.03, 2.2, 0.06, m.walnut, xr - 0.05, 1.1, zc + i * 0.2));
  const sx = Math.max(r.x + 1.2, xr - 3.25);
  places.push({ key: "sofa", x: sx, z: zc, rot: Math.PI / 2, fit: [2.3, 1.0] });
  places.push({ key: "coffeeTable", x: (sx + xr) / 2 - 0.1, z: zc, rot: 0, fit: [0.9, 0.9] });
  f.add(B(2.9, 0.012, 2.1, m.rug, (sx + xr) / 2 - 0.2, 0.007, zc));
  places.push({ key: "lounge", x: Math.min(xr - 1.1, sx + 1.4), z: 0.85, rot: Math.PI * 0.85, fit: [0.8, 0.85] });
  places.push({ key: "plantBig", x: xr - 0.45, z: 0.45, rot: 0, height: 1.35 });
  floorLamp(sx - 0.15, zc - 1.5, f, m);
  if (studio) {
    // Sleeping zone on the left of a studio.
    bed(r.x + 1.1, r.d * 0.42, Math.PI / 2, 1.6, f, m);
    places.push({ key: "sideTable", x: r.x + 0.3, z: r.d * 0.42 - 1.15, rot: Math.PI / 2, fit: [0.45, 0.45] });
    return;
  }
  // Dining: on the left if the room is wide, otherwise towards the kitchen.
  const wide = r.w >= 6.2;
  const dx = wide ? r.x + 1.55 : r.x + r.w * 0.42, dz = wide ? r.d * 0.52 : r.d - 1.05;
  const along = wide; // table runs along z
  f.add(B(along ? 0.95 : 1.8, 0.045, along ? 1.8 : 0.95, m.walnut, dx, 0.75, dz, 0.01));
  for (const s of [-1, 1]) f.add(B(along ? 0.7 : 0.08, 0.72, along ? 0.08 : 0.7, m.black, dx + (along ? 0 : s * 0.7), 0.36, dz + (along ? s * 0.7 : 0)));
  const seats: [number, number, number][] = along ? [[-0.62, -0.42, Math.PI / 2], [-0.62, 0.42, Math.PI / 2], [0.62, -0.42, -Math.PI / 2], [0.62, 0.42, -Math.PI / 2]] : [[-0.42, -0.62, 0], [0.42, -0.62, 0], [-0.42, 0.62, Math.PI], [0.42, 0.62, Math.PI]];
  for (const [ox, oz, rot] of seats) places.push({ key: "diningChair", x: dx + ox, z: dz + oz, rot, fit: [0.5, 0.58] });
  places.push({ key: "pendant", x: dx, z: dz, rot: 0, hang: 0, height: 0.95 });
  if (wide) places.push({ key: "shelves", x: r.x + 0.3, z: r.d * 0.12 + 0.5, rot: Math.PI / 2, fit: [1.2, 0.4] });
  // A large canvas on the wall by the dining table.
  art(0, 1.3, 0.95, r.x + 0.125, 1.6, wide ? Math.min(r.d - 0.9, r.d * 0.55 + 0.4) : r.d * 0.45, Math.PI / 2, f, m);
  places.push({ key: "vase", x: xr - 0.24, z: zc - 0.7, rot: 0, y: 0.55, height: 0.32 });
  void H;
}

function kitchen(r: Room, plan: Plan, f: THREE.Group, m: Mats) {
  const H = plan.height;
  const back = r.z + r.d; // back wall
  const run = r.w - 0.05;
  // Back run: base cabinets, worktop, splashback, wall cabinets, a tall fridge unit at the right end.
  const fridgeW = 0.7;
  const baseW = run - fridgeW;
  f.add(B(baseW, 0.86, 0.6, m.lacquer, r.x + baseW / 2, 0.43, back - 0.32, 0.01));
  f.add(B(baseW, 0.04, 0.64, m.stone, r.x + baseW / 2, 0.88, back - 0.32));
  f.add(B(baseW, 0.62, 0.02, m.stone, r.x + baseW / 2, 1.21, back - 0.02));
  f.add(B(baseW, 0.72, 0.36, m.lacquer, r.x + baseW / 2, 1.88, back - 0.19, 0.01));
  f.add(B(fridgeW, 2.2, 0.62, m.steel, r.x + run - fridgeW / 2, 1.1, back - 0.32, 0.01));
  f.add(B(0.6, 0.012, 0.5, m.black, r.x + baseW * 0.5, 0.905, back - 0.32)); // cooktop
  f.add(B(0.7, 0.35, 0.4, m.steel, r.x + baseW * 0.5, 1.55, back - 0.22)); // hood
  for (let i = 0; i < Math.floor(baseW / 0.6); i++) f.add(B(0.18, 0.012, 0.012, m.gold, r.x + 0.3 + i * 0.6, 0.78, back - 0.62));
  // Island at the front, half in the living room, with stools on the living side.
  const iw = Math.min(2.2, r.w - 0.7);
  const ix = r.x + r.w / 2, iz = r.z - 0.05;
  f.add(B(iw, 0.86, 0.9, m.oak, ix, 0.43, iz, 0.01));
  f.add(B(iw + 0.06, 0.05, 0.96, m.stone, ix, 0.885, iz));
  f.add(B(0.5, 0.02, 0.38, m.black, ix - iw * 0.22, 0.905, iz)); // sink
  const tap = B(0.03, 0.3, 0.03, m.gold, ix - iw * 0.22, 1.05, iz + 0.25); f.add(tap);
  const n = iw > 1.8 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const sx = ix - iw / 2 + (i + 0.5) * (iw / n);
    f.add(B(0.38, 0.06, 0.38, m.fabricDark, sx, 0.72, iz - 0.78, 0.03));
    f.add(B(0.04, 0.7, 0.04, m.black, sx, 0.35, iz - 0.78));
    f.add(B(0.32, 0.015, 0.32, m.black, sx, 0.02, iz - 0.78));
  }
  // Pendant pair over the island.
  for (const s of [-0.5, 0.5]) {
    const cord = B(0.01, H - 1.75, 0.01, m.black, ix + s * iw * 0.5, (H + 1.75) / 2, iz);
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), m.light); shade.position.set(ix + s * iw * 0.5, 1.7, iz);
    f.add(cord, shade);
  }
}

function entry(r: Room, plan: Plan, f: THREE.Group, m: Mats, places: Place[]) {
  const back = r.z + r.d;
  f.add(B(1.1, 0.06, 0.34, m.walnut, r.x + r.w - 0.75, 0.82, back - 1.3 > r.z ? r.z + 0.2 : back - 0.2));
  const mirror = B(0.7, 1.0, 0.02, m.mirror, r.x + r.w - 0.06, 1.45, r.z + r.d / 2); mirror.rotation.y = Math.PI / 2; f.add(mirror);
  f.add(B(0.4, 1.2, 1.4, m.oak, r.x + r.w - 0.22, 0.6, r.z + r.d / 2 + 0.1, 0.01)); // shoe and coat cabinet
  places.push({ key: "plantSmall", x: r.x + 0.35, z: back - 0.4, rot: 0, height: 0.55 });
  void plan;
}

function bed(x: number, z: number, rot: number, width: number, f: THREE.Group, m: Mats) {
  const g = new THREE.Group();
  const L = 2.1;
  g.add(B(width + 0.1, 0.3, L, m.greige, 0, 0.2, 0, 0.03));
  g.add(B(width, 0.24, L - 0.08, m.linen, 0, 0.47, 0.02, 0.06));
  g.add(B(width + 0.06, 0.08, L * 0.62, m.linen, 0, 0.6, -L * 0.15 + 0.02, 0.04)); // duvet
  g.add(B(width + 0.08, 0.06, 0.55, m.throw, 0, 0.64, -L / 2 + 0.38, 0.03)); // gold throw at the foot
  const pw = width > 1.5 ? 0.62 : 0.55;
  for (const s of width > 1.5 ? [-0.36, 0.36] : [0]) g.add(B(pw, 0.16, 0.38, m.linen, s * (width / 1.6), 0.67, L / 2 - 0.3, 0.07));
  g.add(B(width + 0.5, 1.25, 0.12, m.fabric, 0, 0.62, L / 2 + 0.02, 0.05)); // upholstered headboard
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  shadows(g);
  f.add(g);
}

function bedroom(r: Room, f: THREE.Group, m: Mats, places: Place[], master: boolean) {
  const width = master ? 1.8 : 1.4;
  const head = r.z + r.d; // headboard on the back wall
  const bx = r.x + Math.max(width / 2 + 0.55, (r.w - 0.85) / 2);
  bed(bx, head - 1.12, Math.PI, width, f, m);
  // Feature wall behind the bed: fluted oak with a brass reveal, and a wall light on each side.
  const fw = Math.min(r.w - 1.3, width + 1.6);
  f.add(B(fw, 2.4, 0.03, m.accent, bx, 1.2, head - 0.08));
  const nf = Math.floor(fw / 0.07);
  for (let i = 0; i < nf; i++) { const fl = B(0.05, 2.4, 0.03, master ? m.walnut : m.oak, bx - fw / 2 + 0.035 + i * (fw / nf), 1.2, head - 0.105, 0.012); fl.castShadow = false; f.add(fl); }
  f.add(B(fw, 0.012, 0.012, m.brass, bx, 2.405, head - 0.11));
  for (const s of [-1, 1]) sconce(bx + s * (width / 2 + 0.38), 1.3, head - 0.12, Math.PI, f, m);
  for (const s of [-1, 1]) places.push({ key: "sideTable", x: bx + s * (width / 2 + 0.38), z: head - 0.3, rot: Math.PI, fit: [0.45, 0.42] });
  // Wardrobe on the right wall, clear of the door.
  const wl = Math.max(1.2, r.d - 2.0);
  f.add(B(0.6, 2.4, wl, m.oak, r.x + r.w - 0.33, 1.2, 0.35 + wl / 2, 0.01));
  for (let i = 1; i < 3; i++) f.add(B(0.02, 0.32, 0.02, m.gold, r.x + r.w - 0.64, 1.15, 0.35 + (wl * i) / 3));
  places.push({ key: "frame", x: bx, z: head - 0.15, rot: Math.PI, y: 1.4, height: 0.55 });
  f.add(B(width + 1.2, 0.012, 1.8, m.rugB, bx, 0.007, head - 1.6));
  if (master) places.push({ key: "armchair", x: r.x + 0.6, z: 0.85, rot: Math.PI * 0.8, fit: [0.75, 0.8] });
  places.push({ key: master ? "plantBig" : "plantSmall", x: r.x + 0.4, z: master ? r.d - 0.5 : 0.4, rot: 0, height: master ? 1.2 : 0.55 });
}

function bath(r: Room, f: THREE.Group, m: Mats, ensuite: boolean) {
  const back = r.z + r.d;
  // Vanity on the back wall, right side; shower in the back left corner; toilet on the left wall.
  const vw = Math.min(1.2, r.w - 1.3);
  const vx = r.x + r.w - vw / 2 - 0.1;
  f.add(B(vw, 0.5, 0.5, m.walnut, vx, 0.55, back - 0.27, 0.01));
  f.add(B(vw + 0.04, 0.04, 0.52, m.stone, vx, 0.82, back - 0.27));
  const basin = B(0.42, 0.12, 0.34, m.ceramic, vx, 0.9, back - 0.3, 0.05); f.add(basin);
  f.add(B(0.03, 0.22, 0.03, m.gold, vx, 1.0, back - 0.07));
  f.add(B(vw, 0.9, 0.02, m.mirror, vx, 1.55, back - 0.02));
  f.add(B(vw, 0.02, 0.06, m.gold, vx, 2.05, back - 0.05));
  // Shower.
  const sw = Math.min(1.1, r.w - vw - 0.4), sd = Math.min(1.2, r.d - 0.4);
  f.add(B(sw, 0.04, sd, m.stone, r.x + sw / 2 + 0.05, 0.02, back - sd / 2 - 0.05));
  const glassP = new THREE.Mesh(new THREE.BoxGeometry(0.012, 2.0, sd), m.glass); glassP.position.set(r.x + sw + 0.06, 1.0, back - sd / 2 - 0.05); f.add(glassP);
  f.add(B(0.25, 0.01, 0.25, m.gold, r.x + sw / 2, 2.25, back - sd / 2));
  // Toilet.
  const tz = r.z + Math.min(r.d - sd - 0.5, 0.9);
  const t = new THREE.Group();
  t.add(B(0.38, 0.4, 0.55, m.ceramic, 0, 0.2, 0, 0.12), B(0.38, 0.36, 0.14, m.ceramic, 0, 0.62, -0.26, 0.05));
  t.position.set(r.x + 0.35, 0, tz); t.rotation.y = Math.PI / 2; shadows(t); f.add(t);
  if (ensuite) f.add(B(0.04, 0.6, 0.5, m.gold, r.x + r.w - 0.05, 1.2, r.z + 0.7)); // towel rail
}

function store(r: Room, f: THREE.Group, m: Mats) {
  const back = r.z + r.d;
  f.add(B(0.6, 0.85, 0.6, m.lacquer, r.x + 0.4, 0.43, back - 0.35, 0.02));
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), m.black); door.position.set(r.x + 0.4, 0.43, back - 0.65 - 0.001); door.rotation.y = Math.PI; f.add(door);
  f.add(B(r.w - 0.2, 0.03, 0.4, m.oak, r.x + r.w / 2, 1.6, back - 0.22), B(r.w - 0.2, 0.03, 0.4, m.oak, r.x + r.w / 2, 2.0, back - 0.22));
}

function terrace(r: Room, f: THREE.Group, m: Mats, places: Place[]) {
  const cz = r.z + r.d / 2;
  f.add(B(0.6, 0.03, 0.6, m.black, r.x + r.w * 0.35, 0.65, cz, 0.01), B(0.04, 0.63, 0.04, m.black, r.x + r.w * 0.35, 0.32, cz));
  places.push({ key: "armchair", x: r.x + r.w * 0.35 - 0.75, z: cz, rot: Math.PI / 2, fit: [0.7, 0.75] });
  places.push({ key: "plantBig", x: r.x + r.w - 0.45, z: cz, rot: 0, height: 1.2 });
}
