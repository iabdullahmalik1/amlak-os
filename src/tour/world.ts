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

export interface Tower { root: THREE.Group; height: number; floors: number; unitY: number; front: number; size: [number, number]; highlight: THREE.Mesh; unitAnchor: THREE.Vector3; facade: THREE.Group }

/** A residential tower with a podium, glass curtain wall, slab bands, vertical fins and a crown. The listing's floor
    glows gold so it can be found from the street. */
export function makeTower(opts: { seed: number; floor: number; width: number; depth: number; unitWidth: number; unitX: number }): Tower {
  const r = rng(opts.seed);
  const floors = Math.max(opts.floor + 6 + Math.floor(r() * 18), 22);
  const W = opts.width, D = opts.depth, podium = 4;
  const height = floors * STOREY;
  const root = new THREE.Group(); root.name = "tower";
  const facade = new THREE.Group(); root.add(facade);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#93acab", metalness: 0.55, roughness: 0.06, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.05 });
  const slabMat = new THREE.MeshStandardMaterial({ color: "#e9e5dc", roughness: 0.55 });
  const finMat = new THREE.MeshStandardMaterial({ color: "#c7b894", metalness: 0.6, roughness: 0.35 });
  const stone = new THREE.MeshStandardMaterial({ color: "#d9cfbd", roughness: 0.8 });
  // Rounded plan.
  const shape = (w: number, d: number, rad: number) => { const s = new THREE.Shape(); const x = -w / 2, y = -d / 2; s.moveTo(x + rad, y); s.lineTo(x + w - rad, y); s.absarc(x + w - rad, y + rad, rad, -Math.PI / 2, 0, false); s.lineTo(x + w, y + d - rad); s.absarc(x + w - rad, y + d - rad, rad, 0, Math.PI / 2, false); s.lineTo(x + rad, y + d); s.absarc(x + rad, y + d - rad, rad, Math.PI / 2, Math.PI, false); s.lineTo(x, y + rad); s.absarc(x + rad, y + rad, rad, Math.PI, Math.PI * 1.5, false); return s; };
  const ext = (s: THREE.Shape, h: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g; };
  // Podium with a glass lobby and a pool deck.
  const pod = new THREE.Mesh(ext(shape(W + 18, D + 16, 6), podium * STOREY), stone); pod.castShadow = pod.receiveShadow = true; root.add(pod);
  const lobby = new THREE.Mesh(ext(shape(W + 18.4, D + 16.4, 6), STOREY * 1.2), glass); root.add(lobby);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.55, 6), new THREE.MeshStandardMaterial({ color: "#59c0d0", roughness: 0.05, metalness: 0.1 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, podium * STOREY + 0.05, -D / 2 - 5); root.add(pool);
  // Tower body.
  const body = new THREE.Mesh(ext(shape(W, D, 5), height - podium * STOREY), glass);
  body.position.y = podium * STOREY; body.castShadow = true; facade.add(body);
  const slab = ext(shape(W + 0.5, D + 0.5, 5.2), 0.32);
  const slabs = new THREE.InstancedMesh(slab, slabMat, floors - podium);
  const m4 = new THREE.Matrix4();
  for (let f = podium; f < floors; f++) { m4.makeTranslation(0, f * STOREY, 0); slabs.setMatrixAt(f - podium, m4); }
  slabs.castShadow = true; facade.add(slabs);
  // Fins on the long faces.
  const fin = new THREE.BoxGeometry(0.22, height - podium * STOREY, 0.7);
  const nf = Math.floor(W / 2.4);
  const fins = new THREE.InstancedMesh(fin, finMat, nf * 2);
  for (let i = 0; i < nf; i++) for (const s of [-1, 1]) { m4.makeTranslation(-W / 2 + 3 + i * ((W - 6) / (nf - 1)), podium * STOREY + (height - podium * STOREY) / 2, s * (D / 2 + 0.2)); fins.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m4); }
  facade.add(fins);
  // Crown.
  const crown = new THREE.Mesh(ext(shape(W * 0.72, D * 0.6, 4), STOREY * 3), finMat); crown.position.y = height; root.add(crown);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.min(W, D) * 0.32, 0.35, 8, 48), new THREE.MeshStandardMaterial({ color: "#dfc42b", emissive: new THREE.Color("#dfc42b"), emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.3 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = height + STOREY * 3 + 0.4; root.add(ring);
  // The listing's home: a gold band on its floor and a glowing pane where the unit sits on the facade.
  const unitY = opts.floor * STOREY;
  const highlight = new THREE.Mesh(new THREE.BoxGeometry(opts.unitWidth, STOREY - 0.4, 0.3), new THREE.MeshStandardMaterial({ color: "#f2e188", emissive: new THREE.Color("#dfc42b"), emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }));
  highlight.position.set(opts.unitX + opts.unitWidth / 2 - W / 2 + 0, unitY + STOREY / 2, -D / 2 - 0.25);
  root.add(highlight);
  const band = new THREE.Mesh(ext(shape(W + 0.7, D + 0.7, 5.3), 0.12), new THREE.MeshStandardMaterial({ color: "#dfc42b", emissive: new THREE.Color("#dfc42b"), emissiveIntensity: 0.6 }));
  band.position.y = unitY + 0.05; root.add(band);
  return { root, height, floors, unitY, front: -D / 2, size: [W, D], highlight, unitAnchor: new THREE.Vector3(highlight.position.x, unitY + STOREY, -D / 2), facade };
}

/** A two-storey modern villa with a pool and garden, for villas and townhouses. */
export function makeVilla(seed: number): Tower {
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
