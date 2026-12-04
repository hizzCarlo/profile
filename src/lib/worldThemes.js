// Per-theme look of the 3D room: colours, lights, and the canvas-drawn textures
// (poster, blanket, floor, window view). Runs in the browser only.

export const WORLD_THEMES = {
  dark: { wall: '#3a4a66', trim: '#2a3550', floor: 'wood', floorBase: '#5b4636', ambient: [0x9fb2d6, 0.8], lamp: [0xffc98a, 1.3], key: [0xaabfff, 0.55], accent: 0xc6f432, shirt: 0x2f6bd0, sky: 'night', blanket: 'stripes', poster: 'night', decor: 'plant', rug: '#26334a' },
  light: { wall: '#e8eef7', trim: '#c4d0e2', floor: 'wood', floorBase: '#c9a27a', ambient: [0xffffff, 1.0], lamp: [0xfff2d0, 0.6], key: [0xffffff, 0.8], accent: 0x4f7a00, shirt: 0x2f6bd0, sky: 'day', blanket: 'stripes', poster: 'day', decor: 'plant', rug: '#c6d4ea' },
  cyberpunk: { wall: '#1a0b33', trim: '#ff2bd6', floor: 'grid', floorBase: '#0d0826', ambient: [0xb06bff, 0.6], lamp: [0x1de9ff, 1.7], key: [0xff2bd6, 0.6], accent: 0xf5f21b, shirt: 0xf5f21b, sky: 'neon', blanket: 'grid', poster: 'cyber', decor: 'neon', rug: '#2a0e52' },
  pixel: { wall: '#3a2470', trim: '#ffd93d', floor: 'checker', floorBase: '#2d1b5c', ambient: [0xffffff, 0.9], lamp: [0xffffff, 0.7], key: [0xffffff, 0.6], accent: 0xffd93d, shirt: 0xff4d8d, sky: 'pixel', blanket: 'checker', poster: 'pixel', decor: 'voxel', rug: '#4a2f8c' },
  christmas: { wall: '#1b5a38', trim: '#b3162a', floor: 'wood', floorBase: '#7a5232', ambient: [0xfff1d6, 0.85], lamp: [0xffd27a, 1.4], key: [0xfff3c4, 0.6], accent: 0xffd166, shirt: 0xd62839, sky: 'snow', blanket: 'plaid', poster: 'xmas', decor: 'tree', rug: '#b3162a' },
  halloween: { wall: '#2a1245', trim: '#ff7a00', floor: 'wood', floorBase: '#2b1d26', ambient: [0x9a7bd8, 0.65], lamp: [0xff9a3c, 1.6], key: [0xffa04d, 0.5], accent: 0xff7a00, shirt: 0xff7a00, sky: 'moon', blanket: 'web', poster: 'spooky', decor: 'pumpkins', rug: '#3a1a55' }
};

const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function stars(g, w, h, n, seed, color = '#fff', size = 2) {
  const r = rnd(seed);
  g.fillStyle = color;
  for (let i = 0; i < n; i++) g.fillRect(r() * w, r() * h, size, size);
}

