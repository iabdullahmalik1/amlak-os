import * as THREE from "three";

/* The three WebGL scenes of the public site. Each owns its renderer, draws only while on screen, and stops
   cleanly. Shapes for the particle field are sampled from text and silhouettes drawn on a 2D canvas, so they
   follow the brand type and need no model files. */

type Scene = { setProgress: (p: number) => void; dispose: () => void };

function sample(draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, n: number, w = 900, h = 420): Float32Array {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  draw(ctx, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 128) pts.push(x, y);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = (Math.floor(Math.random() * (pts.length / 2))) * 2;
    out[i * 3] = (pts[k] - w / 2) / (w / 2) * 3.2 + (Math.random() - 0.5) * 0.012;
    out[i * 3 + 1] = -(pts[k + 1] - h / 2) / (w / 2) * 3.2 + (Math.random() - 0.5) * 0.012;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.16;
  }
  return out;
}

function loop(el: HTMLElement, renderer: THREE.WebGLRenderer, tick: (t: number) => void) {
  let raf = 0, on = false;
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) frame(); }, { rootMargin: "100px" });
  const frame = () => { if (!on) { raf = 0; return; } tick(performance.now() / 1000); raf = requestAnimationFrame(frame); };
  io.observe(el);
  const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); onResize?.(r.width, r.height); });
  let onResize: ((w: number, h: number) => void) | undefined;
  ro.observe(el);
  return { stop: () => { io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); }, resize: (f: (w: number, h: number) => void) => { onResize = f; } };
}

function makeRenderer(canvas: HTMLCanvasElement) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  return r;
}

/* ------------------------------------------------------------------------------------------------------------ */
/** Particles that hold the Amlak name, scatter where the pointer passes, and re-form as a skyline on scroll. */
export function particleScene(canvas: HTMLCanvasElement, host: HTMLElement): Scene {
  const N = matchMedia("(max-width: 700px)").matches ? 16000 : 38000;
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 7.2;
  const a = sample((c, w, h) => { c.font = `700 ${h * 0.56}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Amlak", w / 2, h * 0.52); }, N);
  const b = sample((c, w, h) => {
    const towers = [[0.1, 0.42, 0.05], [0.17, 0.6, 0.045], [0.23, 0.5, 0.05], [0.31, 0.72, 0.04], [0.38, 0.55, 0.05], [0.46, 0.95, 0.03], [0.52, 0.62, 0.05], [0.6, 0.78, 0.045], [0.67, 0.5, 0.05], [0.74, 0.66, 0.04], [0.82, 0.45, 0.05], [0.89, 0.58, 0.045]];
    towers.forEach(([x, ht, tw]) => { const top = h * (1 - ht * 0.92); c.fillRect(w * (x - tw / 2), top, w * tw, h - top); c.beginPath(); c.moveTo(w * (x - tw / 2), top); c.lineTo(w * x, top - h * 0.07); c.lineTo(w * (x + tw / 2), top); c.fill(); });
    c.fillRect(0, h * 0.96, w, h * 0.04);
  }, N);
  const s = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const r = 3 + Math.random() * 4, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1); s[i * 3] = r * Math.sin(p) * Math.cos(t); s[i * 3 + 1] = r * Math.sin(p) * Math.sin(t) * 0.6; s[i * 3 + 2] = r * Math.cos(p) - 2; }
  const rnd = new Float32Array(N);
  for (let i = 0; i < N; i++) rnd[i] = Math.random();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  g.setAttribute("aB", new THREE.BufferAttribute(b, 3));
  g.setAttribute("aS", new THREE.BufferAttribute(s, 3));
  g.setAttribute("aR", new THREE.BufferAttribute(rnd, 1));
  const uni = { uT: { value: 0 }, uP: { value: 0 }, uMouse: { value: new THREE.Vector3(99, 99, 0) }, uPx: { value: renderer.getPixelRatio() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aB; attribute vec3 aS; attribute float aR;
      uniform float uT; uniform float uP; uniform vec3 uMouse; uniform float uPx;
      varying float vR; varying float vHot;
      void main() {
        // 0 to 0.45: the name holds, then breaks apart; 0.45 to 1: it settles into a skyline.
        float burst = smoothstep(0.12, 0.45, uP) * (1.0 - smoothstep(0.45, 0.85, uP));
        float toB = smoothstep(0.45, 0.9, uP);
        vec3 p = mix(position, aB, toB);
        p = mix(p, aS, burst * 0.85);
        p += vec3(sin(uT * 0.7 + aR * 40.0), cos(uT * 0.6 + aR * 30.0), sin(uT * 0.5 + aR * 20.0)) * (0.015 + burst * 0.25);
        vec3 d = p - uMouse; float dist = length(d.xy);
        float push = smoothstep(0.9, 0.0, dist);
        p += normalize(d + vec3(0.0001)) * push * (0.9 + aR * 1.6);
        p.z += push * (aR - 0.5) * 2.0;
        vHot = push; vR = aR;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.6 + aR * 1.8 + push * 2.0) * uPx * (6.5 / -mv.z);
      }`,
    fragmentShader: `
      varying float vR; varying float vHot;
      void main() {
        vec2 c = gl_PointCoord - 0.5; float d = length(c);
        if (d > 0.5) discard;
        vec3 green = vec3(0.12, 0.64, 0.39); vec3 gold = vec3(0.87, 0.77, 0.17); vec3 white = vec3(0.92, 0.98, 0.95);
        vec3 col = mix(mix(green, white, step(0.82, vR)), gold, step(0.93, vR));
        col = mix(col, gold, vHot);
        gl_FragColor = vec4(col, (1.0 - d * 2.0) * (0.75 + vHot * 0.25));
      }`,
  });
  scene.add(new THREE.Points(g, mat));
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  let target = new THREE.Vector3(99, 99, 0);
  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) target = hit.clone();
  };
  const leave = () => { target = new THREE.Vector3(99, 99, 0); };
  host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave);
  let progress = 0;
  const L = loop(host, renderer, (t) => {
    uni.uT.value = t;
    uni.uP.value += (progress - uni.uP.value) * 0.08;
    uni.uMouse.value.lerp(target, 0.18);
    scene.rotation.y = Math.sin(t * 0.15) * 0.08 + (uni.uP.value - 0.5) * 0.3;
    renderer.render(scene, camera);
  });
  L.resize((w, h) => { camera.aspect = w / h; camera.position.z = w < 700 ? 11 : 7.2; camera.updateProjectionMatrix(); });
  return { setProgress: (p) => { progress = p; }, dispose: () => { L.stop(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave); g.dispose(); mat.dispose(); renderer.dispose(); } };
}

