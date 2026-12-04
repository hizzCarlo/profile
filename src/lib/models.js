// The 3D model set for each theme. Everything is built from three.js primitives, no model files.
//
// createModels(THREE, id, { palette, spin }) returns:
//   hero       Group moved/scaled/spun by the scroll pose (the main object)
//   free       Group in world space; the model places its own floating extras every frame
//   pickables  things the pointer can hover and tap: { obj, base, hit, hover, bump, vel, tap(), k() }
//   update(f)  f = { time, dt, look, wide, prog }
//   quantize   optional rotation step in radians (pixel theme spins in steps)
import { clamp, smoothstep } from './sceneData.js';

function rng(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function pickable(THREE, parent, radius, pos, obj, tap) {
  const hit = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  if (pos) hit.position.copy(pos);
  parent.add(hit);
  const p = {
    obj,
    base: obj.scale.clone(),
    hit,
    hover: 0,
    bump: 0,
    vel: 0,
    tap,
    k() {
      return 1 + this.hover * 0.3 + this.bump * 0.25;
    }
  };
  hit.userData.pick = p;
  return p;
}

const sc = (p, extra = 1) => p.obj.scale.copy(p.base).multiplyScalar(p.k() * extra);

/* ------------------------------------------------------------------ dark and light: the iSotes network */
function network(THREE, { palette, spin }) {
  const hero = new THREE.Group();
  const free = new THREE.Group();
  const NODE = new THREE.Color(palette.node);
  const GRAY = new THREE.Color(palette.rider);
  const Rn = 1.6;
  const V = [[Rn, 0, 0], [-Rn, 0, 0], [0, Rn, 0], [0, -Rn, 0], [0, 0, Rn], [0, 0, -Rn]].map((a) => new THREE.Vector3(...a));

  const wire = (r, o) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshBasicMaterial({ color: palette.wire, wireframe: true, transparent: true, opacity: o, depthWrite: false }));
    hero.add(m);
    return m;
  };
  const innerWire = wire(1.0, 0.35);
  const outerWire = wire(2.5, 0.12);
  const glassMat = new THREE.MeshBasicMaterial({ color: palette.glass, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(2.5, 40, 28), glassMat);
  hero.add(glass);

  const nodeGeo = new THREE.SphereGeometry(0.17, 24, 24);
  const haloGeo = new THREE.SphereGeometry(0.34, 24, 24);
  const nodes = [];
  const pickables = [];
  let linkFlash = 0;
  let riderKick = 0;
  const makeNode = (pos, color, isRider) => {
    const core = new THREE.Mesh(nodeGeo, new THREE.MeshBasicMaterial({ color: color.clone() }));
    const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color: color.clone(), transparent: true, opacity: 0.16, depthWrite: false }));
    core.position.copy(pos);
    core.add(halo);
    hero.add(core);
    const p = pickable(THREE, core, 0.45, null, core, () => {
      if (isRider) riderKick = 1;
      else linkFlash = 1;
      spin(1.6);
    });
    pickables.push(p);
    const n = { core, halo, p };
    nodes.push(n);
    return n;
  };
  for (let i = 0; i < 5; i++) makeNode(V[i], NODE, false);
  const rider = makeNode(V[5].clone(), GRAY, true);

  const linkPts = [];
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) linkPts.push(V[a].x, V[a].y, V[a].z, V[b].x, V[b].y, V[b].z);
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute('position', new THREE.Float32BufferAttribute(linkPts, 3));
  const linkMat = new THREE.LineBasicMaterial({ color: NODE, transparent: true, opacity: 0.5, depthWrite: false });
  hero.add(new THREE.LineSegments(linkGeo, linkMat));

  const riderLinkGeo = new THREE.BufferGeometry();
  riderLinkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  const riderLinkMat = new THREE.LineBasicMaterial({ color: NODE, transparent: true, opacity: 0, depthWrite: false });
  hero.add(new THREE.LineSegments(riderLinkGeo, riderLinkMat));
  const riderLinks = [V[0], V[2], V[3]];
  const home = V[5].clone();
  const away = home.clone().normalize().multiplyScalar(5.2);
  const tmpC = new THREE.Color();

  return {
    hero,
    free,
    pickables,
    update({ time, dt, look }) {
      innerWire.rotation.y = -time * 0.2;
      outerWire.scale.setScalar(1 + Math.sin(time * 0.8) * 0.03);
      glassMat.opacity = 0.26 * look.glass; // see-through scrub
      outerWire.material.opacity = 0.1 + 0.16 * (1 - look.glass);
      glass.visible = look.glass > 0.01;

      riderKick = Math.max(0, riderKick - dt / 1.8);
      linkFlash = Math.max(0, linkFlash - dt * 1.5);
      const j = clamp(look.rider * (1 - riderKick));
      const je = j * j * (3 - 2 * j);
      rider.core.position.lerpVectors(away, home, je);
      rider.core.position.y += Math.sin(time * 1.2) * 0.12 * (1 - je);
      tmpC.copy(GRAY).lerp(NODE, je);
      rider.core.material.color.copy(tmpC);
      rider.halo.material.color.copy(tmpC);
      const arr = riderLinkGeo.attributes.position.array;
      for (let i = 0; i < 3; i++) {
        arr[i * 6] = rider.core.position.x;
        arr[i * 6 + 1] = rider.core.position.y;
        arr[i * 6 + 2] = rider.core.position.z;
        arr[i * 6 + 3] = riderLinks[i].x;
        arr[i * 6 + 4] = riderLinks[i].y;
        arr[i * 6 + 5] = riderLinks[i].z;
      }
      riderLinkGeo.attributes.position.needsUpdate = true;
      riderLinkMat.opacity = 0.55 * je;
      linkMat.opacity = 0.5 + linkFlash * 0.5;
      for (const n of nodes) {
        sc(n.p);
        n.halo.material.opacity = 0.16 + n.p.hover * 0.3;
      }
    }
  };
}