export function drawPoster(kind) {
  const [c, g] = mk(512, 340);
  const text = (t, x, y, size, color, font = 'system-ui, sans-serif', align = 'center') => {
    g.fillStyle = color;
    g.font = `800 ${size}px ${font}`;
    g.textAlign = align;
    g.fillText(t, x, y);
  };
  if (kind === 'night') {
    const grd = g.createLinearGradient(0, 0, 0, 340);
    grd.addColorStop(0, '#0b1226'); grd.addColorStop(1, '#2b3a5c');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 340);
    stars(g, 512, 250, 60, 3);
    g.fillStyle = '#f4f1d0'; g.beginPath(); g.arc(380, 90, 42, 0, 7); g.fill();
    g.fillStyle = '#0b1226'; g.beginPath(); g.arc(398, 80, 38, 0, 7); g.fill();
    g.fillStyle = '#c6f432'; g.fillRect(0, 290, 512, 50);
    text('HIZOLA', 160, 200, 64, '#f4f7fb');
  } else if (kind === 'day') {
    const grd = g.createLinearGradient(0, 0, 0, 340);
    grd.addColorStop(0, '#9ed0ff'); grd.addColorStop(1, '#fff0c8');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 340);
    g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(390, 100, 48, 0, 7); g.fill();
    g.fillStyle = '#6fa84a'; g.beginPath(); g.moveTo(0, 340); g.lineTo(150, 210); g.lineTo(300, 340); g.fill();
    g.fillStyle = '#4f7a00'; g.beginPath(); g.moveTo(200, 340); g.lineTo(380, 190); g.lineTo(512, 340); g.fill();
    text('HIZOLA', 150, 120, 64, '#0f1722');
  } else if (kind === 'cyber') {
    const grd = g.createLinearGradient(0, 0, 0, 340);
    grd.addColorStop(0, '#2a0e52'); grd.addColorStop(0.7, '#ff2bd6'); grd.addColorStop(1, '#0d0826');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 340);
    const r = rnd(21);
    for (let i = 0; i < 18; i++) { const w = 20 + r() * 34, h = 60 + r() * 170; g.fillStyle = '#0d0826'; g.fillRect(i * 29, 340 - h, w, h); g.fillStyle = i % 2 ? '#1de9ff' : '#ff2bd6'; for (let k = 0; k < 6; k++) g.fillRect(i * 29 + 4 + (k % 2) * 10, 340 - h + 12 + k * 18, 5, 8); }
    g.fillStyle = '#f5f21b'; g.beginPath(); g.moveTo(40, 120); g.lineTo(470, 80); g.lineTo(462, 140); g.lineTo(34, 178); g.fill();
    text('NIGHT CITY', 256, 142, 46, '#0d0826', "'Chakra Petch', system-ui, sans-serif");
    g.fillStyle = '#f5f21b';
    for (let i = 0; i < 9; i++) { g.save(); g.translate(40 + i * 14, 200); g.rotate(0.45); g.fillRect(0, 0, 5, 26); g.restore(); }
  } else if (kind === 'pixel') {
    g.fillStyle = '#1a1033'; g.fillRect(0, 0, 512, 340);
    stars(g, 512, 340, 40, 5, '#fff8e7', 4);
    const A = ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'];
    g.fillStyle = '#7dff6a';
    A.forEach((row, r) => [...row].forEach((ch, cc) => ch === '1' && g.fillRect(150 + cc * 20, 50 + r * 20, 20, 20)));
    text('PLAYER 1', 256, 300, 28, '#ffd93d', "'Press Start 2P', monospace");
  } else if (kind === 'xmas') {
    g.fillStyle = '#0e3a25'; g.fillRect(0, 0, 512, 340);
    g.fillStyle = '#2bbd68';
    [[256, 40, 80], [256, 100, 105], [256, 170, 130]].forEach(([x, y, w]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - w, y + 90); g.lineTo(x + w, y + 90); g.fill(); });
    g.fillStyle = '#ffd166'; g.beginPath(); g.arc(256, 36, 14, 0, 7); g.fill();
    ['#e63946', '#4cc9f0', '#ffd166', '#f72585'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(210 + i * 30, 120 + (i % 2) * 70, 8, 0, 7); g.fill(); });
    stars(g, 512, 340, 40, 9, '#fff', 4);
    text('MERRY CODING', 256, 322, 34, '#fff', "'Mountains of Christmas', serif");
  } else {
    const grd = g.createLinearGradient(0, 0, 0, 340);
    grd.addColorStop(0, '#2e1450'); grd.addColorStop(1, '#0e0818');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 340);
    g.fillStyle = '#fff1c9'; g.beginPath(); g.arc(120, 90, 46, 0, 7); g.fill();
    g.fillStyle = '#ff7a1a'; g.beginPath(); g.ellipse(330, 220, 90, 70, 0, 0, 7); g.fill();
    g.fillStyle = '#1a0a05';
    g.beginPath(); g.moveTo(290, 190); g.lineTo(320, 190); g.lineTo(305, 165); g.fill();
    g.beginPath(); g.moveTo(340, 190); g.lineTo(370, 190); g.lineTo(355, 165); g.fill();
    g.beginPath(); g.moveTo(290, 235); g.lineTo(310, 255); g.lineTo(330, 235); g.lineTo(350, 255); g.lineTo(370, 235); g.lineTo(350, 270); g.lineTo(310, 270); g.fill();
    g.fillStyle = '#3a1c5c';
    [[80, 220], [190, 150], [440, 100]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 30, y - 14); g.lineTo(x - 16, y + 2); g.lineTo(x, y + 8); g.lineTo(x + 16, y + 2); g.lineTo(x + 30, y - 14); g.fill(); });
    text('BOO!', 256, 70, 60, '#ff9a3c', "'Creepster', system-ui, sans-serif");
  }
  return c;
}

