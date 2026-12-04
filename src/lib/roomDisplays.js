// Per-theme display textures for the 3D bedroom (posters, TV, 3 monitors, tablet).
// Automatically discovers image files in src/lib/room-displays/ matching <slot>-<theme>.<ext>
// (spaces, hyphens, or underscores allowed) and falls back to theme-styled canvas graphics when absent.
import { WORLD_THEMES, drawPoster, drawSky } from './worldThemes.js';

export const DISPLAY_SLOTS = [
  { slot: 'poster1', mat: 'blinn5', screen: false },
  { slot: 'poster2', mat: 'blinn6', screen: false },
  { slot: 'tv1', mat: 'material', screen: true },
  { slot: 'monitor1', mat: 'Screen_2', screen: true },
  { slot: 'monitor2', mat: 'Screen_3', screen: true },
  { slot: 'monitor3', mat: 'Screen_1', screen: true },
  { slot: 'tablet1', mat: 'Ipad1', screen: true }
];

const THEME_META = {
  dark: { bg: '#0e1624', bg2: '#1b283d', fg: '#f4f7fb', soft: '#9cb0cc', acc: '#c6f432', acc2: '#6f9fff', label: 'DARK // STUDIO', font: "'Oxanium', system-ui, sans-serif" },
  light: { bg: '#eef4fc', bg2: '#d5e2f5', fg: '#0f1722', soft: '#4a5c74', acc: '#4f7a00', acc2: '#2d6cdf', label: 'DAYLIGHT // WORKSPACE', font: "'Oxanium', system-ui, sans-serif" },
  cyberpunk: { bg: '#0d0826', bg2: '#2a0e52', fg: '#eaf6ff', soft: '#cdbdff', acc: '#f5f21b', acc2: '#ff2bd6', acc3: '#1de9ff', label: 'NIGHT CITY // 2077', font: "'Chakra Petch', system-ui, sans-serif" },
  pixel: { bg: '#1a1033', bg2: '#2d1b5c', fg: '#fff8e7', soft: '#c7b8ff', acc: '#ffd93d', acc2: '#6bff6b', acc3: '#ff4d8d', label: 'ARCADE // 8-BIT', font: "'Press Start 2P', monospace" },
  christmas: { bg: '#0c2d1f', bg2: '#17603a', fg: '#fffaf0', soft: '#cfe6d5', acc: '#ffd166', acc2: '#d62839', acc3: '#4cd964', label: 'HOLIDAY // EDITION', font: "'Mountains of Christmas', serif" },
  halloween: { bg: '#130a22', bg2: '#2e1450', fg: '#fff3e6', soft: '#d9c6ef', acc: '#ff7a00', acc2: '#b36bff', label: 'SPOOKY // OCT 31', font: "'Creepster', system-ui, sans-serif" }
};

// Eagerly bundle any user-uploaded display images placed in src/lib/room-displays/
const RAW_ASSETS = import.meta.glob('./room-displays/**/*.{jpg,jpeg,png,webp,avif}', { eager: true, import: 'default' });
const ASSET_MAP = new Map();
for (const [path, url] of Object.entries(RAW_ASSETS)) {
  const base = path.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  ASSET_MAP.set(base, url);
}

function findUploadedUrl(slot, themeId) {
  return ASSET_MAP.get((slot + themeId).toLowerCase()) || null;
}