/* ------------------------------------------------------------------ cyberpunk (Edgerunners): data core, neon skyline, warning sign, barcode, loader */
function cyberpunk(THREE, { palette, spin }) {
  const hero = new THREE.Group();
  const free = new THREE.Group();
  const pickables = [];
  const R = rng(17);
  const CY = new THREE.Color(0x1de9ff); // cyan
  const MA = new THREE.Color(palette.rider); // magenta
  const YE = new THREE.Color(palette.node); // acid yellow (follows a custom accent)
  const line = (geo, color, o = 0.9) => new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color, transparent: true, opacity: o }));

  // data core: stacked hex rings in cyan and magenta around a glowing yellow cube
  const rings = [];
  [2.4, 2.0, 1.6, 1.2, 0.8].forEach((r, i) => {
    const g = new THREE.Group();
    const l = line(new THREE.CylinderGeometry(r, r, 0.16, 6), i % 2 ? MA : CY);
    g.add(l);
    g.position.y = (i - 2) * 0.62;
    hero.add(g);
    rings.push({ g, l, dir: i % 2 ? -1 : 1, base: g.position.y, col: i % 2 ? MA : CY });
  });
  const core = new THREE.Group();
  core.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshBasicMaterial({ color: YE, transparent: true, opacity: 0.9 })));
  core.add(line(new THREE.BoxGeometry(1.15, 1.15, 1.15), CY, 1));
  hero.add(core);
  let glitch = 0;
  pickables.push(pickable(THREE, core, 0.9, null, core, () => { glitch = 1; spin(2.2); }));

  // glass shell: scrubs from solid to see-through as you scroll
  const shellWire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.9, 1), new THREE.MeshBasicMaterial({ color: MA, wireframe: true, transparent: true, opacity: 0.12, depthWrite: false }));
  const shellFill = new THREE.Mesh(new THREE.SphereGeometry(2.9, 32, 20), new THREE.MeshBasicMaterial({ color: 0x3a1066, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  hero.add(shellWire, shellFill);

  // a night-city skyline far behind everything: dark towers with neon outlines and lit windows
  const city = new THREE.Group();
  free.add(city);
  const R2 = rng(33);
  const towerMat = new THREE.MeshBasicMaterial({ color: 0x0a0620 });
  const winMat = [new THREE.MeshBasicMaterial({ color: CY }), new THREE.MeshBasicMaterial({ color: MA }), new THREE.MeshBasicMaterial({ color: YE })];
  const winGeo = new THREE.PlaneGeometry(0.09, 0.14);
  for (let i = 0; i < 26; i++) {
    const w = 0.5 + R2() * 0.7;
    const h = 2 + R2() * 5.5;
    const geo = new THREE.BoxGeometry(w, h, 0.4);
    const x = -12 + i * 0.95 + R2() * 0.3;
    const z = -8 - (i % 3) * 1.2;
    const body = new THREE.Mesh(geo, towerMat);
    body.position.set(x, h / 2 - 5.6, z);
    const edges = line(geo, i % 2 ? CY : MA, 0.55);
    edges.position.copy(body.position);
    city.add(body, edges);
    for (let k = 0; k < Math.floor(h * 1.6); k++) {
      if (R2() < 0.45) continue;
      const wnd = new THREE.Mesh(winGeo, winMat[(i + k) % 3]);
      wnd.position.set(x + (R2() - 0.5) * (w - 0.2), body.position.y - h / 2 + 0.3 + k * 0.5, z + 0.21);
      city.add(wnd);
    }
  }
  const signs = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ color: [YE, CY, MA][i], transparent: true, opacity: 0.85 }));
    m.position.set(-6 + i * 6, 1.2 + (i % 2) * 1.5, -7.6);
    city.add(m);
    return m;
  });

  // warning triangle with an exclamation mark
  const warn = new THREE.Group();
  free.add(warn);
  const tri = line(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 3), YE, 1);
  tri.rotation.x = Math.PI / 2;
  tri.rotation.z = Math.PI;
  warn.add(tri);
  const markMat = new THREE.MeshBasicMaterial({ color: YE });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.46, 0.04), markMat);
  bar.position.y = 0.08;
  const dot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.04), markMat);
  dot.position.y = -0.32;
  warn.add(bar, dot);
  let alert = 0;
  pickables.push(pickable(THREE, warn, 0.85, null, warn, () => { alert = 1; }));

  // barcode strip
  const barcode = new THREE.Group();
  free.add(barcode);
  const bars = [];
  const barMat = new THREE.MeshBasicMaterial({ color: CY });
  for (let i = 0; i < 24; i++) {
    const h = 0.5 + R() * 0.6;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05 + R() * 0.05, 1, 0.02), barMat);
    m.position.x = (i - 11.5) * 0.12;
    m.scale.y = h;
    barcode.add(m);
    bars.push({ m, h });
  }
  let reroll = 0;
  pickables.push(pickable(THREE, barcode, 1.5, null, barcode, () => { reroll = 1; }));

  // loading bar that fills to 64%, then restarts
  const loader = new THREE.Group();
  free.add(loader);
  loader.add(line(new THREE.BoxGeometry(2.4, 0.24, 0.05), MA, 1));
  const fill = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: YE }));
  loader.add(fill);

  const spots = {
    wide: { warn: [-3.3, 1.8], bar: [3.3, -2.0], load: [-3.0, -2.1] },
    narrow: { warn: [-1.25, 2.9], bar: [1.0, -3.2], load: [-0.9, -3.8] }
  };

  return {
    hero,
    free,
    pickables,
    update({ time, dt, look, wide }) {
      glitch = Math.max(0, glitch - dt / 0.7);
      alert = Math.max(0, alert - dt / 1.2);
      reroll = Math.max(0, reroll - dt / 0.8);
      rings.forEach((r, i) => {
        r.g.rotation.y += dt * 0.35 * r.dir * (1 + i * 0.15 + glitch * 8);
        r.g.position.y = r.base + (glitch > 0 ? (Math.random() - 0.5) * 0.35 * glitch : 0);
        r.l.material.color.copy(glitch > 0.5 && Math.random() < 0.5 ? YE : r.col);
      });
      core.rotation.x += dt * 0.7;
      core.rotation.y += dt * 0.9;
      sc(pickables[0], 1 + glitch * 0.4);
      shellFill.material.opacity = 0.24 * look.glass; // see-through scrub
      shellWire.material.opacity = 0.1 + 0.2 * (1 - look.glass);

      city.scale.setScalar(wide ? 1 : 0.7);
      city.position.y = wide ? 0 : -0.4;
      signs.forEach((m, i) => { m.material.opacity = Math.sin(time * 3 + i * 2) > -0.4 ? 0.85 : 0.15; });

      const s = wide ? spots.wide : spots.narrow;
      warn.position.set(s.warn[0], s.warn[1] + Math.sin(time * 1.2) * 0.1, -1);
      warn.rotation.y = Math.sin(time * 0.7) * 0.4 + alert * 6;
      const blink = Math.floor(time * 2) % 2 === 0 || alert > 0;
      markMat.color.copy(blink ? MA : YE);
      tri.material.color.copy(blink ? MA : YE);
      sc(pickables[1], (wide ? 1.2 : 0.9) * (1 + alert * 0.4));

      barcode.position.set(s.bar[0], s.bar[1], -1.5);
      barcode.rotation.y = Math.sin(time * 0.5) * 0.35;
      const flick = Math.floor(time * 5);
      bars.forEach((b, i) => {
        const wob = 0.75 + 0.25 * Math.sin(flick * 1.7 + i * 2.3);
        b.m.scale.y = b.h * (reroll > 0 ? 0.3 + Math.random() * 1.4 : wob);
      });
      sc(pickables[2], wide ? 1 : 0.7);

      loader.position.set(s.load[0], s.load[1], -1.2);
      loader.scale.setScalar(wide ? 1 : 0.7);
      const p = Math.floor(((time * 0.25) % 1) * 20) / 20;
      const w = Math.max(0.02, p * 0.64 * 1.5625);
      fill.scale.x = Math.min(1, w);
      fill.position.x = -1.15 + (2.3 * fill.scale.x) / 2;
    }
  };
}

