/* The world around the home: the tower it sits in (or a villa), a city of towers, the marina and the sky. Built
   procedurally and instanced, so the whole city costs a handful of draw calls. The tower is drawn at true storey
   height, and the apartment from ./build sits inside it at its real floor, so the view from the windows is the
   view from that floor. */
import * as THREE from "three";

export const STOREY = 3.3;

/** Deterministic random numbers, so a building looks the same every visit. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
export const seedOf = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Facade texture: glass or stone bays and slab lines by day, and a second map of lit windows for the evening. */
function facadeTextures(seed: number, stone = false) {
  const r = rng(seed);
  const W = 128, Hh = 512, cols = stone ? 6 : 8, rows = 32;
  const day = document.createElement("canvas"); day.width = W; day.height = Hh;
  const night = document.createElement("canvas"); night.width = W; night.height = Hh;
  const d = day.getContext("2d")!, n = night.getContext("2d")!;
  const g = d.createLinearGradient(0, 0, W, Hh);
  if (stone) { g.addColorStop(0, "#e6dccb"); g.addColorStop(1, "#cbbfa9"); } else { g.addColorStop(0, "#6f8a8f"); g.addColorStop(1, "#3a535a"); }
  d.fillStyle = g; d.fillRect(0, 0, W, Hh);
  n.fillStyle = "#000"; n.fillRect(0, 0, W, Hh);
  const cw = W / cols, rh = Hh / rows;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    d.fillStyle = stone ? `rgba(${60 + r() * 30},${80 + r() * 25},${90 + r() * 25},${0.55 + r() * 0.3})` : `rgba(${170 + r() * 40},${195 + r() * 30},${205 + r() * 30},${0.25 + r() * 0.25})`;
    d.fillRect(x * cw + (stone ? 3 : 1), y * rh + (stone ? 4 : 2), cw - (stone ? 6 : 2), rh - (stone ? 8 : 4));
    if (r() < 0.42) { n.fillStyle = r() < 0.8 ? `rgba(255,${205 + r() * 40},${140 + r() * 60},${0.55 + r() * 0.45})` : "rgba(190,220,255,0.7)"; n.fillRect(x * cw + 2, y * rh + 3, cw - 4, rh - 6); }
  }
  d.fillStyle = stone ? "rgba(255,255,255,0.25)" : "rgba(230,232,228,0.55)";
  for (let y = 0; y < rows; y++) d.fillRect(0, y * rh, W, 1.5);
  const mk = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return { day: mk(day), night: mk(night) };
}

export interface City { root: THREE.Group; setNight: (on: number) => void; water: THREE.Mesh }

