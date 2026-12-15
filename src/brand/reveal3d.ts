/* The 3D opening of the brand reveal, rendered in real time with three.js.
   A studio scene on near-black green: a wireframe globe and a perspective floor, dust in the light, a seed of light that
   opens into a chrome ring, then the Amlak app icon arriving as a solid object (a polished chrome body with the full
   tile on its glass face) turning into place while two chrome rings orbit it and a light sweeps across the face.
   The last frame puts the face square to the camera at exactly the size and place of the icon in the page, so the page
   can take over without a jump. The tile is drawn whole on the face; the metal is the body behind it. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AMLAK_PATHS } from "./brand";

const ease = {
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  expo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  back: (t: number) => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
const seg = (u: number, a: number, b: number) => Math.min(1, Math.max(0, (u - a) / (b - a)));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The tile as an SVG string, the same art as AmlakTile (keyline included). */
function tileSvg() {
  const P = AMLAK_PATHS;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 65 68" width="650" height="680"><defs><clipPath id="c"><rect x="1.4" y="1.5" width="62.3" height="64.7"/></clipPath></defs><rect x="0.8" y="0.9" fill="#FFFFFF" width="63.6" height="65.9" rx="3"/><rect x="1.4" y="1.5" fill="#DFC42B" width="62.3" height="64.7" rx="2.6"/><g clip-path="url(#c)"><path fill="#005A50" d="${P.band}"/><path fill="#001E20" d="${P.shadow}"/><path fill="#005A50" d="${P.archShade}"/><path fill="#FFFFFF" d="${P.arch}"/><path fill="#FFFFFF" d="${P.wordmark}"/></g></svg>`;
}

