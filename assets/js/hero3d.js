// Hero: the logo as a 3D sculpture — gold bracket, porcelain frame, a lit four-pane window — in gold dust.
// Pointer tilts it, drag turns it, the window answers hover and click (the town lights up around it).
// setProgress(p) drives the first-scroll set-piece: the camera pushes into the window.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const seg = (t, a, b) => clamp((t - a) / (b - a));

// logo pixels (1000 px artwork) → scene units, centred on the mark
const U = (px, py) => [(px - 496.5) / 100, -(py - 409) / 100];
const rect = (x0, y0, x1, y1) => {
  const [cx, cy] = U((x0 + x1) / 2, (y0 + y1) / 2);
  return { w: (x1 - x0) / 100, h: (y1 - y0) / 100, x: cx, y: cy };
};

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,214,120,1)");
  r.addColorStop(0.25, "rgba(255,180,40,.55)");
  r.addColorStop(1, "rgba(255,160,20,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,.5)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function mount(el, { reduced = false, intro = false } = {}) {
  const small = window.innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  const BASE = new THREE.Vector3(0, 0, 17.5);
  camera.position.copy(BASE);

  scene.add(new THREE.AmbientLight(0x6b68c8, 0.35));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
  key.position.set(-5, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6f7bff, 1.4);
  rim.position.set(6, -2, -6);
  scene.add(rim);

  // ---------- the mark ----------
  const root = new THREE.Group(); // pointer + drag rotation
  const mark = new THREE.Group(); // composition offset
  root.add(mark);
  scene.add(root);

  const gold = new THREE.MeshPhysicalMaterial({ color: 0xebad0e, metalness: 1, roughness: 0.26, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 1.25 });
  const porcelain = new THREE.MeshPhysicalMaterial({ color: 0xf6f3ec, metalness: 0, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 0.9 });
  const night = new THREE.MeshPhysicalMaterial({ color: 0x0a083c, metalness: 0.3, roughness: 0.18, clearcoat: 1, envMapIntensity: 0.6 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xebad0e, emissive: 0xff9a0a, emissiveIntensity: 0, roughness: 0.35, metalness: 0.2 });

  const box = (r, d, mat, z) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(r.w, r.h, d, 3, Math.min(0.045, r.w / 4, r.h / 4)), mat);
    m.position.set(r.x, r.y, z);
    m.userData.base = { x: r.x, y: r.y, z, w: r.w, h: r.h };
    mark.add(m);
    return m;
  };
  // gold bracket (behind)
  const gTop = box(rect(265, 178, 728, 218), 0.42, gold, -0.3);
  const gDrop = box(rect(686, 218, 728, 275), 0.42, gold, -0.3);
  const gLeft = box(rect(265, 218, 307, 640), 0.42, gold, -0.3);
  const gFoot = box(rect(307, 600, 365, 640), 0.42, gold, -0.3);
  // porcelain frame (front)
  const frame = new THREE.Group();
  mark.add(frame);
  [rect(380, 295, 728, 327), rect(380, 608, 728, 640), rect(380, 327, 412, 608), rect(696, 327, 728, 608)].forEach((r) => {
    const m = box(r, 0.62, porcelain, 0.12);
    frame.add(m);
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2.84, 2.81), night);
  const bc = rect(412, 327, 696, 608);
  back.position.set(bc.x, bc.y, -0.12);
  frame.add(back);
  // window: four lit panes
  const win = new THREE.Group();
  const WC = U(603, 425);
  win.position.set(WC[0], WC[1], 0.02);
  const paneGeo = new RoundedBoxGeometry(0.34, 0.34, 0.1, 2, 0.02);
  [[-0.23, 0.23], [0.23, 0.23], [-0.23, -0.23], [0.23, -0.23]].forEach(([x, y]) => {
    const p = new THREE.Mesh(paneGeo, lamp);
    p.position.set(x, y, 0);
    win.add(p);
  });
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.z = 0.1;
  win.add(hit);
  frame.add(win);
  const glowMat = new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  const glow = new THREE.Sprite(glowMat);
  glow.scale.set(4.2, 4.2, 1);
  glow.position.set(0, 0, 0.12);
  win.add(glow);
  const winLight = new THREE.PointLight(0xffb02e, 0, 6, 1.6);
  winLight.position.set(0, 0, 0.9);
  win.add(winLight);

  // ---------- gold dust ----------
  const N = small ? 380 : 820;
  const pos = new Float32Array(N * 3);
  const vel = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 22;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 13;
    pos[i * 3 + 2] = -7 + Math.random() * 10;
    vel[i] = 0.08 + Math.random() * 0.22;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.07, map: dotTexture(), color: 0xf2bf45, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // ---------- the town that lights up (click the window) ----------
  const TOWN = small ? 90 : 160;
  const townGeo = new THREE.PlaneGeometry(0.28, 0.28);
  const townMat = new THREE.MeshBasicMaterial({ color: 0xffc14a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  const town = new THREE.InstancedMesh(townGeo, townMat, TOWN);
  const townData = [];
  const tmp = new THREE.Object3D();
  for (let i = 0; i < TOWN; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 6 + Math.random() * 9;
    const d = { x: Math.cos(a) * r * 1.4, y: (Math.random() - 0.62) * 9, z: -6 - Math.random() * 14, s: 0.5 + Math.random() * 1.1, delay: Math.random() * 1.4, k: 0 };
    townData.push(d);
    tmp.position.set(d.x, d.y, d.z);
    tmp.scale.setScalar(0.0001);
    tmp.updateMatrix();
    town.setMatrixAt(i, tmp.matrix);
  }
  scene.add(town);
  let townOn = false;
  let townT = 0;

  // ---------- interaction ----------
  const pointer = { x: 0, y: 0, nx: 0, ny: 0, moved: false };
  let spin = 0, spinV = 0, dragging = false, downX = 0, downY = 0, lastX = 0;
  let hover = false;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const onMove = (e) => {
    pointer.nx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ny = (e.clientY / window.innerHeight) * 2 - 1;
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    pointer.moved = true;
    if (dragging) {
      spinV = (e.clientX - lastX) * 0.006;
      spin += spinV;
      lastX = e.clientX;
    }
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  el.addEventListener("pointerdown", (e) => {
    dragging = true; downX = lastX = e.clientX; downY = e.clientY;
    onMove(e);
  });
  window.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) < 8) {
      onMove(e);
      ray.setFromCamera(ndc, camera);
      if (ray.intersectObject(hit).length) toggleTown();
    }
  });
  function toggleTown() {
    townOn = !townOn;
    townT = 0;
    el.dispatchEvent(new CustomEvent("lc:town", { detail: townOn, bubbles: true }));
  }

  // ---------- intro ----------
  const INTRO = reduced ? 0 : intro ? 2.6 : 0.9;
  let t = reduced ? 99 : 0;
  const golds = [
    { m: gTop, a: 0.0, b: 0.75, axis: "x", from: -1 },
    { m: gLeft, a: 0.25, b: 1.0, axis: "y", from: 1 },
    { m: gDrop, a: 0.7, b: 0.98, axis: "y", from: 1 },
    { m: gFoot, a: 0.85, b: 1.1, axis: "x", from: -1 },
  ];
  function applyIntro(time) {
    const T = intro ? time : time * 3; // quick build when the intro was already seen
    golds.forEach(({ m, a, b, axis, from }) => {
      const k = outExpo(seg(T, a, b));
      const B = m.userData.base;
      if (axis === "x") { m.scale.x = Math.max(k, 0.001); m.position.x = B.x + from * (B.w / 2) * (1 - k); }
      else { m.scale.y = Math.max(k, 0.001); m.position.y = B.y + from * (B.h / 2) * (1 - k); }
    });
    const f = outExpo(seg(T, 0.9, 1.8));
    frame.position.set(0, -0.8 * (1 - f), -2.5 * (1 - f));
    frame.scale.setScalar(0.86 + 0.14 * f);
    frame.visible = f > 0.001;
    // window flickers on
    const w = seg(T, 1.6, 2.4);
    const flick = w <= 0 ? 0 : w >= 1 ? 1 : [0.6, 0, 0.9, 0.2, 1][Math.min(4, Math.floor(w * 5))] * w;
    lamp.emissiveIntensity = 1.15 * flick;
    glowMat.opacity = 0.55 * flick;
    winLight.intensity = 6 * flick;
    mark.rotation.y = -0.55 * (1 - outExpo(seg(T, 0, 2.2)));
  }
  if (reduced) applyIntro(99);

  // ---------- scroll set-piece ----------
  let progress = 0;
  const camTarget = new THREE.Vector3();
  const winWorld = new THREE.Vector3();

  // ---------- layout ----------
  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the mark the same visual size on portrait screens, and leave room for the type
    const portrait = w / h < 0.9;
    camera.fov = portrait ? 46 : 32;
    BASE.set(0, 0, portrait ? 15 : 17.5);
    const wide = w / h > 1.25;
    mark.position.set(portrait ? 0 : wide ? -3.1 : -1.6, portrait ? 2.3 : 1.25, 0);
    mark.scale.setScalar(portrait ? 0.7 : wide ? 0.9 : 0.78);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();

  // ---------- loop ----------
  let active = true, raf = 0, last = performance.now();
  const clock = { elapsed: 0 };
  const rotY = { v: 0 }, rotX = { v: 0 };
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    clock.elapsed += dt;
    if (!reduced && t < 3.2) { t += dt; applyIntro(t); }

    // rotation: pointer tilt + drag spin, flattened as the camera pushes in
    const damp = 1 - ease(clamp(progress / 0.7));
    if (!dragging) { spin += spinV; spinV *= 0.93; spin *= 0.985; }
    const idle = reduced ? 0 : Math.sin(clock.elapsed * 0.35) * 0.06;
    rotY.v += ((pointer.nx * 0.32 + spin + idle) * damp - rotY.v) * 0.06;
    rotX.v += ((pointer.ny * 0.16) * damp - rotX.v) * 0.06;
    root.rotation.set(rotX.v, rotY.v, 0);

    // hover on the window
    if (pointer.moved && progress < 0.05) {
      pointer.moved = false;
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObject(hit).length > 0;
      if (h !== hover) { hover = h; el.style.cursor = h ? "pointer" : "grab"; }
    }
    if (t >= 2.4 || reduced) {
      const target = hover ? 1.8 : 1.15;
      lamp.emissiveIntensity += (target - lamp.emissiveIntensity) * 0.1;
      glowMat.opacity += ((hover ? 0.8 : 0.55) + (townOn ? 0.15 : 0) - glowMat.opacity) * 0.1;
      winLight.intensity = 6 + (hover ? 3 : 0);
    }

    // dust drifts upward and parts around the pointer
    const pw = pointer.nx * 9, ph = -pointer.ny * 5;
    for (let i = 0; i < N; i++) {
      const ix = i * 3;
      pos[ix + 1] += vel[i] * dt * (reduced ? 0 : 1);
      pos[ix] += Math.sin(clock.elapsed * 0.4 + i) * 0.002;
      if (pos[ix + 1] > 6.5) { pos[ix + 1] = -6.5; pos[ix] = (Math.random() - 0.5) * 22; }
      const dx = pos[ix] - pw, dy = pos[ix + 1] - ph, d2 = dx * dx + dy * dy;
      if (d2 < 3 && !reduced) { const f = (3 - d2) * 0.012; pos[ix] += dx * f; pos[ix + 1] += dy * f; }
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.75 * (1 - clamp(progress * 1.6));

    // the town
    townT += dt;
    for (let i = 0; i < TOWN; i++) {
      const d = townData[i];
      const goal = townOn ? 1 : 0;
      const ready = townOn ? townT > d.delay : true;
      if (ready) d.k += (goal - d.k) * 0.08;
      tmp.position.set(d.x, d.y, d.z);
      tmp.scale.setScalar(Math.max(0.0001, d.k * d.s * (0.85 + 0.15 * Math.sin(clock.elapsed * 2 + i))));
      tmp.updateMatrix();
      town.setMatrixAt(i, tmp.matrix);
    }
    town.instanceMatrix.needsUpdate = true;

    // camera push into the window
    const k = ease(clamp(progress / 0.86));
    win.getWorldPosition(winWorld);
    camTarget.set(0, 0, 0).lerp(winWorld, k);
    const fill = (0.46 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * (camera.aspect < 1 ? 1 / camera.aspect : 1) * 1.02 * mark.scale.x;
    camera.position.set(
      THREE.MathUtils.lerp(BASE.x, winWorld.x, k),
      THREE.MathUtils.lerp(BASE.y, winWorld.y, k),
      THREE.MathUtils.lerp(BASE.z, winWorld.z + fill, k)
    );
    camera.lookAt(camTarget);
    renderer.render(scene, camera);
  };

  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : active && start()));
  el.style.cursor = "grab";
  start();

  return {
    introDuration: INTRO,
    setActive(v) { active = v; v ? start() : stop(); },
    setProgress(p) { progress = p; },
    toggleTown,
  };
}