/** Towers on every side, water in front of the home's facade (towards -z), a promenade and palms. */
export function makeCity(seed: number, keepClear: number): City {
  const root = new THREE.Group(); root.name = "city";
  const r = rng(seed);
  const texes = [facadeTextures(seed), facadeTextures(seed + 11, true)];
  // Ground: a city block grid (roads, pavements and planted verges) drawn once and repeated.
  const gc = document.createElement("canvas"); gc.width = gc.height = 256;
  const gx = gc.getContext("2d")!;
  gx.fillStyle = "#cfc3a8"; gx.fillRect(0, 0, 256, 256);
  gx.fillStyle = "#bfc09f"; gx.fillRect(22, 22, 212, 212);
  gx.fillStyle = "#d9cfba"; gx.fillRect(30, 30, 196, 196);
  gx.fillStyle = "#7c7f80"; gx.fillRect(0, 0, 256, 13); gx.fillRect(0, 0, 13, 256);
  gx.strokeStyle = "rgba(255,255,255,0.35)"; gx.lineWidth = 1; gx.setLineDash([6, 8]); gx.beginPath(); gx.moveTo(0, 6.5); gx.lineTo(256, 6.5); gx.moveTo(6.5, 0); gx.lineTo(6.5, 256); gx.stroke();
  const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(60, 60); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(4000, 64), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1600, 900), new THREE.MeshStandardMaterial({ color: "#123f49", roughness: 0.12, metalness: 0.55, envMapIntensity: 1.2 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.06, -keepClear - 480); root.add(water);
  const prom = new THREE.Mesh(new THREE.PlaneGeometry(1400, 18), new THREE.MeshStandardMaterial({ color: "#e7dcc6", roughness: 0.9 }));
  prom.rotation.x = -Math.PI / 2; prom.position.set(0, 0.08, -keepClear - 22); prom.receiveShadow = true; root.add(prom);

  // Three tower families so the facade texture repeats at a believable scale on each.
  const mats: THREE.MeshStandardMaterial[] = [];
  const families = [{ n: 40, h: [40, 110] }, { n: 30, h: [110, 210] }, { n: 12, h: [210, 330] }];
  families.forEach((fam, fi) => texes.forEach((tex, ti) => {
    const count = Math.round(fam.n * (ti === 0 ? 0.6 : 0.4));
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const reps = (fam.h[0] + fam.h[1]) / 2 / (STOREY * 32);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * reps);
    const mat = new THREE.MeshStandardMaterial({ map: tex.day, emissiveMap: tex.night, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0, roughness: ti === 0 ? 0.22 : 0.7, metalness: ti === 0 ? 0.45 : 0.05, envMapIntensity: 1.1 });
    mats.push(mat);
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    let i = 0, guard = 0;
    while (i < count && guard++ < 4000) {
      const ang = r() * Math.PI * 2, dist = 260 + Math.pow(r(), 0.8) * 1200;
      const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
      if (z < -keepClear - 30 && z > -keepClear - 900 && Math.abs(x) < 700) continue; // the water
      const h = fam.h[0] + r() * (fam.h[1] - fam.h[0]), w = 22 + r() * 26, d = 20 + r() * 24;
      p.set(x, h / 2, z); s.set(w, h, d); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * Math.PI);
      m4.compose(p, q, s); mesh.setMatrixAt(i++, m4);
    }
    mesh.count = i;
    mesh.castShadow = false; mesh.receiveShadow = false;
    void fi;
    root.add(mesh);
  }));
  // A few slender landmark spires far away across the water.
  const spireMat = new THREE.MeshStandardMaterial({ color: "#aebfc4", metalness: 0.8, roughness: 0.18, envMapIntensity: 1.3 });
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    let y = 0, w = 30 - k * 4;
    for (let t = 0; t < 6; t++) { const h = 55 - t * 4; const b = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.5, h, 6), spireMat); b.position.y = y + h / 2; g.add(b); y += h; w *= 0.78; }
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2, 80, 8), spireMat); tip.position.y = y + 40; g.add(tip);
    g.position.set(-520 + k * 560 + r() * 60, 0, -keepClear - 980 - r() * 200);
    root.add(g);
  }
  // Palms along the promenade.
  root.add(palms(seed, -keepClear - 16, 26));
  return {
    root, water,
    setNight: (on: number) => { (ground.material as THREE.MeshStandardMaterial).color.setRGB(1 - on * 0.72, 1 - on * 0.7, 1 - on * 0.64); for (const m of mats) { m.emissiveIntensity = on * 1.25; m.metalness = 0.45 - on * 0.3; } spireMat.emissive = new THREE.Color("#7fa9c2"); spireMat.emissiveIntensity = on * 0.25; },
  };
}

export function palms(seed: number, z: number, n: number, spread = 520) {
  const r = rng(seed + 3);
  const g = new THREE.Group();
  const trunk = new THREE.MeshStandardMaterial({ color: "#8a7255", roughness: 1 });
  const leaf = new THREE.MeshStandardMaterial({ color: "#46703d", roughness: 0.8, side: THREE.DoubleSide });
  const frond = new THREE.PlaneGeometry(0.9, 4.2); frond.translate(0, 2.1, 0);
  for (let i = 0; i < n; i++) {
    const p = new THREE.Group();
    const h = 7 + r() * 4;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, h, 7), trunk); t.position.y = h / 2; t.castShadow = true; p.add(t);
    for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(frond, leaf); f.position.y = h; f.rotation.set(-1.0 - r() * 0.4, (k / 9) * Math.PI * 2, 0, "YXZ"); f.castShadow = true; p.add(f); }
    p.position.set(-spread / 2 + (i / n) * spread + r() * 8, 0, z + r() * 6);
    g.add(p);
  }
  return g;
}

