// "Le Cap en relief": a porcelain architect's maquette of Kélibia's corner of the Cap Bon on a gold plinth —
// the fort on its hill, the port, the beaches running north, Kerkouane, the town. Stylised, not to scale.
// Drag to turn it; the list (or a click on a gold marker) flies the camera to a place.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/RoomEnvironment.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SIZE = 12;

// stylised coastline: land west of coastX(z), the fort promontory juts east
const coastX = (z) => 2.3 + 0.35 * Math.sin(z * 0.7 + 1) + 1.15 * Math.exp(-((z - 3.0) ** 2) / 0.8);
function height(x, z) {
  const d = coastX(z) - x;
  if (d < 0) return -0.35 + Math.max(-0.4, d * 0.4);
  const n = 0.5 * (Math.sin(x * 1.3 + z * 0.7) + Math.sin(x * 0.6 - z * 1.1)) * 0.5;
  const fortHill = 0.95 * Math.exp(-(((x - 2.85) ** 2) + ((z - 3.05) ** 2)) / 0.45);
  const inland = 0.75 * clamp((-x - 1.5) / 3.5, 0, 1) * (0.65 + 0.35 * Math.sin(z * 0.9));
  return 0.04 + Math.min(d, 1.2) * 0.1 + 0.16 * n * Math.min(d, 1) + fortHill + inland;
}

const PLACES = {
  fort: { pos: [2.85, 0, 3.05], dist: 5.2, yaw: 0.6, title: "Le fort de Kélibia", sub: "Sur son promontoire, il veille sur le port et la ville." },
  port: { pos: [3.35, 0, 2.05], dist: 5.4, yaw: 0.9, title: "Le port", sub: "Le port de pêche, au pied du fort." },
  mansoura: { pos: [2.2, 0, -1.4], dist: 6.2, yaw: 1.1, title: "Les plages", sub: "Le sable clair file vers le nord, jusqu’à Kerkouane." },
  kerkouane: { pos: [1.55, 0, -4.35], dist: 5.6, yaw: 0.35, title: "Kerkouane", sub: "Appartement de 106 m² à 100 m de la plage — à vendre." },
  centre: { pos: [0.3, 0, 1.55], dist: 5.8, yaw: -0.3, title: "Kélibia centre", sub: "Villa 226 m² avec piscine — et l’agence, rue de l’Environnement." },
};

