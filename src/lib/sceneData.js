// Pure data and math for the 3D background. No three.js in here, so it is easy to tune and test.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function makeRng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds every point-cloud shape once. Each one is a Float32Array of N xyz triples. */
export function buildShapes(N) {
  const R = makeRng(11);
  const make = (fn) => {
    const a = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const p = fn(i);
      a[i * 3] = p[0];
      a[i * 3 + 1] = p[1];
      a[i * 3 + 2] = p[2];
    }
    return a;
  };
  const golden = Math.PI * (3 - Math.sqrt(5));
  const sphere = (r) =>
    make((i) => {
      const y = 1 - (i / (N - 1)) * 2;
      const rad = Math.sqrt(1 - y * y);
      const th = golden * i;
      const rr = r * (0.92 + R() * 0.16);
      return [Math.cos(th) * rad * rr, y * rr, Math.sin(th) * rad * rr];
    });

  const dim = Math.ceil(Math.cbrt(N));
  const sp = 4.2 / (dim - 1);

  return {
    sphere: sphere(2.5),
    core: sphere(1.25),
    helix: make((i) => {
      const rungs = R() < 0.18;
      if (rungs) {
        const t = R();
        const th = t * Math.PI * 10;
        const k = R() * 2 - 1;
        return [Math.cos(th) * 1.3 * k, (t - 0.5) * 7, Math.sin(th) * 1.3 * k];
      }
      const t = i / N;
      const th = t * Math.PI * 10 + (i % 2) * Math.PI;
      return [Math.cos(th) * 1.3 + (R() - 0.5) * 0.1, (t - 0.5) * 7, Math.sin(th) * 1.3 + (R() - 0.5) * 0.1];
    }),
    lattice: make((i) => {
      const ix = i % dim;
      const iy = Math.floor(i / dim) % dim;
      const iz = Math.floor(i / (dim * dim));
      return [ix * sp - 2.1 + (R() - 0.5) * 0.06, iy * sp - 2.1 + (R() - 0.5) * 0.06, iz * sp - 2.1 + (R() - 0.5) * 0.06];
    }),
    knot: make(() => {
      const t = R() * Math.PI * 2;
      const r = Math.cos(3 * t) + 2;
      const a = R() * Math.PI * 2;
      const d = Math.sqrt(R()) * 0.28;
      return [
        (r * Math.cos(2 * t)) * 0.95 + Math.cos(a) * d,
        (r * Math.sin(2 * t)) * 0.95 + Math.sin(a) * d,
        -Math.sin(3 * t) * 0.95 + (R() - 0.5) * d
      ];
    }),
    field: make(() => [(R() - 0.5) * 9, (R() - 0.5) * 9, (R() - 0.5) * 6]),
    galaxy: make((i) => {
      const r = Math.pow(R(), 0.6) * 3.4;
      const ang = r * 1.4 + (i % 3) * ((Math.PI * 2) / 3) + R() * 0.3;
      return [Math.cos(ang) * r, (R() - 0.5) * 0.35 * (1 + (3.4 - r) * 0.2), Math.sin(ang) * r];
    })
  };
}

/*
  A "look" is the pose of the whole scene while one section is on screen.
  shape  : point cloud shape shown during that section
  out    : how the cloud transitions OUT to the next look (0 scatter, 1 spiral, 2 implode)
  glass  : 1 = the outer shell is a solid glass ball, 0 = fully see-through (scroll scrubs it)
  rider  : 0 = the free-rider node is far away, 1 = pulled back into the team
  net    : where the node network sits (x only applies on wide screens)
  cs     : point cloud scale, tint : 0 pale blue to 1 lime
*/
export const HOME = [
  { shape: 'sphere', out: 0, cam: 9.2, yaw: 0, pitch: 0.08, glass: 1, rider: 0, cs: 1, tint: 0, net: { x: 2.3, y: 0.1, s: 1 } },
  { shape: 'helix', out: 1, cam: 8.4, yaw: 0.9, pitch: 0.2, glass: 0.35, rider: 0.35, cs: 0.95, tint: 0.15, net: { x: -2.5, y: 0.6, s: 0.7 } },
  { shape: 'lattice', out: 0, cam: 7.8, yaw: -0.7, pitch: -0.25, glass: 0, rider: 0.7, cs: 0.95, tint: 0.3, net: { x: 2.6, y: -0.4, s: 0.75 } },
  { shape: 'knot', out: 2, cam: 7.0, yaw: 0.5, pitch: 0.35, glass: 0, rider: 0.9, cs: 0.9, tint: 0.45, net: { x: -2.2, y: -0.2, s: 0.8 } },
  { shape: 'galaxy', out: 1, cam: 7.2, yaw: -0.4, pitch: 0.25, glass: 0, rider: 0.95, cs: 0.95, tint: 0.7, net: { x: 2.3, y: -0.3, s: 0.85 } },
  { shape: 'core', out: 1, cam: 7.4, yaw: 0, pitch: 0, glass: 0, rider: 1, cs: 1, tint: 1, net: { x: 0, y: 0.3, s: 1.15 } }
];

const PROJECT_SHAPES = ['galaxy', 'helix', 'knot', 'lattice', 'sphere'];

/** Project pages get their own shape (by project order) that collapses into the core as you read. */
export function projectProgram(index) {
  const shape = PROJECT_SHAPES[index % PROJECT_SHAPES.length];
  return [
    { shape, out: (index % 3), cam: 8.8, yaw: 0.4 * (index % 2 ? -1 : 1), pitch: 0.15, glass: 1, rider: 0, cs: 1, tint: 0.1, net: { x: 2.4, y: 0.2, s: 0.9 } },
    { shape: 'core', out: 1, cam: 7.6, yaw: 0, pitch: 0, glass: 0, rider: 1, cs: 1, tint: 1, net: { x: 0, y: 0.2, s: 1.05 } }
  ];
}

export function programFor(pathname, slugs) {
  const m = /^\/projects\/([^/]+)/.exec(pathname);
  if (!m) return HOME;
  const i = slugs.indexOf(m[1]);
  return projectProgram(i < 0 ? 0 : i);
}

/** Turns a scroll coordinate (0 .. program.length - 1) into one blended look. */
export function sample(program, s) {
  const n = program.length;
  const i = clamp(Math.floor(s), 0, n - 2);
  const frac = clamp(s - i);
  // Hold each look for the first third of its section, then morph toward the next.
  const e = smoothstep(0.35, 1, frac);
  const A = program[i];
  const B = program[i + 1];
  const mix = (k) => lerp(A[k], B[k], e);
  return {
    i,
    mix: e,
    shapeA: A.shape,
    shapeB: B.shape,
    style: A.out,
    cam: mix('cam'),
    yaw: mix('yaw'),
    pitch: mix('pitch'),
    glass: mix('glass'),
    rider: mix('rider'),
    cs: mix('cs'),
    tint: mix('tint'),
    net: { x: lerp(A.net.x, B.net.x, e), y: lerp(A.net.y, B.net.y, e), s: lerp(A.net.s, B.net.s, e) }
  };
}