export interface Tower { root: THREE.Group; height: number; floors: number; unitY: number; front: number; size: [number, number]; highlight: THREE.Mesh; unitAnchor: THREE.Vector3; facade: THREE.Group; glass?: THREE.MeshPhysicalMaterial; style?: string }

/* ------------------------------------------------ towers ------------------------------------------------ */

export type TowerStyle = "crown" | "twist" | "spire" | "twin" | "slab" | "oval" | "fins" | "cluster";
/** Each listed building gets the form closest to the real one, so a tour of Cayan Tower turns and Act One Act Two is
    a pair. Any other building is given a form from its name, so the same building always looks the same. */
const STYLE_BY_NAME: [RegExp, TowerStyle][] = [
  [/cayan/i, "twist"], [/princess|al majara|boulevard point|burj royale/i, "spire"], [/act one|harbour gate/i, "twin"],
  [/executive towers/i, "cluster"], [/sobha|creek rise|oceana|peninsula|skyrise|hartland/i, "oval"],
  [/paramount|lake shore|mercer|one central/i, "fins"], [/marina gate/i, "crown"],
  [/bloom|belgravia|binghatti gems|safi|azizi|collective|golf suites|park heights|city walk|saadiyat|shoreline|golf promenade/i, "slab"],
];
export function towerStyle(name: string, seed: number): TowerStyle {
  for (const [re, st] of STYLE_BY_NAME) if (re.test(name)) return st;
  const all: TowerStyle[] = ["crown", "spire", "oval", "fins", "slab", "twist"];
  return all[seed % all.length];
}
const GLASS = ["#93acab", "#7f9db2", "#8eaa9c", "#a6977f", "#9aa9b0", "#5d7181"];
const FRAME = ["#e9e5dc", "#d8c9a6", "#c7b894", "#3b3f42", "#f3f1ec"];

function roundedShape(w: number, d: number, rad: number) {
  const s = new THREE.Shape(); const x = -w / 2, y = -d / 2; rad = Math.min(rad, w / 2 - 0.01, d / 2 - 0.01);
  s.moveTo(x + rad, y); s.lineTo(x + w - rad, y); s.absarc(x + w - rad, y + rad, rad, -Math.PI / 2, 0, false); s.lineTo(x + w, y + d - rad); s.absarc(x + w - rad, y + d - rad, rad, 0, Math.PI / 2, false); s.lineTo(x + rad, y + d); s.absarc(x + rad, y + d - rad, rad, Math.PI / 2, Math.PI, false); s.lineTo(x, y + rad); s.absarc(x + rad, y + rad, rad, Math.PI, Math.PI * 1.5, false);
  return s;
}
function ovalShape(w: number, d: number) { const s = new THREE.Shape(); s.absellipse(0, 0, w / 2, d / 2, 0, Math.PI * 2, false, 0); return s; }
function extrude(s: THREE.Shape, h: number, seg = 10) { const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg }); g.rotateX(-Math.PI / 2); return g; }

/** A residential tower in one of eight forms, with a podium, lobby and pool deck. The listing's floor glows gold so it
    can be found from the street. Facades carry lit windows that show at night. */