export function mount(el, { reduced = false } = {}) {
  const small = window.innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x09073a, 30, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);

  scene.add(new THREE.HemisphereLight(0xc9c8f5, 0x1a1650, 0.55));
  const sun = new THREE.DirectionalLight(0xffe9c4, 1.9);
  sun.position.set(6, 9, 4);
  sun.castShadow = !small;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const model = new THREE.Group();
  scene.add(model);

  // ---------- terrain ----------
  const segs = small ? 90 : 140;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const porcelain = new THREE.Color(0xd9d4c6), sand = new THREE.Color(0xd9b04f), stone = new THREE.Color(0xb3afcc);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const h = height(x, z);
    p.setY(i, h);
    const d = coastX(z) - x;
    c.copy(porcelain).lerp(stone, clamp(h / 1.1, 0, 1) * 0.6);
    if (h < 0.4) c.lerp(sand, clamp((0.5 - Math.abs(d - 0.12)) / 0.35, 0, 1) * clamp((0.4 - h) / 0.15, 0, 1));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 });
  // gold contour lines every 10 cm of relief, like an engraved architect's model
  landMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvH = position.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <dithering_fragment>",
      "#include <dithering_fragment>\nfloat kk = vH / 0.1; float ll = abs(fract(kk - 0.5) - 0.5) / max(fwidth(kk), 1e-4); float line = 1.0 - min(ll, 1.0);\nif (vH > 0.08) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.85, 0.6, 0.05), line * 0.6);");
  };
  const land = new THREE.Mesh(geo, landMat);
  land.receiveShadow = true;
  land.castShadow = !small;
  model.add(land);

  // sea: dark glossy navy, gently breathing
  const seaGeo = new THREE.PlaneGeometry(SIZE, SIZE, 40, 40);
  seaGeo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshPhysicalMaterial({ color: 0x0e0b5c, roughness: 0.3, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.22, transparent: true, opacity: 0.95 }));
  sea.position.y = 0.005;
  sea.receiveShadow = true;
  model.add(sea);
  const seaBase = seaGeo.attributes.position.array.slice();

  // gold plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(SIZE + 0.3, 0.9, SIZE + 0.3), new THREE.MeshStandardMaterial({ color: 0xebad0e, metalness: 0.9, roughness: 0.3 }));
  plinth.position.y = -0.82;
  model.add(plinth);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(SIZE + 0.02, 0.5, SIZE + 0.02), new THREE.MeshStandardMaterial({ color: 0x07053a, roughness: 0.6 }));
  inner.position.y = -0.36;
  model.add(inner);

  const white = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.55, envMapIntensity: 0.6 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebad0e, metalness: 0.75, roughness: 0.25, emissive: 0x5a3c00, envMapIntensity: 1.3 });
  const addBox = (w, h, d, x, z, mat = white, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, (y ?? height(x, z)) + h / 2, z);
    m.castShadow = !small; m.receiveShadow = true;
    model.add(m);
    return m;
  };

  // ---------- fort: walls + four corner towers ----------
  const [fx, , fz] = PLACES.fort.pos;
  const fy = height(fx, fz) - 0.02;
  const fs = 0.62;
  [[0, -fs / 2, fs, 0.06], [0, fs / 2, fs, 0.06], [-fs / 2, 0, 0.06, fs], [fs / 2, 0, 0.06, fs]].forEach(([dx, dz, w, d]) => addBox(w, 0.16, d, fx + dx, fz + dz, white, fy));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => addBox(0.13, 0.24, 0.13, fx + (sx * fs) / 2, fz + (sz * fs) / 2, white, fy));
  addBox(0.18, 0.2, 0.18, fx + 0.06, fz - 0.05, white, fy);

  // ---------- port: two breakwaters and a few boats ----------
  addBox(0.08, 0.1, 1.0, 3.95, 1.9, white, -0.02);
  addBox(0.8, 0.1, 0.08, 3.5, 1.4, white, -0.02);
  for (let i = 0; i < 6; i++) addBox(0.12, 0.05, 0.05, 3.15 + (i % 3) * 0.22, 1.75 + Math.floor(i / 3) * 0.3, goldMat, 0);

  // ---------- town + Kerkouane village (instanced houses) ----------
  const houseGeo = new THREE.BoxGeometry(1, 1, 1);
  const H = small ? 150 : 240;
  const houses = new THREE.InstancedMesh(houseGeo, white, H);
  houses.castShadow = !small; houses.receiveShadow = true;
  const o = new THREE.Object3D();
  const lit = [];
  let n = 0, guard = 0;
  const clusters = [[0.4, 1.5, 1.25, 0.78], [1.25, -3.85, 0.55, 0.14], [0.9, 2.6, 0.6, 0.08]];
  while (n < H && guard++ < 6000) {
    const r = Math.random();
    const [cx, cz, rad] = r < clusters[0][3] ? clusters[0] : r < clusters[0][3] + clusters[1][3] ? clusters[1] : clusters[2];
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * rad;
    const x = cx + Math.cos(a) * d * 1.2, z = cz + Math.sin(a) * d;
    if (coastX(z) - x < 0.3) continue;
    const s = 0.08 + Math.random() * 0.08, h = s * (0.8 + Math.random() * 0.9);
    o.position.set(x, height(x, z) + h / 2, z);
    o.scale.set(s, h, s * (0.8 + Math.random() * 0.5));
    o.rotation.y = Math.round(Math.random()) * 0.15;
    o.updateMatrix();
    houses.setMatrixAt(n++, o.matrix);
    if (Math.random() < 0.22) lit.push(x, height(x, z) + h + 0.02, z);
  }
  houses.count = n;
  model.add(houses);
  // Kerkouane: the Punic town's grid of low walls
  for (let i = 0; i < 5; i++) addBox(0.9, 0.05, 0.03, 1.75, -4.95 + i * 0.17, white);
  for (let i = 0; i < 6; i++) addBox(0.03, 0.05, 0.7, 1.35 + i * 0.16, -4.6, white);
  // lit windows over the roofs
  const litGeo = new THREE.BufferGeometry();
  litGeo.setAttribute("position", new THREE.Float32BufferAttribute(lit, 3));
  const lights = new THREE.Points(litGeo, new THREE.PointsMaterial({ color: 0xffbf3a, size: 0.06, transparent: true, opacity: 0.9, depthWrite: false }));
  model.add(lights);

  // ---------- gold markers (logo window on a stem) ----------
  const markers = {};
  const markerGeo = new THREE.BoxGeometry(0.26, 0.26, 0.06);
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 6);
  ["kerkouane", "centre", "fort", "port", "mansoura"].forEach((k) => {
    const pl = PLACES[k];
    const [x, , z] = pl.pos;
    const base = Math.max(0.02, height(x, z));
    const listing = k === "kerkouane" || k === "centre";
    const g = new THREE.Group();
    g.position.set(x, base, z);
    const stemH = listing ? 1.05 : 0.65;
    const stem = new THREE.Mesh(stemGeo, goldMat);
    stem.scale.y = stemH;
    stem.position.y = stemH / 2;
    const head = new THREE.Mesh(markerGeo, listing ? goldMat : white);
    head.position.y = stemH + 0.12;
    if (!listing) head.scale.setScalar(0.7);
    g.add(stem, head);
    g.userData = { key: k, head };
    model.add(g);
    markers[k] = g;
    pl.y = base + stemH * 0.5;
  });

  // ---------- camera rig ----------
  const rig = { yaw: -0.55, pitch: 0.8, dist: 26, tx: 0.2, ty: -0.4, tz: 0 };
  const goal = { ...rig };
  const DEFAULT = { ...rig };
  let focused = null, dragging = false, lx = 0, ly = 0, moved = 0;
  const labelEl = el.querySelector("[data-cap-label]");
  const buttons = [...document.querySelectorAll("[data-place]")];

  function focus(key) {
    focused = focused === key ? null : key;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.place === focused)));
    if (!focused) {
      Object.assign(goal, DEFAULT, { yaw: rig.yaw });
      labelEl.innerHTML = "";
      return;
    }
    const pl = PLACES[focused];
    Object.assign(goal, { tx: pl.pos[0], ty: pl.y, tz: pl.pos[2], dist: pl.dist * (camera.aspect < 1 ? 1.5 : 1.15), pitch: 0.62, yaw: pl.yaw });
    labelEl.innerHTML = `${pl.title}<small>${pl.sub}</small>`;
  }
  buttons.forEach((b) => b.addEventListener("click", () => focus(b.dataset.place)));

  el.style.cursor = "grab";
  el.addEventListener("pointerdown", (e) => { dragging = true; lx = e.clientX; ly = e.clientY; moved = 0; el.style.cursor = "grabbing"; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    moved += Math.abs(dx) + Math.abs(dy);
    goal.yaw -= dx * 0.006;
    if (e.pointerType === "mouse") goal.pitch = clamp(goal.pitch + dy * 0.004, 0.32, 1.25);
    lx = e.clientX; ly = e.clientY;
  }, { passive: true });
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  window.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    el.style.cursor = "grab";
    if (moved > 6) return;
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const heads = Object.values(markers).map((m) => m.userData.head);
    const hit = ray.intersectObjects(heads)[0];
    if (hit) focus(Object.values(markers).find((m) => m.userData.head === hit.object).userData.key);
  });

  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    DEFAULT.dist = w / h < 1 ? 34 : 25;
    if (!focused) goal.dist = DEFAULT.dist;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(el);
  resize();
  rig.dist = goal.dist = DEFAULT.dist;

  // ---------- loop ----------
  let raf = 0, last = performance.now(), time = 0, active = true;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    time += dt;
    if (!dragging && !focused && !reduced) goal.yaw += dt * 0.06;
    for (const k of ["yaw", "pitch", "dist", "tx", "ty", "tz"]) rig[k] += (goal[k] - rig[k]) * (reduced ? 1 : 0.06);
    const cp = Math.cos(rig.pitch);
    camera.position.set(rig.tx + Math.sin(rig.yaw) * cp * rig.dist, rig.ty + Math.sin(rig.pitch) * rig.dist, rig.tz + Math.cos(rig.yaw) * cp * rig.dist);
    camera.lookAt(rig.tx, rig.ty, rig.tz);

    // sea breathes
    if (!reduced) {
      const a = seaGeo.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
        a.setY(i, Math.sin(x * 1.4 + time * 0.9) * 0.012 + Math.cos(z * 1.1 + time * 0.7) * 0.012);
      }
      a.needsUpdate = true;
    }
    // markers face the camera; the focused one breathes
    for (const k in markers) {
      const m = markers[k];
      m.userData.head.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
      const s = k === focused ? 1.25 + Math.sin(time * 4) * 0.08 : 1;
      m.scale.setScalar(m.scale.x + (s - m.scale.x) * 0.15);
    }
    renderer.render(scene, camera);
  };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : active && start()));
  start();
  el.querySelector(".cap__fallback")?.remove();

  return { setActive: (v) => { active = v; v ? start() : stop(); } };
}
