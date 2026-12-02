// User colour customisation. Saved per theme in localStorage and applied as CSS variables on <html>,
// so it works over every theme. app.html re-applies the saved values before first paint.

export const customState = $state({ v: 0 });

/* ---------- colour maths ---------- */
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
}
export const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
export function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
}
export const hsvToHex = (h, s, v) => rgbToHex(...hsvToRgb(h, s, v));
export const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r}, ${g}, ${b}, ${a})`; };
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export function contrast(a, b) {
  const la = lum(hexToRgb(a)), lb = lum(hexToRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
export function blend(fg, a, bg) {
  const f = hexToRgb(fg), b = hexToRgb(bg);
  return rgbToHex(...f.map((v, i) => v * a + b[i] * (1 - a)));
}
/** Parses '#rrggbb', 'rgb()' or 'rgba()' into { hex, a }. */
export function parseColor(str) {
  str = (str || '').trim();
  if (str.startsWith('#')) return { hex: rgbToHex(...hexToRgb(str)), a: 1 };
  const m = str.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',').map((x) => parseFloat(x));
    return { hex: rgbToHex(p[0], p[1], p[2]), a: p[3] ?? 1 };
  }
  return null;
}
function shade(hex, dv) {
  const [h, s, v] = rgbToHsv(...hexToRgb(hex));
  return hsvToHex(h, s, Math.max(0, Math.min(1, v + dv)));
}

/* ---------- what each picker target changes ---------- */
export const TARGETS = [
  { id: 'text', label: 'Text', vars: (c) => ({ '--ink': c }), read: '--ink' },
  { id: 'soft', label: 'Secondary text', vars: (c) => ({ '--soft': c }), read: '--soft' },
  { id: 'accent', label: 'Buttons and highlights', vars: (c) => ({ '--accent': c, '--accent-glass': rgba(c, 0.94), '--accent-soft': rgba(c, 0.18) }), read: '--accent' },
  { id: 'btntext', label: 'Button text', vars: (c) => ({ '--accent-ink': c }), read: '--accent-ink' },
  { id: 'hilite', label: 'Highlight text', vars: (c) => ({ '--accent-text': c }), read: '--accent-text' },
  { id: 'panels', label: 'Panels and containers', alpha: true, vars: (c, a) => ({ '--glass': rgba(c, a), '--glass-solid': rgba(c, Math.min(0.95, a + 0.5)), '--dock': rgba(c, 0.92) }), read: '--glass' },
  { id: 'bg', label: 'Background', vars: (c) => ({ '--screen': `linear-gradient(172deg, ${shade(c, 0.05)} 0%, ${shade(c, 0.16)} 18%, ${c} 46%, ${shade(c, -0.12)} 100%)` }), read: null },
  { id: 'frame', label: 'Page frame', vars: (c) => ({ '--bg': c }), read: '--bg' },
  { id: 'lines', label: 'Lines and borders', alpha: true, vars: (c, a) => ({ '--line': rgba(c, a) }), read: '--line' }
];
const ALL_VARS = [...new Set(TARGETS.flatMap((t) => Object.keys(t.vars('#000000', 0.5))))];

/* ---------- storage ---------- */
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export const getMeta = (themeId) => read('colorsMeta')[themeId] || {};

export function applyCustomColors(themeId) {
  const de = document.documentElement;
  ALL_VARS.forEach((v) => de.style.removeProperty(v));
  const o = read('colors')[themeId];
  if (o) for (const k in o) de.style.setProperty(k, o[k]);
  customState.v++;
}

export function setTarget(themeId, targetId, hex, a = 1) {
  const t = TARGETS.find((x) => x.id === targetId);
  const vars = t.vars(hex, a);
  const colors = read('colors');
  colors[themeId] = { ...(colors[themeId] || {}), ...vars };
  write('colors', colors);
  const meta = read('colorsMeta');
  meta[themeId] = { ...(meta[themeId] || {}), [targetId]: { hex, a } };
  write('colorsMeta', meta);
  for (const k in vars) document.documentElement.style.setProperty(k, vars[k]);
  customState.v++;
}

export function resetTarget(themeId, targetId) {
  const t = TARGETS.find((x) => x.id === targetId);
  const colors = read('colors');
  const meta = read('colorsMeta');
  Object.keys(t.vars('#000000', 0.5)).forEach((k) => {
    if (colors[themeId]) delete colors[themeId][k];
    document.documentElement.style.removeProperty(k);
  });
  if (meta[themeId]) delete meta[themeId][targetId];
  write('colors', colors);
  write('colorsMeta', meta);
  customState.v++;
}

export function resetTheme(themeId) {
  const colors = read('colors');
  const meta = read('colorsMeta');
  delete colors[themeId];
  delete meta[themeId];
  write('colors', colors);
  write('colorsMeta', meta);
  ALL_VARS.forEach((v) => document.documentElement.style.removeProperty(v));
  customState.v++;
}