export function makeTower(opts: { seed: number; floor: number; width: number; depth: number; unitWidth: number; unitX: number; name?: string }): Tower {
  const r = rng(opts.seed);
  const style = towerStyle(opts.name ?? "", opts.seed);
  const tall = style === "spire" || style === "twist" || style === "fins" ? 1.5 : style === "slab" ? 0.55 : 1;
  const floors = Math.max(opts.floor + 4 + Math.floor(r() * (style === "slab" ? 5 : 18 * tall)), style === "slab" ? 10 : 24);
  let W = opts.width, D = opts.depth;
  if (style === "twin") W = opts.width * 0.9;
  const podium = style === "slab" ? 1 : 4;
  const height = floors * STOREY;
  const root = new THREE.Group(); root.name = "tower";
  const facade = new THREE.Group(); root.add(facade);
  const tint = GLASS[Math.floor(r() * GLASS.length)], frameC = FRAME[Math.floor(r() * FRAME.length)];
  const lit = facadeTextures(opts.seed + 5, false).night;
  lit.repeat.set(2, Math.max(1, floors / 32));
  const glass = new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0.55, roughness: 0.06, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new THREE.Color("#ffffff"), emissiveMap: lit, emissiveIntensity: 0 });
  const slabMat = new THREE.MeshStandardMaterial({ color: frameC, roughness: 0.55, metalness: frameC === "#3b3f42" ? 0.4 : 0.05 });
  const finMat = new THREE.MeshStandardMaterial({ color: "#c7b894", metalness: 0.6, roughness: 0.35 });
  const stone = new THREE.MeshStandardMaterial({ color: "#d9cfbd", roughness: 0.8 });
  const gold = new THREE.MeshStandardMaterial({ color: "#dfc42b", emissive: new THREE.Color("#dfc42b"), emissiveIntensity: 0.6, metalness: 0.8, roughness: 0.3 });
  const m4 = new THREE.Matrix4();
  const P = podium * STOREY;
  // Podium with a glass lobby and a pool deck.
  const pod = new THREE.Mesh(extrude(roundedShape(W + 18, D + 16, 6), P), stone); pod.castShadow = pod.receiveShadow = true; root.add(pod);
  const lobby = new THREE.Mesh(extrude(roundedShape(W + 18.4, D + 16.4, 6), STOREY * 1.2), glass); root.add(lobby);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.55, 6), new THREE.MeshStandardMaterial({ color: "#59c0d0", roughness: 0.05, metalness: 0.1 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(W * 0.12, P + 0.05, -D / 2 - 5); root.add(pool);
  /** A stack of floor slabs following a plan, as one instanced draw. */
  const slabs = (shape: THREE.Shape, from: number, to: number, x = 0, z = 0, rot?: (f: number) => number) => {
    const g = extrude(shape, 0.32);
    const n = Math.max(1, to - from);
    const im = new THREE.InstancedMesh(g, slabMat, n);
    for (let f = from; f < to; f++) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot ? rot(f) : 0); m4.compose(new THREE.Vector3(x, f * STOREY, z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(f - from, m4); }
    im.castShadow = true; facade.add(im); return im;
  };
  const body = (shape: THREE.Shape, from: number, to: number, x = 0, z = 0) => {
    const b = new THREE.Mesh(extrude(shape, (to - from) * STOREY), glass); b.position.set(x, from * STOREY, z); b.castShadow = true; facade.add(b); return b;
  };
  // The home's floor: a gold band round the building, and a glowing pane where the unit sits on the front.
  let unitCx = opts.unitX + opts.unitWidth / 2 - W / 2, frontZ = -D / 2;
  const unitY = opts.floor * STOREY;
  const bandAt = (shape: THREE.Shape, x = 0, z = 0, rotY = 0) => { const b = new THREE.Mesh(extrude(shape, 0.12), gold); b.position.set(x, unitY + 0.05, z); b.rotation.y = rotY; root.add(b); };

  if (style === "crown") {
    const sh = roundedShape(W, D, 5);
    body(sh, podium, floors); slabs(roundedShape(W + 0.5, D + 0.5, 5.2), podium, floors);
    const fin = new THREE.BoxGeometry(0.22, height - P, 0.7); const nf = Math.floor(W / 2.4);
    const fins = new THREE.InstancedMesh(fin, finMat, nf * 2);
    for (let i = 0; i < nf; i++) for (const sd of [-1, 1]) { m4.makeTranslation(-W / 2 + 3 + i * ((W - 6) / (nf - 1)), P + (height - P) / 2, sd * (D / 2 + 0.2)); fins.setMatrixAt(i * 2 + (sd > 0 ? 1 : 0), m4); }
    facade.add(fins);
    const crown = new THREE.Mesh(extrude(roundedShape(W * 0.72, D * 0.6, 4), STOREY * 3), finMat); crown.position.y = height; root.add(crown);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.min(W, D) * 0.32, 0.35, 8, 48), gold); ring.rotation.x = Math.PI / 2; ring.position.y = height + STOREY * 3 + 0.4; root.add(ring);
    bandAt(roundedShape(W + 0.7, D + 0.7, 5.3));
  } else if (style === "twist") {
    // Every floor turns a little, 90 degrees over the height, as Cayan Tower does.
    const sh = roundedShape(W * 0.9, W * 0.9, 4); D = W * 0.9; frontZ = -D / 2;
    const turn = (f: number) => ((f - podium) / (floors - podium)) * (Math.PI / 2);
    const plate = extrude(sh, STOREY - 0.3);
    const glassF = new THREE.InstancedMesh(plate, glass, floors - podium);
    for (let f = podium; f < floors; f++) { m4.compose(new THREE.Vector3(0, f * STOREY + 0.3, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn(f)), new THREE.Vector3(1, 1, 1)); glassF.setMatrixAt(f - podium, m4); }
    glassF.castShadow = true; facade.add(glassF);
    slabs(roundedShape(W * 0.9 + 1.2, W * 0.9 + 1.2, 4.4), podium, floors, 0, 0, turn);
    bandAt(roundedShape(W * 0.9 + 1.4, W * 0.9 + 1.4, 4.5), 0, 0, turn(opts.floor));
    const cap = new THREE.Mesh(extrude(roundedShape(W * 0.9, W * 0.9, 4), 2), slabMat); cap.position.y = height; cap.rotation.y = turn(floors); root.add(cap);
  } else if (style === "spire") {
    // Three tiers stepping in, then a spire, as Princess Tower and the Downtown towers do.
    const t1 = Math.round(floors * 0.62), t2 = Math.round(floors * 0.86);
    body(roundedShape(W, D, 3), podium, t1); slabs(roundedShape(W + 0.5, D + 0.5, 3.2), podium, t1);
    body(roundedShape(W * 0.78, D * 0.8, 3), t1, t2); slabs(roundedShape(W * 0.78 + 0.5, D * 0.8 + 0.5, 3.2), t1, t2);
    body(roundedShape(W * 0.5, D * 0.55, 3), t2, floors);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 2.2, height * 0.22, 10), new THREE.MeshStandardMaterial({ color: "#cfd6d8", metalness: 0.85, roughness: 0.2 })); spire.position.y = height + height * 0.11; root.add(spire);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), gold); beacon.position.y = height + height * 0.22; root.add(beacon);
    bandAt(roundedShape(W + 0.7, D + 0.7, 3.3));
  } else if (style === "twin") {
    // Two towers on one podium, joined by a sky bridge; the home is in the left tower.
    const w = W * 0.42, gap = W - 2 * w, other = Math.round(floors * (0.82 + r() * 0.12));
    const lx = -(gap / 2 + w / 2), rx = gap / 2 + w / 2;
    body(roundedShape(w, D, 4), podium, floors, lx); slabs(roundedShape(w + 0.5, D + 0.5, 4.2), podium, floors, lx);
    body(roundedShape(w, D, 4), podium, other, rx); slabs(roundedShape(w + 0.5, D + 0.5, 4.2), podium, other, rx);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(gap + 2, STOREY * 2.2, D * 0.5), glass); bridge.position.set(0, Math.min(floors, other) * STOREY - STOREY * 4, 0); facade.add(bridge);
    for (const [x, f] of [[lx, floors], [rx, other]] as const) { const c = new THREE.Mesh(extrude(roundedShape(w * 0.8, D * 0.7, 3), STOREY * 2), slabMat); c.position.set(x, f * STOREY, 0); root.add(c); }
    unitCx = lx; bandAt(roundedShape(w + 0.7, D + 0.7, 4.3), lx);
  } else if (style === "slab") {
    // A mid-rise block with deep balconies and a white frame, as in Jumeirah Village Circle and Dubai Hills.
    body(roundedShape(W, D, 0.6), podium, floors);
    const bal = new THREE.BoxGeometry(W + 0.2, 0.28, 2.2);
    const bals = new THREE.InstancedMesh(bal, slabMat, (floors - podium) * 2);
    const rail = new THREE.BoxGeometry(W + 0.2, 1.05, 0.06);
    const rails = new THREE.InstancedMesh(rail, new THREE.MeshPhysicalMaterial({ color: "#cfe3e6", transparent: true, opacity: 0.35, roughness: 0.05 }), (floors - podium) * 2);
    let k = 0;
    for (let f = podium; f < floors; f++) for (const sd of [-1, 1]) { m4.makeTranslation(0, f * STOREY, sd * (D / 2 + 1.1)); bals.setMatrixAt(k, m4); m4.makeTranslation(0, f * STOREY + 0.65, sd * (D / 2 + 2.15)); rails.setMatrixAt(k++, m4); }
    facade.add(bals, rails);
    const cols = new THREE.BoxGeometry(0.5, height - P, 2.4); const nc = Math.max(3, Math.round(W / 6.5));
    const cs = new THREE.InstancedMesh(cols, slabMat, nc * 2);
    for (let i = 0; i < nc; i++) for (const sd of [-1, 1]) { m4.makeTranslation(-W / 2 + (i * W) / (nc - 1), P + (height - P) / 2, sd * (D / 2 + 1.1)); cs.setMatrixAt(i * 2 + (sd > 0 ? 1 : 0), m4); }
    facade.add(cs);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 1.2, D + 4.6), slabMat); roof.position.y = height + 0.6; root.add(roof);
    const plant = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, 2.4, D * 0.4), stone); plant.position.set(W * 0.2, height + 2.2, 0); root.add(plant);
    frontZ = -D / 2 - 2.2;
    bandAt(roundedShape(W + 0.8, D + 4.6, 0.6));
  } else if (style === "oval") {
    // An oval tower wrapped in white balcony bands, as Sobha and Creek Harbour towers are.
    const sh = ovalShape(W, D);
    body(ovalShape(W - 2, D - 2), podium, floors);
    const g = extrude(ovalShape(W + 1.6, D + 1.6), 0.36, 32);
    const im = new THREE.InstancedMesh(g, slabMat, floors - podium);
    for (let f = podium; f < floors; f++) { m4.makeTranslation(0, f * STOREY, 0); im.setMatrixAt(f - podium, m4); }
    im.castShadow = true; facade.add(im);
    const crown = new THREE.Mesh(extrude(ovalShape(W * 0.6, D * 0.6), STOREY * 2.5, 32), glass); crown.position.y = height; root.add(crown);
    frontZ = -D / 2 - 0.8; void sh;
    bandAt(ovalShape(W + 2, D + 2));
  } else if (style === "fins") {
    // A square tower in stone and glass with tight vertical fins and a lit crown, as in Business Bay and JLT.
    body(roundedShape(W, D, 1), podium, floors);
    const fin = new THREE.BoxGeometry(0.35, height - P, 1.1);
    const per = Math.floor(W / 1.6), perD = Math.floor(D / 1.6);
    const fins = new THREE.InstancedMesh(fin, slabMat, (per + perD) * 2);
    let k = 0;
    for (let i = 0; i <= per - 1; i++) for (const sd of [-1, 1]) { m4.makeTranslation(-W / 2 + 0.5 + i * ((W - 1) / (per - 1)), P + (height - P) / 2, sd * (D / 2 + 0.4)); fins.setMatrixAt(k++, m4); }
    for (let i = 0; i <= perD - 1; i++) for (const sd of [-1, 1]) { m4.compose(new THREE.Vector3(sd * (W / 2 + 0.4), P + (height - P) / 2, -D / 2 + 0.5 + i * ((D - 1) / (perD - 1))), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), new THREE.Vector3(1, 1, 1)); fins.setMatrixAt(k++, m4); }
    fins.count = k; facade.add(fins);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(W + 1, STOREY * 3, D + 1), new THREE.MeshStandardMaterial({ color: "#f3e9c6", emissive: new THREE.Color("#ffd98a"), emissiveIntensity: 0.25, transparent: true, opacity: 0.9 }));
    crown.position.y = height + STOREY * 1.5; root.add(crown);
    frontZ = -D / 2 - 0.9;
    bandAt(roundedShape(W + 1.2, D + 1.2, 1));
  } else {
    // Several towers of different heights on one podium; the home is in the front one.
    const w = W * 0.5, d = D * 0.62;
    const spots: [number, number, number][] = [[-W * 0.22, -D * 0.2, floors], [W * 0.3, D * 0.18, Math.round(floors * 1.25)], [-W * 0.3, D * 0.45, Math.round(floors * 0.8)]];
    spots.forEach(([x, z, f], i) => { body(roundedShape(w, d, 2), podium, f, x, z); slabs(roundedShape(w + 0.5, d + 0.5, 2.2), podium, f, x, z); if (i === 1) { const c = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, STOREY * 2, d * 0.7), slabMat); c.position.set(x, f * STOREY + STOREY, z); root.add(c); } });
    unitCx = spots[0][0]; frontZ = spots[0][1] - d / 2;
    bandAt(roundedShape(w + 0.7, d + 0.7, 2.3), spots[0][0], spots[0][1]);
  }
  const highlight = new THREE.Mesh(new THREE.BoxGeometry(Math.min(opts.unitWidth, W * 0.9), STOREY - 0.4, 0.3), new THREE.MeshStandardMaterial({ color: "#f2e188", emissive: new THREE.Color("#dfc42b"), emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }));
  highlight.position.set(style === "twin" || style === "cluster" ? unitCx : Math.max(-W / 2 + opts.unitWidth / 2, Math.min(W / 2 - opts.unitWidth / 2, unitCx)), unitY + STOREY / 2, frontZ - 0.25);
  if (style === "twist") { const a = ((opts.floor - podium) / (floors - podium)) * (Math.PI / 2); highlight.position.set(Math.sin(a) * -D / 2, unitY + STOREY / 2, -Math.cos(a) * D / 2 - 0.25); highlight.rotation.y = a; }
  root.add(highlight);
  const tops = height + (style === "spire" ? height * 0.22 : STOREY * 3);
  return { root, height: tops, floors, unitY, front: frontZ, size: [W, D], highlight, unitAnchor: new THREE.Vector3(highlight.position.x, unitY + STOREY, highlight.position.z), facade, glass, style };
}