export function drawBlanket(kind, hexA, hexB) {
  const [c, g] = mk(256, 256);
  if (kind === 'stripes') {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? hexA : hexB; g.fillRect(0, i * 32, 256, 32); }
  } else if (kind === 'grid') {
    g.fillStyle = '#0d0826'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#ff2bd6'; g.lineWidth = 3;
    for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    g.fillStyle = '#1de9ff'; g.fillRect(96, 96, 64, 64);
  } else if (kind === 'checker') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#ff4d8d' : '#ffd93d'; g.fillRect(x * 32, y * 32, 32, 32); }
  } else if (kind === 'plaid') {
    g.fillStyle = '#b3162a'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(20,90,50,.85)';
    for (let i = 0; i < 256; i += 64) { g.fillRect(i, 0, 28, 256); g.fillRect(0, i, 256, 28); }
    g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 14; i < 256; i += 64) { g.fillRect(i, 0, 3, 256); g.fillRect(0, i, 256, 3); }
  } else {
    g.fillStyle = '#ff7a00'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#1a0a05'; g.lineWidth = 3;
    for (let r = 30; r <= 180; r += 50) { g.beginPath(); g.arc(0, 0, r, 0, 1.6); g.stroke(); }
    for (let a = 0; a <= 1.6; a += 0.4) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 200, Math.sin(a) * 200); g.stroke(); }
    g.fillStyle = '#1a0a05'; for (let i = 0; i < 256; i += 64) g.fillRect(i, 0, 14, 256);
  }
  return c;
}

export function drawFloor(kind, base) {
  const [c, g] = mk(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  if (kind === 'wood') {
    for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + (i % 3) * 0.04})`; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, i * 32, 256, 2); g.fillRect((i * 83) % 256, i * 32, 2, 32); }
  } else if (kind === 'grid') {
    g.strokeStyle = '#ff2bd6'; g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  } else {
    g.fillStyle = '#4a2f8c';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64);
  }
  return c;
}

export function drawSky(kind) {
  const [c, g] = mk(128, 160);
  const grd = g.createLinearGradient(0, 0, 0, 160);
  const stops = {
    night: ['#0b1226', '#33466e'], day: ['#7fc0ff', '#d9efff'], neon: ['#1a0b33', '#8a1f7a'],
    pixel: ['#120a24', '#3a2470'], snow: ['#2a4a66', '#bcd4e6'], moon: ['#120a22', '#3a1c5c']
  }[kind] || ['#000', '#222'];
  grd.addColorStop(0, stops[0]); grd.addColorStop(1, stops[1]);
  g.fillStyle = grd; g.fillRect(0, 0, 128, 160);
  if (kind === 'night' || kind === 'pixel' || kind === 'moon') stars(g, 128, 120, 18, 11, '#fff', 2);
  if (kind === 'moon' || kind === 'night') { g.fillStyle = '#fff1c9'; g.beginPath(); g.arc(90, 40, 14, 0, 7); g.fill(); }
  if (kind === 'day') { g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(90, 40, 16, 0, 7); g.fill(); }
  if (kind === 'snow') stars(g, 128, 160, 40, 13, '#fff', 3);
  if (kind === 'neon') { g.fillStyle = '#1de9ff'; for (let i = 0; i < 8; i++) g.fillRect(8 + i * 15, 110 - ((i * 37) % 60), 9, 160); g.fillStyle = '#ff2bd6'; for (let i = 0; i < 6; i++) g.fillRect(14 + i * 20, 120 - ((i * 23) % 40), 7, 160); }
  return c;
}
