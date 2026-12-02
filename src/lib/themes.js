// Theme registry. CSS tokens live in src/themes.css; this file holds what JavaScript needs:
// the switch transition (fx), the 3D model set, the point-cloud look, and the lighting.

export const THEMES = [
  {
    id: 'dark', label: 'Dark', fx: 'circle', chrome: '#1a2230', fxColor: '#1a2230',
    model: 'network', enter: 'smooth',
    palette: { node: 0xc6f432, rider: 0x8c97a8, wire: 0x8fb0ff, glass: 0x6f8fd0 },
    cloud: { mode: 'morph', colA: 0xcfe0f7, colB: 0xc6f432, blend: 'add', square: 0, size: 3.0 },
    light: { amb: [0xffffff, 0.7], key: [0xffffff, 0.9] }
  },
  {
    id: 'light', label: 'Light', fx: 'circle', chrome: '#e6edf7', fxColor: '#eef3fa',
    model: 'network', enter: 'smooth',
    palette: { node: 0x4f7a00, rider: 0x6b7686, wire: 0x3a5a9e, glass: 0x7f9fd6 },
    cloud: { mode: 'morph', colA: 0x2c3e5c, colB: 0x4f7a00, blend: 'normal', square: 0, size: 3.2 },
    light: { amb: [0xffffff, 0.9], key: [0xffffff, 0.7] }
  },
  {
    id: 'cyberpunk', label: 'Cyberpunk', fx: 'scan', chrome: '#1d0d11', fxColor: '#1d0d11', fxAccent: '#7fe3e8',
    model: 'cyberpunk', enter: 'glitch',
    palette: { node: 0x7fe3e8, rider: 0xd9645c },
    cloud: { mode: 'morph', colA: 0x8ff0f0, colB: 0xd9645c, blend: 'add', square: 0, size: 3.0 },
    light: { amb: [0xff9a90, 0.55], key: [0x9ff4f0, 0.9] }
  },
  {
    id: 'pixel', label: 'Pixel', fx: 'pixel', chrome: '#1a1033', fxColor: '#2d1b5c',
    model: 'pixel', enter: 'steps',
    palette: { node: 0x7dff6a, rider: 0xffd93d },
    cloud: { mode: 'morph', colA: 0xe4dbff, colB: 0xffd93d, blend: 'add', square: 1, size: 4.2 },
    light: { amb: [0xffffff, 0.85], key: [0xffffff, 0.8] }
  },
  {
    id: 'christmas', label: 'Christmas', fx: 'snow', chrome: '#0c2d1f', fxColor: '#0e3a25',
    model: 'christmas', enter: 'bounce',
    palette: { node: 0xd62839, rider: 0xffd166 },
    cloud: { mode: 'snow', colA: 0xffffff, colB: 0xcfeaff, blend: 'add', square: 0, size: 4.4, fall: 0.55 },
    light: { amb: [0xfff1d6, 0.75], key: [0xfff3c4, 1.0] }
  },
  {
    id: 'halloween', label: 'Halloween', fx: 'fog', chrome: '#130a22', fxColor: '#0e0818',
    model: 'halloween', enter: 'rise',
    palette: { node: 0xff7a00, rider: 0x8a2be2 },
    cloud: { mode: 'embers', colA: 0xff9a3c, colB: 0xb36bff, blend: 'add', square: 0, size: 3.6, fall: -0.5 },
    light: { amb: [0x8a6bd1, 0.55], key: [0xffa04d, 1.1] }
  }
];

export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

export const THEME_IDS = THEMES.map((t) => t.id);

/** Holiday themes by local date. Returns an id or null. Keep in sync with the inline script in app.html. */
export function seasonalTheme(d = new Date()) {
  const m = d.getMonth();
  const day = d.getDate();
  if (m === 0 && day === 2) return 'cyberpunk';
  if (m === 0 && day === 23) return 'pixel';
  if (m === 11 && day >= 20 && day <= 30) return 'christmas';
  if ((m === 9 && day >= 28) || (m === 10 && day <= 5)) return 'halloween';
  return null;
}

/** What "Auto" resolves to right now: the holiday theme if it is a holiday, else the device's light or dark setting. */
export function autoTheme() {
  const light = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches;
  return seasonalTheme() || (light ? 'light' : 'dark');
}