function drawFallbackCanvas(slot, themeId) {
  const cfg = WORLD_THEMES[themeId] || WORLD_THEMES.dark;
  const m = THEME_META[themeId] || THEME_META.dark;

  if (slot === 'poster1') return drawPoster(cfg.poster);

  if (slot === 'poster2') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 680;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 680);
    grd.addColorStop(0, m.bg2); grd.addColorStop(1, m.bg);
    g.fillStyle = grd; g.fillRect(0, 0, 512, 680);
    g.strokeStyle = m.acc; g.lineWidth = 6; g.strokeRect(26, 26, 460, 628);
    g.fillStyle = m.acc2 || m.acc;
    g.beginPath(); g.arc(256, 280, 120, 0, Math.PI * 2); g.fill();
    g.fillStyle = m.bg;
    g.beginPath(); g.arc(256, 280, 74, 0, Math.PI * 2); g.fill();
    g.fillStyle = m.acc;
    g.fillRect(96, 460, 320, 10);
    g.fillStyle = m.fg;
    g.font = `700 ${themeId === 'pixel' ? 24 : 42}px ${m.font}`;
    g.textAlign = 'center';
    g.fillText('J.C. HIZOLA', 256, 540);
    g.fillStyle = m.soft;
    g.font = `600 ${themeId === 'pixel' ? 14 : 22}px system-ui, sans-serif`;
    g.fillText(m.label, 256, 588);
    return c;
  }

  const c = document.createElement('canvas');
  c.width = slot === 'tv1' ? 1024 : 640;
  c.height = slot === 'tv1' ? 512 : slot === 'tablet1' ? 480 : 380;
  const g = c.getContext('2d');
  const W = c.width, H = c.height;
  const grd = g.createLinearGradient(0, 0, W, H);
  grd.addColorStop(0, m.bg); grd.addColorStop(1, m.bg2);
  g.fillStyle = grd; g.fillRect(0, 0, W, H);

  // Subtle grid lines
  g.strokeStyle = 'rgba(255,255,255,0.06)';
  g.lineWidth = 1;
  for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

  if (slot === 'tv1') {
    const sky = drawSky(cfg.sky);
    g.globalAlpha = 0.35;
    g.drawImage(sky, 0, 0, W, H);
    g.globalAlpha = 1;
    g.fillStyle = m.acc;
    g.fillRect(64, 72, 12, H - 144);
    g.fillStyle = m.fg;
    g.font = `800 ${themeId === 'pixel' ? 32 : 58}px ${m.font}`;
    g.fillText('ISOTES // THESIS', 104, 175);
    g.fillStyle = m.soft;
    g.font = `600 ${themeId === 'pixel' ? 18 : 28}px system-ui, sans-serif`;
    g.fillText('AI-Assisted Contribution & Peer Evaluation', 104, 232);
    // Bar chart preview
    const bars = [0.85, 0.78, 0.24, 0.82];
    bars.forEach((v, i) => {
      g.fillStyle = i === 2 ? (m.acc2 || '#ff4d6d') : m.acc;
      const bw = 90, bx = 104 + i * 125, bh = v * 150;
      g.fillRect(bx, H - 70 - bh, bw, bh);
    });
  } else if (slot === 'monitor1') {
    // Code editor screen
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(24, 24, W - 48, H - 48);
    g.fillStyle = m.acc;
    g.fillRect(24, 24, W - 48, 34);
    g.fillStyle = m.bg;
    g.font = '700 16px monospace';
    g.fillText(`  portfolio.svelte — ${themeId}`, 32, 47);
    const lines = [0.7, 0.45, 0.82, 0.6, 0.35, 0.76, 0.55, 0.68];
    lines.forEach((w, i) => {
      g.fillStyle = i % 3 === 0 ? m.acc : i % 3 === 1 ? (m.acc2 || m.soft) : m.fg;
      g.fillRect(52, 86 + i * 30, (W - 120) * w, 12);
    });
  } else if (slot === 'monitor2') {
    // System / build dashboard
    g.fillStyle = m.acc;
    g.font = `700 ${themeId === 'pixel' ? 18 : 28}px ${m.font}`;
    g.fillText(m.label, 40, 74);
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = m.acc; g.lineWidth = 2;
      g.strokeRect(40 + (i % 2) * 280, 108 + Math.floor(i / 2) * 116, 256, 94);
      g.fillStyle = i % 2 ? (m.acc2 || m.acc) : m.acc;
      g.fillRect(58 + (i % 2) * 280, 146 + Math.floor(i / 2) * 116, 140 + (i % 2) * 50, 16);
      g.fillStyle = m.soft;
      g.fillRect(58 + (i % 2) * 280, 174 + Math.floor(i / 2) * 116, 110, 10);
    }
  } else if (slot === 'monitor3') {
    // Audio / waveform visualizer
    g.fillStyle = m.fg;
    g.font = `700 ${themeId === 'pixel' ? 16 : 24}px ${m.font}`;
    g.fillText('SYSTEM TELEMETRY', 40, 68);
    for (let i = 0; i < 20; i++) {
      const h = 40 + Math.abs(Math.sin(i * 0.65)) * 180;
      g.fillStyle = i % 2 ? m.acc : (m.acc2 || m.soft);
      g.fillRect(42 + i * 28, H - 64 - h, 18, h);
    }
  } else {
    // tablet1: skills sketchpad
    g.strokeStyle = m.acc; g.lineWidth = 4;
    g.strokeRect(24, 24, W - 48, H - 48);
    g.fillStyle = m.fg;
    g.font = `700 ${themeId === 'pixel' ? 20 : 34}px ${m.font}`;
    g.fillText('SKILLS & STACK', 52, 92);
    const chips = ['SvelteKit', 'Three.js', 'Python', 'Flask', 'TypeScript', 'PostgreSQL'];
    chips.forEach((label, i) => {
      const x = 52 + (i % 2) * 270, y = 136 + Math.floor(i / 2) * 92;
      g.fillStyle = i % 2 === 0 ? m.acc : (m.acc2 || m.acc);
      g.fillRect(x, y, 236, 62);
      g.fillStyle = m.bg;
      g.font = '700 22px system-ui, sans-serif';
      g.fillText(label, x + 22, y + 39);
    });
  }
  return c;
}

export function createDisplayController(THREE, room) {
  const matMap = new Map();
  room.traverse((obj) => {
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (m?.name && !matMap.has(m.name)) matMap.set(m.name, m);
    });
  });

  const loader = new THREE.TextureLoader();
  const cache = new Map(); // `${themeId}:${slot}` -> Promise<THREE.Texture>
  const created = [];
  let activeToken = 0;

  function loadSlotTexture(slot, themeId) {
    const key = `${themeId}:${slot}`;
    if (cache.has(key)) return cache.get(key);
    const url = findUploadedUrl(slot, themeId);
    const p = url
      ? loader.loadAsync(url).then((tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          created.push(tex);
          return tex;
        }).catch(() => makeCanvasTex(slot, themeId))
      : Promise.resolve(makeCanvasTex(slot, themeId));
    cache.set(key, p);
    return p;
  }

  function makeCanvasTex(slot, themeId) {
    const tex = new THREE.CanvasTexture(drawFallbackCanvas(slot, themeId));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    created.push(tex);
    return tex;
  }

  async function applyTheme(themeId) {
    const my = ++activeToken;
    const isMoody = themeId === 'dark' || themeId === 'cyberpunk' || themeId === 'halloween';
    await Promise.all(
      DISPLAY_SLOTS.map(async ({ slot, mat: matName, screen }) => {
        const mat = matMap.get(matName);
        if (!mat) return;
        const tex = await loadSlotTexture(slot, themeId);
        if (my !== activeToken) return;
        mat.map = tex;
        if (screen) {
          mat.emissiveMap = tex;
          mat.emissive.setHex(0xffffff);
          mat.emissiveIntensity = isMoody ? 0.58 : 0.35;
        }
        mat.needsUpdate = true;
      })
    );
  }

  return {
    applyTheme,
    dispose() {
      activeToken++;
      created.forEach((t) => t.dispose());
      created.length = 0;
      cache.clear();
    }
  };
}
