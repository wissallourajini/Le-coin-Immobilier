// "Les 60 marches": the agency's 5-year payment facility as a spiral staircase — one step per month,
// twelve per turn, one turn per year — rising from the down-payment podium to the house (the logo) at the top.
// Driven by the simulator (lc:sim events). Drag to turn it.
import * as THREE from "three";

const MAX = 60, PER_TURN = 12, RISE = 0.13;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function mount(el, { reduced = false } = {}) {
  const small = window.innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6a10, 1.3));
  const sun = new THREE.DirectionalLight(0xfff6e0, 2.2);
  sun.position.set(5, 12, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 40 });
  sun.shadow.bias = -0.001;
  scene.add(sun);

  const world = new THREE.Group();
  scene.add(world);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const ink = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.05 });
  const white = new THREE.MeshStandardMaterial({ color: 0xfbf9f3, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xebad0e, metalness: 0.35, roughness: 0.35, emissive: 0x5a3a00 });

  // podium = the down payment
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 1, 64), white);
  podium.castShadow = podium.receiveShadow = true;
  world.add(podium);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.035, 8, 96), gold);
  rim.rotation.x = Math.PI / 2;
  world.add(rim);

  // column
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 32), white);
  column.castShadow = true;
  world.add(column);

  // steps (instanced): ink, one turn in two a lighter indigo so the years read
  const stepGeo = new THREE.BoxGeometry(1.2, 0.12, 0.74);
  stepGeo.translate(0.9, 0, 0);
  const steps = new THREE.InstancedMesh(stepGeo, ink, MAX);
  steps.castShadow = steps.receiveShadow = true;
  const yearA = new THREE.Color(0x0b0850), yearB = new THREE.Color(0x3f3bb0);
  const state = Array.from({ length: MAX }, () => ({ k: 0 }));
  for (let i = 0; i < MAX; i++) steps.setColorAt(i, Math.floor(i / PER_TURN) % 2 ? yearB : yearA);
  world.add(steps);

  // the house at the top: the logo in miniature
  const house = new THREE.Group();
  const add = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; house.add(b); return b; };
  add(0.92, 0.1, 0.1, 0, 0.46, -0.05, gold); add(0.1, 0.92, 0.1, -0.46, 0, -0.05, gold); add(0.1, 0.18, 0.1, 0.41, 0.33, -0.05, gold);
  add(0.7, 0.07, 0.14, 0.12, 0.2, 0.04, white); add(0.7, 0.07, 0.14, 0.12, -0.46, 0.04, white);
  add(0.07, 0.7, 0.14, -0.2, -0.13, 0.04, white); add(0.07, 0.7, 0.14, 0.44, -0.13, 0.04, white);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffd36a, emissive: 0xffa514, emissiveIntensity: 0.3 });
  [[0.18, 0.02], [0.28, 0.02], [0.18, -0.08], [0.28, -0.08]].forEach(([x, y]) => add(0.08, 0.08, 0.06, x, y, 0.05, lampMat));
  const back = add(0.6, 0.6, 0.02, 0.12, -0.13, -0.02, new THREE.MeshStandardMaterial({ color: 0x040227, roughness: 0.4 }));
  back.castShadow = false;
  world.add(house);

  // climber
  const climber = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4 }));
  climber.castShadow = true;
  world.add(climber);

  // ---------- state from the simulator ----------
  let months = 60, down = 0.3;
  const cur = { base: 0.5, top: 0 };
  const stepPos = (i, base) => {
    const a = i * ((Math.PI * 2) / PER_TURN);
    return { a, y: base + (i + 1) * RISE };
  };
  const onSim = (e) => { months = e.detail.months; down = e.detail.down; };
  document.addEventListener("lc:sim", onSim);
  document.dispatchEvent(new Event("lc:marches-ready"));

  // ---------- interaction ----------
  let yaw = -0.6, goalYaw = -0.6, dragging = false, lx = 0;
  el.style.cursor = "grab";
  el.addEventListener("pointerdown", (e) => { dragging = true; lx = e.clientX; el.style.cursor = "grabbing"; });
  window.addEventListener("pointermove", (e) => { if (dragging) { goalYaw += (e.clientX - lx) * 0.008; lx = e.clientX; } }, { passive: true });
  window.addEventListener("pointerup", () => { dragging = false; el.style.cursor = "grab"; });

  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(el);
  resize();

  // ---------- loop ----------
  const m4 = new THREE.Object3D();
  let raf = 0, last = performance.now(), time = 0, climb = 0, active = true;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    time += dt;
    const lerp = reduced ? 1 : 0.08;

    // podium height follows the down payment
    const baseGoal = 0.25 + down * 1.6;
    cur.base += (baseGoal - cur.base) * lerp;
    podium.scale.y = cur.base;
    podium.position.y = cur.base / 2;
    rim.position.y = cur.base;

    // steps grow in / fold away with a stagger
    for (let i = 0; i < MAX; i++) {
      const goal = i < months ? 1 : 0;
      const s = state[i];
      const lag = goal ? i / months : (MAX - i) / MAX;
      s.k += (goal - s.k) * (reduced ? 1 : clamp(0.05 + 0.25 * (1 - lag), 0.05, 0.3));
      const { a, y } = stepPos(i, cur.base);
      m4.position.set(0, y, 0);
      m4.rotation.set(0, -a, 0);
      m4.scale.set(Math.max(0.0001, s.k), 1, Math.max(0.0001, s.k));
      m4.updateMatrix();
      steps.setMatrixAt(i, m4.matrix);
    }
    steps.instanceMatrix.needsUpdate = true;

    // column and house ride with the last step
    const topGoal = cur.base + months * RISE;
    cur.top += (topGoal - cur.top) * lerp;
    column.scale.y = cur.top + 0.35;
    column.position.y = (cur.top + 0.35) / 2;
    house.position.set(0, cur.top + 0.95, 0);
    house.rotation.y = -yaw + 0.6;

    // climber: one step at a time, a short hop each month, the window lights at the top
    if (!reduced) climb += dt * (2.6 + months / 20);
    const cycle = months + 3;
    const c = climb % cycle;
    const i = Math.min(Math.floor(c), months - 1);
    const f = c - Math.floor(c);
    if (c < months) {
      const p0 = stepPos(i, cur.base), p1 = stepPos(Math.min(i + 1, months - 1), cur.base);
      const a = p0.a + (p1.a - p0.a) * f;
      const y = p0.y + (p1.y - p0.y) * f + Math.sin(f * Math.PI) * 0.12;
      climber.position.set(Math.cos(a) * 1.0, y + 0.13, Math.sin(a) * 1.0);
      climber.visible = true;
      lampMat.emissiveIntensity += (0.3 - lampMat.emissiveIntensity) * 0.1;
    } else {
      climber.visible = false;
      lampMat.emissiveIntensity += (3 - lampMat.emissiveIntensity) * 0.15;
    }
    if (reduced) { climber.visible = false; lampMat.emissiveIntensity = 2.5; }

    // camera frames the whole staircase
    if (!dragging && !reduced) goalYaw += dt * 0.12;
    yaw += (goalYaw - yaw) * 0.08;
    world.rotation.y = yaw;
    const H = cur.top + 1.6;
    const dist = (H * 0.5 + 3) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect * 1.2) * 0.68;
    camera.position.set(dist * 0.72, H * 0.62 + dist * 0.38, dist * 0.7);
    camera.lookAt(0, H * 0.5 + 0.2, 0);
    renderer.render(scene, camera);
  };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : active && start()));
  start();
  return { setActive: (v) => { active = v; v ? start() : stop(); } };
}