/* ------------------------------------------------------------------------------------------------------------ */
/** A tunnel of property photographs. Scroll flies through it; speed stretches it toward warp. */
export function tunnelScene(canvas: HTMLCanvasElement, host: HTMLElement, images: string[]): Scene {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x020d0a, 6, 34);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 80);
  const loader = new THREE.TextureLoader();
  const tex = images.map((src) => { const t = loader.load(src); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const group = new THREE.Group();
  const RINGS = 16, PER = 7, R = 3.4, GAP = 2.6;
  const planes: THREE.Mesh[] = [];
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < PER; j++) {
      const a = (j / PER) * Math.PI * 2 + i * 0.45;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshBasicMaterial({ map: tex[(i * PER + j) % tex.length], side: THREE.DoubleSide, transparent: true }));
      m.position.set(Math.cos(a) * R, Math.sin(a) * R, -i * GAP);
      m.lookAt(0, 0, -i * GAP);
      planes.push(m);
      group.add(m);
    }
  }
  scene.add(group);
  // Streaks that appear with speed.
  const SN = 600, sp = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 4.5; sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = Math.sin(a) * r; sp[i * 3 + 2] = -Math.random() * RINGS * GAP; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const sm = new THREE.PointsMaterial({ color: 0xdfc42b, size: 0.035, transparent: true, opacity: 0 });
  scene.add(new THREE.Points(sg, sm));
  let progress = 0, cur = 0, vel = 0;
  const L = loop(host, renderer, (t) => {
    const next = cur + (progress - cur) * 0.08;
    vel = vel * 0.85 + Math.abs(next - cur) * 60;
    cur = next;
    camera.position.z = 4 - cur * (RINGS - 3) * GAP;
    camera.fov = 62 + Math.min(vel, 1.4) * 28;
    camera.rotation.z = t * 0.05 + cur * 2;
    camera.updateProjectionMatrix();
    group.scale.z = 1 + Math.min(vel, 1.4) * 1.4;
    sm.opacity = Math.min(0.9, vel * 1.2);
    planes.forEach((p, k) => { (p.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp(1 - Math.abs(p.position.z * group.scale.z - camera.position.z + 8) / 26, 0.15, 1); void k; });
    renderer.render(scene, camera);
  });
  L.resize((w, h) => { camera.aspect = w / h; camera.updateProjectionMatrix(); });
  return { setProgress: (p) => { progress = p; }, dispose: () => { L.stop(); tex.forEach((x) => x.dispose()); planes.forEach((p) => { p.geometry.dispose(); (p.material as THREE.Material).dispose(); }); sg.dispose(); sm.dispose(); renderer.dispose(); } };
}