/* ------------------------------------------------------------------ pixel: voxel invader, coins, heart */
function pixel(THREE, { palette, spin }) {
  const hero = new THREE.Group();
  const free = new THREE.Group();
  const pickables = [];
  const R = rng(9);
  const lam = (c, e = 0.25) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: e });

  const A = ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'];
  const B = ['00100000100', '10010001001', '10111111101', '11101110111', '11111111111', '01111111110', '00100000100', '01000000010'];
  const inv = new THREE.Group();
  inv.scale.setScalar(1.7);
  hero.add(inv);
  const cubeGeo = new THREE.BoxGeometry(0.2, 0.2, 0.36);
  const cubeMat = lam(palette.node, 0.3);
  const cells = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 11; c++) {
      const a = A[r][c] === '1';
      const b = B[r][c] === '1';
      if (!a && !b) continue;
      const m = new THREE.Mesh(cubeGeo, cubeMat);
      m.position.set((c - 5) * 0.22, (3.5 - r) * 0.22, 0);
      inv.add(m);
      cells.push({ m, frame: a && b ? 2 : a ? 0 : 1, home: m.position.clone(), dir: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.2).normalize() });
    }
  }
  let explode = 0;
  const cageGeo = new THREE.BoxGeometry(2.8, 2.2, 0.9);
  const cageFill = new THREE.Mesh(cageGeo, new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.18, depthWrite: false }));
  const cageEdges = new THREE.LineSegments(new THREE.EdgesGeometry(cageGeo), new THREE.LineBasicMaterial({ color: 0xfff8e7, transparent: true, opacity: 0.6 }));
  hero.add(cageFill, cageEdges);
  const invPick = pickable(THREE, hero, 1.9, null, inv, () => { explode = 1; spin(2); });
  invPick.base.setScalar(1.7);
  pickables.push(invPick);

  // coins
  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 10);
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(coinGeo, lam(0xffd93d, 0.4));
    m.rotation.x = Math.PI / 2;
    g.add(m);
    free.add(g);
    const o = { g, m, kick: 0, p: null };
    o.p = pickable(THREE, g, 0.5, null, g, () => { o.kick = 1; });
    pickables.push(o.p);
    coins.push(o);
  }
  // heart
  const heartMap = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
  const heart = new THREE.Group();
  const hg = new THREE.BoxGeometry(0.17, 0.17, 0.17);
  const hm = lam(0xff4d8d, 0.4);
  heartMap.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== '#') return;
    const m = new THREE.Mesh(hg, hm);
    m.position.set((c - 3) * 0.18, (2.5 - r) * 0.18, 0);
    heart.add(m);
  }));
  free.add(heart);
  const heartPick = pickable(THREE, heart, 0.7, null, heart, () => {});
  pickables.push(heartPick);

  const spots = {
    wide: [[-3.4, 1.8], [-2.7, -1.7], [3.4, -1.8]],
    narrow: [[-1.3, 2.7], [1.2, -2.9], [1.3, 3.0]]
  };

  return {
    hero,
    free,
    pickables,
    quantize: Math.PI / 12, // spins in 15 degree steps, like a sprite
    update({ time, dt, wide, look }) {
      const frame = Math.floor(time * 2) % 2;
      explode = Math.max(0, explode - dt / 1.3);
      cells.forEach((c) => {
        c.m.visible = c.frame === 2 || c.frame === frame;
        c.m.position.copy(c.home).addScaledVector(c.dir, Math.sin(explode * Math.PI) * 3);
      });
      sc(invPick);
      cageFill.material.opacity = 0.2 * look.glass;
      cageEdges.material.opacity = 0.25 + 0.4 * look.glass;

      const s = wide ? spots.wide : spots.narrow;
      coins.forEach((o, i) => {
        o.kick = Math.max(0, o.kick - dt / 1.4);
        o.g.position.set(s[i][0], s[i][1] + Math.floor(Math.sin(time * 2 + i) * 3) / 6, -1);
        o.g.rotation.y = Math.floor((time * 3 + i + o.kick * 10) * 1) * (Math.PI / 4);
        sc(o.p);
      });
      heart.position.set(wide ? 0.4 : -1.2, (wide ? 2.6 : 3.1) + Math.floor(Math.sin(time * 2.4) * 2) / 8, -1.5);
      heart.rotation.y = Math.floor(time * 1.5) * (Math.PI / 6);
      sc(heartPick, wide ? 1.2 : 0.9);
    }
  };
}