/** A two-storey modern villa with a pool and garden, for villas and townhouses. */
export function makeVilla(seed: number, townhouse = false): Tower {
  if (townhouse) return makeTownhouses(seed);
  const r = rng(seed);
  const root = new THREE.Group(); root.name = "villa";
  const facade = new THREE.Group(); root.add(facade);
  const white = new THREE.MeshStandardMaterial({ color: "#f2efe8", roughness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#8fa7a6", metalness: 0.4, roughness: 0.05, envMapIntensity: 1.5 });
  const timber = new THREE.MeshStandardMaterial({ color: "#9b6b43", roughness: 0.6 });
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; facade.add(b); return b; };
  const W = 22 + r() * 6, D = 14;
  box(W, 3.6, D, glass, 0, 1.8, 0);
  box(W + 0.6, 0.4, D + 0.6, white, 0, 3.8, 0);
  box(W * 0.7, 3.4, D * 0.85, white, W * 0.12, 5.7, 0.6);
  box(W * 0.7 + 0.8, 0.4, D * 0.85 + 2.4, white, W * 0.12, 7.6, -0.4);
  for (let i = 0; i < 14; i++) box(0.12, 3.2, 0.12, timber, W * 0.12 - W * 0.33 + i * (W * 0.66 / 13), 5.6, -D * 0.425 + 0.55);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.6, 5), new THREE.MeshStandardMaterial({ color: "#4fb8cb", roughness: 0.04, metalness: 0.1 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.06, -D / 2 - 6); root.add(pool);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(W + 10, 14), new THREE.MeshStandardMaterial({ color: "#e4d8c1", roughness: 0.9 }));
  deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0.04, -D / 2 - 6); deck.receiveShadow = true; root.add(deck);
  root.add(palms(seed, -D / 2 - 14, 6, W + 10));
  const highlight = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial());
  return { root, height: 8, floors: 2, unitY: 0, front: -D / 2, size: [W, D], highlight, unitAnchor: new THREE.Vector3(0, 8.5, -D / 2), facade };
}