/* ------------------------------------------------------------------------------------------------------------ */
/** Brand objects that cluster at the centre and scatter when the pointer passes or a click lands. */
export function momentumScene(canvas: HTMLCanvasElement, host: HTMLElement): Scene {
  const renderer = makeRenderer(canvas);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.z = 16;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0c653a, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfc42b, 1.6); rim.position.set(-6, -3, -4); scene.add(rim);
  const mats = [
    new THREE.MeshStandardMaterial({ color: 0x0c653a, roughness: 0.32, metalness: 0.15 }),
    new THREE.MeshStandardMaterial({ color: 0xdfc42b, roughness: 0.28, metalness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0xf2f5f3, roughness: 0.4, metalness: 0.05 }),
    new THREE.MeshStandardMaterial({ color: 0x0a1f19, roughness: 0.5, metalness: 0.2 }),
  ];
  // A plus made of two rounded bars, a coin, an arch and a sphere: the shapes of the Amlak mark and money.
  const plus = (() => { const g1 = new THREE.CapsuleGeometry(0.28, 1.1, 6, 12); const g2 = g1.clone(); g2.rotateZ(Math.PI / 2); const g3 = g1.clone(); g3.rotateX(Math.PI / 2); return [g1, g2, g3]; })();
  const coin = new THREE.CylinderGeometry(0.62, 0.62, 0.2, 40);
  const arch = new THREE.TorusGeometry(0.55, 0.2, 16, 40, Math.PI);
  const ball = new THREE.SphereGeometry(0.55, 32, 24);
  type Body = { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; r: number };
  const bodies: Body[] = [];
  const COUNT = matchMedia("(max-width: 700px)").matches ? 18 : 30;
  for (let i = 0; i < COUNT; i++) {
    const m = mats[i % mats.length];
    let o: THREE.Object3D;
    const k = i % 4;
    if (k === 0) { o = new THREE.Group(); plus.forEach((g) => o.add(new THREE.Mesh(g, m))); }
    else if (k === 1) o = new THREE.Mesh(coin, mats[1]);
    else if (k === 2) o = new THREE.Mesh(arch, m);
    else o = new THREE.Mesh(ball, m);
    o.position.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3);
    o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    scene.add(o);
    bodies.push({ o, v: new THREE.Vector3(), w: new THREE.Vector3((Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.02, 0), r: 0.82 });
  }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  const mouse = new THREE.Vector3(99, 99, 0), last = new THREE.Vector3(99, 99, 0);
  const toWorld = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
  };
  const move = (e: PointerEvent) => { const p = toWorld(e); if (p) mouse.copy(p); };
  const leave = () => mouse.set(99, 99, 0);
  const click = (e: PointerEvent) => {
    const p = toWorld(e); if (!p) return;
    bodies.forEach((b) => { const d = b.o.position.clone().sub(p); const len = Math.max(d.length(), 0.4); b.v.add(d.normalize().multiplyScalar(2.6 / len)); b.w.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.3)); });
  };
  host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave); host.addEventListener("pointerdown", click);
  const L = loop(host, renderer, () => {
    const mv = mouse.clone().sub(last); last.copy(mouse);
    for (const b of bodies) {
      b.v.add(b.o.position.clone().multiplyScalar(-0.0032)); // pull to the centre
      const d = b.o.position.clone().sub(mouse); const dist = d.length();
      if (dist < 1.9) { b.v.add(d.normalize().multiplyScalar((1.9 - dist) * 0.09)); b.v.add(mv.clone().multiplyScalar(0.18)); b.w.add(new THREE.Vector3(mv.y, -mv.x, 0).multiplyScalar(0.04)); }
    }
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const A = bodies[i], B = bodies[j];
      const d = A.o.position.clone().sub(B.o.position); const dist = d.length(), min = A.r + B.r;
      if (dist < min && dist > 0.0001) { const n = d.multiplyScalar(1 / dist), push = (min - dist) * 0.5; A.o.position.addScaledVector(n, push); B.o.position.addScaledVector(n, -push); const rel = A.v.clone().sub(B.v).dot(n); if (rel < 0) { A.v.addScaledVector(n, -rel * 0.8); B.v.addScaledVector(n, rel * 0.8); } }
    }
    for (const b of bodies) {
      b.v.multiplyScalar(0.94); b.v.z *= 0.9; b.o.position.add(b.v); b.o.position.z *= 0.96;
      b.w.multiplyScalar(0.985); b.o.rotation.x += b.w.x + 0.002; b.o.rotation.y += b.w.y + 0.003; b.o.rotation.z += b.w.z;
    }
    renderer.render(scene, camera);
  });
  L.resize((w, h) => { camera.aspect = w / h; camera.position.z = w < 700 ? 24 : 16; camera.updateProjectionMatrix(); });
  return { setProgress: () => undefined, dispose: () => { L.stop(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave); host.removeEventListener("pointerdown", click); renderer.dispose(); } };
}