/** The icon face: deep green with a soft top light and the tile centred at 70%, as AppIcon draws it. */
async function faceTexture(): Promise<THREE.CanvasTexture> {
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d")!;
  const r = N * 0.2237;
  g.beginPath(); g.roundRect(0, 0, N, N, r); g.clip();
  const bg = g.createRadialGradient(N * 0.3, 0, 0, N * 0.3, 0, N * 1.25);
  bg.addColorStop(0, "#1d8a53"); bg.addColorStop(0.42, "#0c653a"); bg.addColorStop(1, "#063d24");
  g.fillStyle = bg; g.fillRect(0, 0, N, N);
  const sheen = g.createLinearGradient(0, 0, N * 0.6, N);
  sheen.addColorStop(0, "rgba(255,255,255,0.18)"); sheen.addColorStop(0.38, "rgba(255,255,255,0)");
  g.fillStyle = sheen; g.fillRect(0, 0, N, N);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(tileSvg())}`;
  await img.decode().catch(() => undefined);
  const w = N * 0.7, h = w * (68 / 65);
  g.shadowColor = "rgba(0,0,0,0.35)"; g.shadowBlur = 18; g.shadowOffsetY = 6;
  g.drawImage(img, (N - w) / 2, (N - h) / 2, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function glowTexture(inner: string, outer: string) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, inner); r.addColorStop(0.35, outer); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A rounded square, centred, with UVs across its bounds. */
function faceGeometry(size: number, radius: number) {
  const s = size / 2, r = radius;
  const sh = new THREE.Shape();
  sh.moveTo(-s + r, -s); sh.lineTo(s - r, -s); sh.quadraticCurveTo(s, -s, s, -s + r); sh.lineTo(s, s - r); sh.quadraticCurveTo(s, s, s - r, s);
  sh.lineTo(-s + r, s); sh.quadraticCurveTo(-s, s, -s, s - r); sh.lineTo(-s, -s + r); sh.quadraticCurveTo(-s, -s, -s + r, -s);
  const geo = new THREE.ShapeGeometry(sh, 24);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / size + 0.5, pos.getY(i) / size + 0.5);
  return geo;
}

export type Reveal3D = { start: () => Promise<void>; dispose: () => void };

/**
 * @param canvas    full-screen canvas
 * @param seconds   length of the 3D part
 * @param targetPx  the icon's size in CSS pixels in the page when the 3D part ends
 * @param offsetPx  the icon's centre offset from the viewport centre, in CSS pixels
 */
export async function createReveal3D(canvas: HTMLCanvasElement, seconds: number, targetPx: number, offsetPx: { x: number; y: number }): Promise<Reveal3D> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const W = () => canvas.clientWidth || innerWidth, H = () => canvas.clientHeight || innerHeight;
  renderer.setSize(W(), H(), false);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x010806, 0.045);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 1.1;

  const FOV = 32;
  const camera = new THREE.PerspectiveCamera(FOV, W() / H(), 0.1, 200);
  const S = 2; // the icon's side in world units
  // Distance at which the icon's face is targetPx tall on screen.
  const dEnd = (S * H()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * targetPx);
  const unit = targetPx / S; // CSS px per world unit at dEnd
  const endX = offsetPx.x / unit, endY = -offsetPx.y / unit;

  // Lights: key, rim and a sweep that crosses the face.
  scene.add(new THREE.HemisphereLight(0xdff5e8, 0x05140d, 0.35));
  const key = new THREE.DirectionalLight(0xfff4dc, 2.2); key.position.set(-3, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9ff0c4, 1.6); rim.position.set(4, 1, -5); scene.add(rim);
  const sweep = new THREE.SpotLight(0xffffff, 0, 30, 0.35, 0.6, 1.2); sweep.position.set(-8, 3, 6); scene.add(sweep); scene.add(sweep.target);

  // Wireframe globe and floor grid.
  const globe = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(7, 36, 18)), new THREE.LineBasicMaterial({ color: 0x5fd39a, transparent: true, opacity: 0.09, depthWrite: false }));
  globe.position.set(0, 0, -4); scene.add(globe);
  const grid = new THREE.GridHelper(80, 80, 0x2f8f63, 0x1c5a3f);
  (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material & { opacity: number }).opacity = 0.18; (grid.material as THREE.Material).depthWrite = false;
  grid.position.y = -3.2; scene.add(grid);

  // Dust in the light.
  const N = 420, pts = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 3 + Math.random() * 10, a = Math.random() * Math.PI * 2, b = (Math.random() - 0.5) * 1.6;
    pts.set([Math.cos(a) * r, Math.sin(b) * r * 0.6, Math.sin(a) * r - 4], i * 3);
    const gold = Math.random() < 0.3; col.set(gold ? [0.95, 0.82, 0.3] : [0.45, 0.95, 0.7], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(pts, 3)); dustGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.035, vertexColors: true, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(dust);

  // Seed of light and its ring.
  const glowGold = glowTexture("rgba(255,240,180,1)", "rgba(223,196,43,0.35)");
  const glowGreen = glowTexture("rgba(160,255,205,0.9)", "rgba(31,164,99,0.25)");
  const seed = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowGold, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  seed.scale.setScalar(0.5); scene.add(seed);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowGreen, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(7); halo.position.z = -0.6; scene.add(halo);
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe9ebe6, metalness: 1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, fog: false });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.03, 24, 220), chrome);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.018, 16, 220), new THREE.MeshPhysicalMaterial({ color: 0xf2e7b8, metalness: 1, roughness: 0.2, clearcoat: 1 }));
  const rings = new THREE.Group(); rings.add(ring1, ring2); scene.add(rings);

  // The icon: chrome body and glass face.
  const icon = new THREE.Group();
  const depth = 0.34;
  const body = new THREE.Mesh(new RoundedBoxGeometry(S, S, depth, 8, 0.44), new THREE.MeshPhysicalMaterial({ color: 0xd9dcd6, metalness: 1, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, fog: false }));
  icon.add(body);
  const tex = await faceTexture();
  const face = new THREE.Mesh(faceGeometry(S * 0.985, S * 0.2237), new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, roughness: 0.55, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.1, envMapIntensity: 0.12, fog: false }));
  (face.material as THREE.Material).toneMapped = false;
  face.position.z = depth / 2 + 0.002; icon.add(face);
  const back = new THREE.Mesh(faceGeometry(S * 0.985, S * 0.2237), new THREE.MeshPhysicalMaterial({ color: 0xc9a92a, metalness: 1, roughness: 0.34, fog: false }));
  back.position.z = -depth / 2 - 0.002; back.rotation.y = Math.PI; icon.add(back);
  scene.add(icon);

  let raf = 0, t0 = 0, done: () => void = () => undefined;
  const resize = () => { renderer.setSize(W(), H(), false); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
  addEventListener("resize", resize);

  const frame = (now: number) => {
    if (!t0) t0 = now;
    const t = (now - t0) / 1000, u = Math.min(1, t / seconds);
    // seed opens into the ring
    const a = seg(u, 0, 0.24);
    seed.scale.setScalar(mix(0.15, 1.4, ease.out(a)));
    (seed.material as THREE.SpriteMaterial).opacity = 1 - seg(u, 0.18, 0.36);
    rings.scale.setScalar(mix(0.04, 1, ease.expo(seg(u, 0.04, 0.34))));
    ring1.rotation.set(1.15 + Math.sin(t * 0.7) * 0.08, t * 0.9, 0);
    ring2.rotation.set(-1.05, -t * 0.6, 0.3);
    const ringFade = 1 - seg(u, 0.78, 0.97);
    ring1.visible = ring2.visible = ringFade > 0.01;
    (ring1.material as THREE.MeshPhysicalMaterial).opacity = ringFade; (ring1.material as THREE.Material).transparent = true;
    (ring2.material as THREE.MeshPhysicalMaterial).opacity = ringFade; (ring2.material as THREE.Material).transparent = true;
    rings.position.set(mix(0, endX, ease.inOut(seg(u, 0.8, 1))), mix(0, endY, ease.inOut(seg(u, 0.8, 1))), 0);
    (halo.material as THREE.SpriteMaterial).opacity = 0.55 * seg(u, 0.1, 0.4) * (1 - 0.6 * seg(u, 0.85, 1));
    (dust.material as THREE.PointsMaterial).opacity = 0.75 * seg(u, 0.05, 0.3);
    dust.rotation.y = t * 0.03;
    globe.rotation.y = t * 0.08; globe.rotation.x = 0.25;
    (globe.material as THREE.LineBasicMaterial).opacity = 0.09 * (1 - 0.5 * seg(u, 0.8, 1));
    // the icon arrives and turns into place
    const e = seg(u, 0.14, 0.86);
    icon.position.set(mix(0, endX, ease.inOut(seg(u, 0.8, 1))), mix(0, endY, ease.inOut(seg(u, 0.8, 1))), mix(-14, 0, ease.out(e)));
    const turn = ease.back(e);
    icon.rotation.y = mix(-2.6, 0, turn) + Math.sin(e * Math.PI) * 0.12;
    icon.rotation.x = mix(0.55, 0, ease.out(e));
    icon.rotation.z = mix(-0.25, 0, ease.out(e));
    icon.scale.setScalar(mix(0.55, 1, ease.out(e)));
    // a light crosses the face as it settles
    const sw = seg(u, 0.52, 0.86);
    sweep.intensity = 70 * Math.sin(sw * Math.PI);
    sweep.position.set(mix(-7, 7, sw), 2.5, 5); sweep.target.position.copy(icon.position);
    // camera: from close to the seed, back out, then square to the icon at the page's size
    const c1 = ease.out(seg(u, 0, 0.3)), c2 = ease.inOut(seg(u, 0.3, 1));
    const dist = u < 0.3 ? mix(dEnd * 0.32, dEnd * 1.7, c1) : mix(dEnd * 1.7, dEnd, c2);
    const orbit = Math.sin(seg(u, 0.25, 1) * Math.PI) * 0.35;
    camera.position.set(Math.sin(orbit) * dist + endX * c2, 0.35 * (1 - c2) + endY * c2, Math.cos(orbit) * dist);
    camera.lookAt(endX * c2, endY * c2, 0);
    renderer.render(scene, camera);
    if (u < 1) raf = requestAnimationFrame(frame);
    else done();
  };

  return {
    start: () => new Promise<void>((res) => { done = res; raf = requestAnimationFrame(frame); }),
    dispose: () => {
      cancelAnimationFrame(raf); removeEventListener("resize", resize);
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose()); });
      tex.dispose(); glowGold.dispose(); glowGreen.dispose(); env.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