/** A row of three townhouses with roof terraces; the middle one is the home and carries a gold outline. */
function makeTownhouses(seed: number): Tower {
  const r = rng(seed);
  const root = new THREE.Group(); root.name = "townhouses";
  const facade = new THREE.Group(); root.add(facade);
  const render = new THREE.MeshStandardMaterial({ color: ["#efe7da", "#e8ddcb", "#f2efe8"][Math.floor(r() * 3)], roughness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#8fa7a6", metalness: 0.4, roughness: 0.05, envMapIntensity: 1.5 });
  const timber = new THREE.MeshStandardMaterial({ color: "#a2744b", roughness: 0.6 });
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; facade.add(b); return b; };
  const U = 8.5, D = 13;
  for (let i = -1; i <= 1; i++) {
    const x = i * (U + 0.3);
    box(U, 3.4, D, render, x, 1.7, 0);
    box(U * 0.86, 2.6, 0.08, glass, x, 1.6, -D / 2 - 0.02);
    box(U, 3.2, D * 0.78, render, x, 5.0, D * 0.11);
    box(U * 0.7, 2.2, 0.08, glass, x, 5.0, -D / 2 + D * 0.22 - 0.02);
    box(U + 0.2, 0.3, D + 0.4, render, x, 3.5, 0);
    for (let k = 0; k < 7; k++) box(0.1, 2.6, 0.1, timber, x - U * 0.42 + k * (U * 0.84 / 6), 5.0, -D / 2 + D * 0.22 - 0.25);
  }
  const garden = new THREE.Mesh(new THREE.PlaneGeometry(3 * U + 12, 12), new THREE.MeshStandardMaterial({ color: "#7d9a5c", roughness: 1 }));
  garden.rotation.x = -Math.PI / 2; garden.position.set(0, 0.03, -D / 2 - 6); garden.receiveShadow = true; root.add(garden);
  root.add(palms(seed, -D / 2 - 11, 5, 3 * U));
  const outline = new THREE.Mesh(new THREE.BoxGeometry(U + 0.4, 6.9, D + 0.4), new THREE.MeshStandardMaterial({ color: "#dfc42b", emissive: new THREE.Color("#dfc42b"), emissiveIntensity: 0.5, wireframe: true }));
  outline.position.set(0, 3.45, 0); root.add(outline);
  const highlight = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial());
  return { root, height: 7, floors: 2, unitY: 0, front: -D / 2, size: [3 * U, D], highlight, unitAnchor: new THREE.Vector3(0, 7.4, -D / 2), facade, style: "townhouse" };
}