/* ------------------------------------------------------------------ christmas: snow globe tree, gifts */
function christmas(THREE, { spin }) {
  const hero = new THREE.Group();
  const free = new THREE.Group();
  const pickables = [];
  const R = rng(21);
  const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: e });

  const globeMat = new THREE.MeshPhongMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, shininess: 90 });
  hero.add(new THREE.Mesh(new THREE.SphereGeometry(2.4, 40, 28), globeMat));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.7, 0.55, 28), lam(0xb3162a));
  base.position.y = -2.35;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -2.08;
  hero.add(base, rim);

  const tree = new THREE.Group();
  hero.add(tree);
  const cones = [[1.35, 1.6, -0.8, 0x1f8a4c], [1.05, 1.4, 0.0, 0x24a35a], [0.75, 1.2, 0.8, 0x2bbd68]];
  cones.forEach(([r, h, y, c]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), lam(c));
    m.position.y = y;
    tree.add(m);
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 10), lam(0x6b3f1d));
  trunk.position.y = -1.75;
  tree.add(trunk);

  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  star.scale.set(1, 1, 0.4);
  star.position.y = 1.65;
  tree.add(star);
  let flash = 0;
  const starPick = pickable(THREE, star, 0.5, null, star, () => { flash = 1; spin(1.2); });
  starPick.base.set(1, 1, 0.4);
  pickables.push(starPick);

  const colors = [0xe63946, 0xffd166, 0x4cc9f0, 0xf72585];
  const og = new THREE.SphereGeometry(0.13, 14, 10);
  const ornaments = [];
  for (let i = 0; i < 10; i++) {
    const [r, h, cy] = cones[i % 3];
    const frac = 0.15 + R() * 0.55;
    const rad = r * (1 - frac) + 0.05;
    const a = R() * Math.PI * 2;
    const m = new THREE.Mesh(og, lam(colors[i % colors.length], 0.25));
    m.position.set(Math.cos(a) * rad, cy - h / 2 + frac * h, Math.sin(a) * rad);
    tree.add(m);
    const p = pickable(THREE, m, 0.3, null, m, () => { flash = Math.max(flash, 0.8); });
    pickables.push(p);
    ornaments.push({ m, p });
  }

  // gifts
  const gifts = [];
  const giftCols = [0xd62839, 0x2a9d8f, 0x4361ee];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.7), lam(giftCols[i])));
    const rb = lam(0xffd166, 0.2);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.58, 0.12), rb));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.74), rb));
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), rb);
    bow.position.y = 0.34;
    g.add(bow);
    free.add(g);
    const o = { g, hop: 0, p: null };
    o.p = pickable(THREE, g, 0.55, null, g, () => { o.hop = 1; });
    pickables.push(o.p);
    gifts.push(o);
  }
  const spots = {
    wide: [[-3.3, -1.8], [3.4, -1.5], [-3.0, 2.0]],
    narrow: [[-1.2, -2.9], [1.3, -2.7], [1.1, 3.0]]
  };

  return {
    hero,
    free,
    pickables,
    update({ time, dt, look, wide }) {
      flash = Math.max(0, flash - dt * 1.2);
      globeMat.opacity = 0.05 + 0.15 * look.glass; // see-through scrub
      star.rotation.y = time * 1.2;
      sc(starPick, 1 + flash * 0.9);
      ornaments.forEach((o, i) => {
        const ap = smoothstep(i / 10 * 0.8, i / 10 * 0.8 + 0.2, look.rider); // ornaments appear as you scroll
        sc(o.p, ap);
        o.m.visible = ap > 0.01;
      });
      const s = wide ? spots.wide : spots.narrow;
      gifts.forEach((o, i) => {
        o.hop = Math.max(0, o.hop - dt / 0.9);
        o.g.position.set(s[i][0], s[i][1] + Math.sin(time * 1.3 + i * 2) * 0.15 + Math.sin(o.hop * Math.PI) * 0.9, -1);
        o.g.rotation.y = time * 0.4 + i;
        o.g.rotation.z = Math.sin(time + i) * 0.1;
        sc(o.p);
      });
    }
  };
}

