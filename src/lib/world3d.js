// Interactive 3D bedroom powered by bedroom_corner.glb.
// Free camera navigation via OrbitControls; clicking real objects in the model opens portfolio sections.
import { WORLD_THEMES } from './worldThemes.js';
import { createDisplayController } from './roomDisplays.js';

export const SPOTS = [
  {
    id: 'about',
    label: 'Workstation: about me',
    meshes: ['Monitor_1', 'Monitor_2', 'Monitor_3', 'Keyboard', 'Mouse', 'MouseMatt'],
    target: [-0.55, 0.92, -1.05],
    anchor: [-0.45, 1.18, -1.08],
    cam: [0.4, 1.48, 0.45]
  },
  {
    id: 'projects',
    label: 'Pinboard: projects',
    meshes: ['PinBoard'],
    target: [-0.62, 1.24, -1.25],
    anchor: [-0.62, 1.60, -1.18],
    cam: [-0.15, 1.45, 0.35]
  },
  {
    id: 'skills',
    label: 'Tablet: skills',
    meshes: ['Ipad', 'Stand2', 'IpadPen'],
    target: [-1.00, 0.85, -0.26],
    anchor: [-1.00, 1.04, -0.26],
    cam: [0.25, 1.38, 0.55]
  },
  {
    id: 'education',
    label: 'Poster: education',
    meshes: ['Poster_1'],
    target: [-1.25, 1.24, -0.33],
    anchor: [-1.14, 1.66, -0.33],
    cam: [0.45, 1.42, -0.05]
  },
  {
    id: 'training',
    label: 'Frame: training',
    meshes: ['Poster_2'],
    target: [0.85, 1.24, -1.25],
    anchor: [0.85, 1.66, -1.14],
    cam: [0.65, 1.42, 0.35]
  },
  {
    id: 'contact',
    label: 'Window: contact',
    meshes: ['Window', 'Divider'],
    target: [-1.32, 1.22, 0.76],
    anchor: [-1.14, 1.60, 0.76],
    cam: [0.55, 1.45, 0.95]
  },
  {
    id: 'thesis',
    label: 'TV: thesis',
    meshes: ['Tv', 'TvStand', 'Wallmount'],
    target: [0.43, 1.40, -0.80],
    anchor: [0.43, 1.74, -0.78],
    cam: [0.15, 1.52, 0.80]
  }
];

const THEME_LIGHTING = {
  dark: { bg: 0x101522, env: 0.55, amb: 0.45, hemi: 0.5, key: 1.35, lamp: 1.8, lamp2: 0.9 },
  light: { bg: 0xdce6f4, env: 0.95, amb: 0.65, hemi: 0.85, key: 1.85, lamp: 0.7, lamp2: 0.8 },
  cyberpunk: { bg: 0x0d0826, env: 0.48, amb: 0.4, hemi: 0.45, key: 1.15, lamp: 2.3, lamp2: 1.4 },
  pixel: { bg: 0x1d123b, env: 0.75, amb: 0.55, hemi: 0.7, key: 1.5, lamp: 1.3, lamp2: 1.0 },
  christmas: { bg: 0x0c2419, env: 0.65, amb: 0.5, hemi: 0.6, key: 1.45, lamp: 1.9, lamp2: 1.1 },
  halloween: { bg: 0x12091f, env: 0.5, amb: 0.42, hemi: 0.48, key: 1.2, lamp: 2.1, lamp2: 1.2 }
};

function matchSpot(name) {
  if (!name) return null;
  for (const s of SPOTS) {
    if (s.meshes.some((prefix) => name === prefix || name.startsWith(prefix + '_'))) return s.id;
  }
  return null;
}