/* ------------------------------------------------------------------ halloween: pumpkin, ghost, bats, moon */
function halloween(THREE, { spin }) {
  const hero = new THREE.Group();
  const free = new THREE.Group();
  const pickables = [];
  const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: e });

  const pumpkin = new THREE.Group();
  hero.add(pumpkin);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), lam(0xff7a1a, 0.08));
  body.scale.set(2.0, 1.6, 2.0);
  pumpkin.add(body);
  for (let k = 0; k < 4; k++) {
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 48), lam(0xc9520a));
    ridge.scale.set(2.0, 1.6, 1);
    ridge.rotation.y = (k * Math.PI) / 4;
    pumpkin.add(ridge);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.6, 8), lam(0x4a6b1f));
  stem.position.y = 1.7;
  stem.rotation.z = 0.2;
  pumpkin.add(stem);

  const eye = new THREE.Shape();
  eye.moveTo(-0.35, -0.3); eye.lineTo(0.35, -0.3); eye.lineTo(0, 0.4); eye.closePath();
  const mouth = new THREE.Shape();
  [[-1, -0.05], [-0.75, -0.6], [-0.5, -0.3], [-0.25, -0.65], [0, -0.3], [0.25, -0.65], [0.5, -0.3], [0.75, -0.6], [1, -0.05]].forEach(([x, y], i) => (i ? mouth.lineTo(x, y) : mouth.moveTo(x, y)));
  mouth.closePath();
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.3, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x1a0a05, side: THREE.DoubleSide });
  const face = new THREE.Group();
  face.position.z = 1.9;
  face.scale.setScalar(0.92);
  pumpkin.add(face);
  const part = (shape, x, y) => {
    const d = new THREE.Mesh(new THREE.ShapeGeometry(shape), darkMat);
    d.scale.setScalar(1.16);
    d.position.set(x, y, 0);
    const g = new THREE.Mesh(new THREE.ShapeGeometry(shape), glowMat);
    g.position.set(x, y, 0.01);
    face.add(d, g);
  };
  part(eye, -0.75, 0.35);
  part(eye, 0.75, 0.35);
  part(mouth, 0, -0.35);

  let flare = 0;
  let scatter = 0;
  const pumpkinPick = pickable(THREE, pumpkin, 2.3, null, pumpkin, () => { flare = 1; scatter = 1; spin(1.2); });
  pickables.push(pumpkinPick);

  // ghost
  const ghost = new THREE.Group();
  free.add(ghost);
  const ghostMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9fa8ff, emissiveIntensity: 0.25, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), ghostMat);
  head.position.y = 0.35;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 20, 1, true), ghostMat);
  torso.position.y = -0.15;
  ghost.add(head, torso);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), ghostMat);
    s.position.set(Math.cos(a) * 0.38, -0.52, Math.sin(a) * 0.38);
    ghost.add(s);
  }
  const dark = new THREE.MeshBasicMaterial({ color: 0x120a1f });
  [[-0.17, 0.42], [0.17, 0.42]].forEach(([x, y]) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), dark);
    e.position.set(x, y, 0.5);
    ghost.add(e);
  });
  const gm = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), dark);
  gm.position.set(0, 0.2, 0.52);
  gm.scale.set(1, 1.4, 0.5);
  ghost.add(gm);
  let vanish = 0;
  let vis = 1;
  const ghostPick = pickable(THREE, ghost, 0.85, null, ghost, () => { vanish = 1; });
  pickables.push(ghostPick);

  // bats
  const wingShape = new THREE.Shape();
  [[0, 0], [0.5, 0.28], [0.9, 0.05], [0.7, -0.1], [0.45, -0.02], [0.25, -0.18]].forEach(([x, y], i) => (i ? wingShape.lineTo(x, y) : wingShape.moveTo(x, y)));
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const wingMat = new THREE.MeshBasicMaterial({ color: 0x3a1c5c, side: THREE.DoubleSide });
  const bats = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    g.scale.setScalar(0.6);
    const bodyM = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a0f26 }));
    bodyM.scale.set(1, 1.3, 1);
    g.add(bodyM);
    const wl = new THREE.Group();
    const wr = new THREE.Group();
    wl.add(new THREE.Mesh(wingGeo, wingMat));
    wr.add(new THREE.Mesh(wingGeo, wingMat));
    wr.scale.x = -1;
    g.add(wl, wr);
    free.add(g);
    const o = { g, wl, wr, p: null, away: 0 };
    o.p = pickable(THREE, g, 0.8, null, g, () => { o.away = 1; });
    pickables.push(o.p);
    bats.push(o);
  }

  // moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfff1c9 }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(2.0, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfff1c9, transparent: true, opacity: 0.12, depthWrite: false }));
  moon.add(halo);
  free.add(moon);

  return {
    hero,
    free,
    pickables,
    update({ time, dt, look, wide }) {
      flare = Math.max(0, flare - dt * 0.9);
      scatter = Math.max(0, scatter - dt / 1.6);
      const glow = clamp(look.rider + flare);
      glowMat.opacity = 0.28 + 0.72 * glow; // the face lights up as you scroll
      sc(pumpkinPick, 1 + flare * 0.1);

      vanish = Math.max(0, vanish - dt / 1.6);
      vis += ((vanish > 0 ? 0 : 1) - vis) * (1 - Math.exp(-dt * 6));
      ghostMat.opacity = (0.18 + 0.6 * look.glass) * vis; // see-through scrub
      ghost.position.set(wide ? -look.net.x * 0.9 : 1.2, (wide ? 0.6 : 1.5) + Math.sin(time * 1.1) * 0.3, -1);
      ghost.rotation.z = Math.sin(time * 0.9) * 0.12;
      sc(ghostPick, 1.4 * (wide ? 1 : 0.85));

      bats.forEach((o, i) => {
        o.away = Math.max(0, o.away - dt / 1.6);
        const ang = time * (0.5 + i * 0.12) + i * 1.6;
        const rad = (3.2 + i * 0.4 + (o.away + scatter) * 4) * (wide ? 1 : 0.55);
        o.g.position.set(Math.cos(ang) * rad, Math.sin(time * 1.3 + i) * 0.8 + (i - 1.5) * 0.6 + 0.5, Math.sin(ang) * rad * 0.5 - 1);
        o.g.rotation.y = -ang;
        const flap = Math.sin(time * 14 + i) * 0.7;
        o.wl.rotation.z = flap;
        o.wr.rotation.z = -flap;
        sc(o.p, 0.6);
      });
      moon.position.set(wide ? 3.4 : 1.4, wide ? 2.7 : 3.8, -7);
    }
  };
}

const SETS = { network, cyberpunk, pixel, christmas, halloween };

export function createModels(THREE, id, ctx) {
  const m = (SETS[id] || network)(THREE, ctx);
  m.dispose = () => {
    for (const g of [m.hero, m.free]) {
      g.traverse((o) => {
        o.geometry?.dispose?.();
        const mt = o.material;
        if (mt) (Array.isArray(mt) ? mt : [mt]).forEach((x) => x.dispose?.());
      });
    }
  };
  return m;
}