export async function createWorld(THREE, { GLTFLoader, OrbitControls, RoomEnvironment }, canvas, { onNear, onSpot }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101522);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.08, 60);

  // Realistic PBR environment reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.55;

  /* ---------- realistic studio + interior lighting ---------- */
  const amb = new THREE.AmbientLight(0xffffff, 0.45);
  const hemi = new THREE.HemisphereLight(0xf4f7ff, 0x2a2f3d, 0.5);
  const key = new THREE.DirectionalLight(0xfff8ee, 1.35);
  key.position.set(2.8, 4.2, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.camera.left = -2.2;
  key.shadow.camera.right = 2.2;
  key.shadow.camera.top = 2.2;
  key.shadow.camera.bottom = -2.2;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;

  const lamp = new THREE.PointLight(0xffcfa0, 1.8, 4.8, 1.6);
  lamp.position.set(-0.55, 1.38, -0.82);
  const lamp2 = new THREE.PointLight(0xdbe8ff, 0.9, 5.5, 1.6);
  lamp2.position.set(0.75, 1.6, 0.45);
  scene.add(amb, hemi, key, lamp, lamp2);

  /* ---------- GLB bedroom ---------- */
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync('/models/bedroom_corner.glb');
  const room = gltf.scene;

  const interactables = [];
  room.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    // Walk up parent chain in case the node name lives on the parent group
    const spot = matchSpot(obj.name) || matchSpot(obj.parent?.name);
    if (spot) {
      obj.userData.spot = spot;
      interactables.push(obj);
    }
  });
  scene.add(room);
  const displays = createDisplayController(THREE, room);

  /* ---------- free camera navigation (OrbitControls) ---------- */
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.rotateSpeed = 0.85;
  controls.zoomSpeed = 0.9;
  controls.panSpeed = 0.65;
  controls.minDistance = 0.85;
  controls.maxDistance = 5.6;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minAzimuthAngle = -0.22;
  controls.maxAzimuthAngle = Math.PI * 0.6;
  controls.target.set(-0.22, 0.88, -0.35);
  const portraitInit = (canvas.clientWidth || window.innerWidth) < (canvas.clientHeight || window.innerHeight);
  camera.position.set(portraitInit ? 2.55 : 2.05, portraitInit ? 2.35 : 1.95, portraitInit ? 2.65 : 2.15);
  controls.update();

  let camAnim = null; // { targetTo, posTo }
  controls.addEventListener('start', () => { camAnim = null; });

  /* ---------- interactable object indicators ---------- */
  const markMat = new THREE.MeshBasicMaterial({ color: 0xc6f432, transparent: true, opacity: 0.92 });
  const doneMat = new THREE.MeshBasicMaterial({ color: 0x9aa7b8, transparent: true, opacity: 0.6 });
  const marks = SPOTS.map((s) => {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), markMat);
    gem.position.set(...s.anchor);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.008, 8, 32), markMat);
    ring.position.set(...s.anchor);
    ring.rotation.x = Math.PI / 2;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(...s.anchor);
    hit.userData.spot = s.id;
    scene.add(gem, ring, hit);
    interactables.push(hit);
    return { s, gem, ring, hit, near: 0, done: false, phase: Math.random() * 6 };
  });

  /* ---------- theme ---------- */
  let cfg = WORLD_THEMES.dark;
  let accentOverride = null;

  function applyTheme(id) {
    cfg = WORLD_THEMES[id] || WORLD_THEMES.dark;
    const mood = THEME_LIGHTING[id] || THEME_LIGHTING.dark;
    const accentCol = accentOverride ?? cfg.accent;
    scene.background.setHex(mood.bg);
    scene.environmentIntensity = mood.env;
    amb.color.set(cfg.ambient[0]);
    amb.intensity = mood.amb;
    hemi.color.set(cfg.key[0]);
    hemi.groundColor.setHex(mood.bg);
    hemi.intensity = mood.hemi;
    key.color.set(cfg.key[0]);
    key.intensity = mood.key;
    lamp.color.set(cfg.lamp[0]);
    lamp.intensity = mood.lamp;
    lamp2.color.set(cfg.key[0]);
    lamp2.intensity = mood.lamp2;
    markMat.color.set(accentCol);
    displays.applyTheme(id);
  }

  /* ---------- pointer picking (hover + click without interfering with orbit drag) ---------- */
  let near = null;
  let downPt = null;
  const ray = new THREE.Raycaster();
  const v2 = new THREE.Vector2();

  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    v2.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    ray.setFromCamera(v2, camera);
    const h = ray.intersectObjects(interactables, false)[0];
    return h ? h.object.userData.spot : null;
  }

  const onPointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    const id = pickAt(e.clientX, e.clientY);
    if (id !== near) {
      near = id;
      onNear(near);
      canvas.style.cursor = near ? 'pointer' : 'grab';
    }
  };
  const onPointerDown = (e) => {
    downPt = { x: e.clientX, y: e.clientY };
    if (!near && e.pointerType !== 'touch') canvas.style.cursor = 'grabbing';
  };
  const onPointerUp = (e) => {
    if (e.pointerType !== 'touch') canvas.style.cursor = near ? 'pointer' : 'grab';
    if (!downPt) return;
    const moved = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
    downPt = null;
    if (moved < 6) {
      const id = pickAt(e.clientX, e.clientY);
      if (id) openSpot(id);
    }
  };
  const onPointerLeave = () => {
    if (near) { near = null; onNear(null); }
    canvas.style.cursor = 'grab';
  };

  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
  canvas.addEventListener('pointerup', onPointerUp, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });

  function focusSpot(id) {
    const s = SPOTS.find((x) => x.id === id);
    if (!s) return;
    if (reduce) {
      controls.target.set(...s.target);
      camera.position.set(...s.cam);
      controls.update();
      return;
    }
    camAnim = {
      targetTo: new THREE.Vector3(...s.target),
      posTo: new THREE.Vector3(...s.cam)
    };
  }
  function openSpot(id) {
    const m = marks.find((x) => x.s.id === id);
    if (m) m.done = true;
    near = id;
    onNear(id);
    focusSpot(id);
    onSpot(id);
  }
  function goTo(id) {
    openSpot(id);
  }
  function interact() {
    if (near) openSpot(near);
  }

  /* ---------- loop ---------- */
  let time = 0;
  let raf = 0;
  let last = performance.now();

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += reduce ? dt * 0.3 : dt;

    if (camAnim) {
      const k = 1 - Math.exp(-dt * 5);
      controls.target.lerp(camAnim.targetTo, k);
      camera.position.lerp(camAnim.posTo, k);
      if (controls.target.distanceTo(camAnim.targetTo) < 0.01 && camera.position.distanceTo(camAnim.posTo) < 0.02) {
        camAnim = null;
      }
    }

    controls.update();
    controls.target.x = Math.max(-1.25, Math.min(1.0, controls.target.x));
    controls.target.y = Math.max(0.3, Math.min(1.55, controls.target.y));
    controls.target.z = Math.max(-1.25, Math.min(1.0, controls.target.z));

    for (const m of marks) {
      m.near += ((m.s.id === near ? 1 : 0) - m.near) * (1 - Math.exp(-dt * 10));
      const bob = Math.sin(time * 2.2 + m.phase) * 0.022;
      m.gem.position.y = m.s.anchor[1] + bob;
      m.gem.rotation.y = time * 1.4;
      m.ring.position.y = m.s.anchor[1] + bob;
      m.ring.rotation.z = time * 0.6;
      const sc = 1 + m.near * 0.45;
      m.gem.scale.setScalar(sc);
      m.ring.scale.setScalar(sc * (1 + Math.sin(time * 3 + m.phase) * 0.08));
      m.gem.material = m.done ? doneMat : markMat;
      m.ring.material = m.done ? doneMat : markMat;
    }

    renderer.render(scene, camera);
  }

  applyTheme('dark');
  resize();
  raf = requestAnimationFrame(frame);

  return {
    setTheme: applyTheme,
    setAccent(hex) {
      accentOverride = hex ? new THREE.Color(hex).getHex() : null;
      applyTheme(Object.keys(WORLD_THEMES).find((k) => WORLD_THEMES[k] === cfg) || 'dark');
    },
    /** A copy of what the room looks like right now, for the exit transitions to break apart. */
    snapshot() {
      renderer.render(scene, camera);
      const c = document.createElement('canvas');
      c.width = canvas.width;
      c.height = canvas.height;
      c.getContext('2d').drawImage(canvas, 0, 0);
      return c;
    },
    interact,
    goTo,
    markDone(id) { const m = marks.find((x) => x.s.id === id); if (m) m.done = true; },
    resize,
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      controls.dispose();
      displays.dispose();
      envTex.dispose();
      pmrem.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const m = o.material;
        if (m) (Array.isArray(m) ? m : [m]).forEach((x) => {
          x.map?.dispose?.();
          x.normalMap?.dispose?.();
          x.roughnessMap?.dispose?.();
          x.metalnessMap?.dispose?.();
          x.emissiveMap?.dispose?.();
          x.dispose?.();
        });
      });
      renderer.dispose();
    }
  };
}
