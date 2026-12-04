// Exit transitions for the 3D room: one per theme.
//   playExit(themeId, { snapshot(), close() })   the room is destroyed in the theme's way, then the page returns
// Everything is drawn with a 2D canvas, small DOM layers and the Web Animations API, so it needs no libraries.
import { themeById } from './themes.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = { in: (t) => t * t * t, out: (t) => 1 - Math.pow(1 - t, 3), io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) };
const done = (a) => a.finished.catch(() => {});
const coarse = () => matchMedia('(pointer: coarse)').matches;
const pageEls = () => [...document.querySelectorAll('.frame, .dock, .switcher, .studio, .music, .totop')];
const worldEl = () => document.querySelector('.world');
const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c6f432';
const cancelProgrammatic = (els) => els.forEach((el) => el.getAnimations().forEach((a) => { if (!a.animationName) a.cancel(); }));

function layer(css = {}) {
  const el = document.createElement('div');
  el.dataset.fx = '1';
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, { position: 'fixed', inset: '0', zIndex: '1000', pointerEvents: 'none', ...css });
  document.body.appendChild(el);
  return el;
}
function canvasLayer() {
  const c = document.createElement('canvas');
  c.dataset.fx = '1';
  c.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(innerWidth * dpr);
  c.height = Math.round(innerHeight * dpr);
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '1000', pointerEvents: 'none' });
  document.body.appendChild(c);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  return { c, g };
}
/** Runs fn(t 0..1, seconds, dt) every frame for ms milliseconds. */
function run(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    let last = t0;
    const tick = (now) => {
      const e = now - t0;
      fn(ms ? Math.min(1, e / ms) : 1, e / 1000, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (e < ms) requestAnimationFrame(tick);
      else res();
    };
    requestAnimationFrame(tick);
  });
}
const reset = (els, props = ['transform', 'filter', 'clipPath', 'opacity', 'visibility', 'transformOrigin', 'boxShadow']) => els.forEach((e) => props.forEach((p) => (e.style[p] = '')));
function rgbOf(s) {
  s = (s || '').trim();
  if (s[0] === '#') {
    const h = s.slice(1);
    const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
    return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
  }
  const m = s.match(/[\d.]+/g);
  return m ? [+m[0], +m[1], +m[2]] : [20, 20, 30];
}
const css = (rgb, a = 1) => `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${a})`;

/* ---------- colour sampling: the real page, and a snapshot of the 3D room ---------- */
function samplePage(cols, rows, cell, fallback) {
  const cache = new Map();
  const styleOf = (el) => {
    let v = cache.get(el);
    if (!v) {
      const cs = getComputedStyle(el);
      v = { bg: cs.backgroundColor, color: cs.color, text: el.childElementCount === 0 && el.textContent.trim().length > 0 };
      cache.set(el, v);
    }
    return v;
  };
  const bgOf = (el) => {
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const b = styleOf(e).bg;
      if (b && b !== 'transparent' && !/,\s*0\)$/.test(b)) return b;
    }
    return fallback;
  };
  const out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const els = document.elementsFromPoint((c + 0.5) * cell, (r + 0.5) * cell);
      const el = els.find((n) => !n.closest('[data-fx], .world') && n !== document.documentElement && n !== document.body && n.tagName !== 'CANVAS');
      let col = fallback;
      if (el) {
        const s = styleOf(el);
        col = s.text && Math.random() < 0.4 ? s.color : bgOf(el);
      }
      const rgb = rgbOf(col);
      const shadeY = 1 - (r / rows) * 0.25; // the page background is a gradient; darken toward the bottom
      out.push(rgb.map((v) => v * shadeY));
    }
  }
  return out;
}
function sampleCanvas(cv, cols, rows, cell, fallback) {
  if (!cv || !cv.width || !cv.height) return Array.from({ length: cols * rows }, () => rgbOf(fallback));
  const data = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  const sx = cv.width / innerWidth, sy = cv.height / innerHeight;
  const out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = Math.min(cv.width - 1, Math.round((c + 0.5) * cell * sx));
      const y = Math.min(cv.height - 1, Math.round((r + 0.5) * cell * sy));
      const i = (y * cv.width + x) * 4;
      out.push([data[i], data[i + 1], data[i + 2]]);
    }
  }
  return out;
}

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function cubes(g, parts) {
  for (const p of parts) {
    const s = p.s;
    g.fillStyle = css(p.rgb);
    g.fillRect(p.x, p.y, s, s);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(p.x, p.y, s, s * 0.22);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(p.x, p.y + s * 0.78, s, s * 0.22);
  }
}

/* ======================================================================= PIXEL */
async function pixelExit(T, id, h) {
  const W = innerWidth, H = innerHeight;
  const cell = Math.max(10, Math.ceil(Math.sqrt((W * H) / (coarse() ? 800 : 1500))));
  const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  const snap = h.snapshot();
  const from = sampleCanvas(snap, cols, rows, cell, T.fxColor);
  const to = samplePage(cols, rows, cell, T.chrome);
  const order = shuffle([...to.keys()]);
  const parts = from.map((rgb, i) => {
    const t = order[i];
    return { x: (i % cols) * cell, y: Math.floor(i / cols) * cell, s: cell, rgb, x0: (i % cols) * cell, y0: Math.floor(i / cols) * cell, tx: (t % cols) * cell, ty: Math.floor(t / cols) * cell, trgb: to[t], rgb0: rgb, delay: Math.random() * 0.45, spin: Math.random() * 6 };
  });
  const { c, g } = canvasLayer();
  const w = worldEl();
  let hidden = false;
  await run(1700, (t, e) => {
    if (!hidden) { hidden = true; if (w) w.style.visibility = 'hidden'; }
    g.fillStyle = css(rgbOf(T.fxColor));
    g.fillRect(0, 0, W, H);
    for (const p of parts) {
      const pop = clamp01((e - 0.15 - p.delay * 0.4) / 0.45);
      const k = ease.io(clamp01((e - 0.55 - p.delay) / 0.85));
      p.x = lerp(p.x0, p.tx, k);
      p.y = lerp(p.y0, p.ty, k) - Math.sin(pop * Math.PI) * 38 - Math.sin(k * Math.PI) * 120;
      p.rgb = [lerp(p.rgb0[0], p.trgb[0], k), lerp(p.rgb0[1], p.trgb[1], k), lerp(p.rgb0[2], p.trgb[2], k)];
      p.s = cell * (1 + Math.sin(pop * Math.PI) * 0.25);
    }
    cubes(g, parts);
  });
  await h.close();
  const page = pageEls();
  const anims = page.map((el) => done(el.animate([{ filter: 'blur(5px)' }, { filter: 'none' }], { duration: 500 })));
  await Promise.all([done(c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' })), ...anims]);
  c.remove();
}

/* ======================================================================= SNOW (christmas) */
function makeFlakes(max) {
  const f = [];
  const spawn = () => ({ x: Math.random() * innerWidth, y: -10, r: 1.5 + Math.random() * 3.5, vy: 80 + Math.random() * 180, sw: Math.random() * 6, a: 0.6 + Math.random() * 0.4 });
  return {
    step(g, dt, time, want, wind = 0) {
      while (f.length < Math.min(max, want)) f.push(spawn());
      for (let i = f.length - 1; i >= 0; i--) {
        const p = f[i];
        p.y += p.vy * dt * (1 + wind * 0.3);
        p.x += Math.sin(time * 2 + p.sw) * 30 * dt + wind * 260 * dt;
        if (p.y > innerHeight + 10 || p.x > innerWidth + 20) { if (f.length > want) f.splice(i, 1); else Object.assign(p, spawn()); }
        g.globalAlpha = p.a;
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(p.x, p.y, p.r, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  };
}
async function xmasExit(T, id, h) {
  const { c, g } = canvasLayer();
  const flakes = makeFlakes(900);
  const white = layer({ background: '#eef6ff', opacity: '0', zIndex: '999' });
  const w = worldEl();
  await run(1200, (t, e, dt) => { // a blizzard builds until the room is a whiteout
    g.clearRect(0, 0, innerWidth, innerHeight);
    flakes.step(g, dt, e, 60 + t * 840, 3 + t * 3);
    white.style.opacity = String(ease.in(t) * 0.97);
    if (w) w.style.transform = `translate(${Math.sin(e * 38) * t * 4}px, ${Math.cos(e * 31) * t * 3}px)`;
  });
  await h.close();
  const page = pageEls();
  page.forEach((el) => el.animate([{ transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 1300, easing: 'ease-out' }));
  await run(1400, (t, e, dt) => { // the storm passes
    g.clearRect(0, 0, innerWidth, innerHeight);
    flakes.step(g, dt, e, 900 * (1 - t), 4 * (1 - t));
    white.style.opacity = String(0.97 * (1 - ease.out(t)));
  });
  c.remove();
  white.remove();
}

/* ======================================================================= CYBERPUNK */
async function cyberExit(T, id, h) {
  const w = worldEl();
  const label = layer({ display: 'grid', placeItems: 'center', fontFamily: "'Chakra Petch', monospace", fontWeight: '700', fontSize: 'clamp(1rem,4.5vw,2rem)', letterSpacing: '0.12em', color: '#f5f21b', textShadow: '2px 0 #ff2bd6, -2px 0 #1de9ff', background: '#07040f', opacity: '0' });
  label.textContent = '> LINK SEVERED';
  let lastTick = -1;
  await run(500, (t, e) => { // the room destabilises
    const tick = Math.floor(e * 16);
    if (tick !== lastTick && w) {
      lastTick = tick;
      w.style.transform = `translate(${(Math.random() - 0.5) * 28 * t}px, 0) skewX(${(Math.random() - 0.5) * 10 * t}deg)`;
      w.style.filter = `hue-rotate(${Math.random() * 160 * t}deg) drop-shadow(${6 * t}px 0 #ff2bd6) drop-shadow(${-6 * t}px 0 #1de9ff)`;
    }
  });
  if (w) await done(w.animate([{ transform: 'scale(1,1)', filter: 'brightness(1)' }, { transform: 'scale(1,0.008)', filter: 'brightness(4)', offset: 0.6 }, { transform: 'scale(0,0.008)', filter: 'brightness(8)' }], { duration: 500, easing: 'ease-in', fill: 'forwards' }));
  label.style.opacity = '1';
  await wait(450);
  await h.close();
  const page = pageEls();
  const anims = page.map((el) => done(el.animate([{ clipPath: 'inset(0 0 100% 0)', opacity: 0.3 }, { clipPath: 'inset(0 0 60% 0)', opacity: 1 }, { clipPath: 'inset(0 0 30% 0)', opacity: 0.5 }, { clipPath: 'inset(0 0 0 0)', opacity: 1 }], { duration: 650, easing: 'steps(6)' })));
  await Promise.all([done(label.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 200, fill: 'forwards' })), ...anims]);
  label.remove();
}

/* ======================================================================= HALLOWEEN */
const BAT = '<svg viewBox="0 0 64 32" width="100%" height="100%"><path fill="#0a0612" d="M32 8c3 0 4 4 6 4 5-6 14-8 26-6-6 4-7 9-5 14-4-3-8-3-11 1-2-3-5-3-7 1-1-3-3-5-9-5s-8 2-9 5c-2-4-5-4-7-1-3-4-7-4-11-1 2-5 1-10-5-14 12-2 21 0 26 6 2 0 3-4 6-4z"/></svg>';
function bat(size, from, to, ms, delay) {
  const b = document.createElement('div');
  b.innerHTML = BAT;
  Object.assign(b.style, { position: 'fixed', left: '0', top: '0', width: size + 'px', height: size / 2 + 'px', zIndex: '1001', pointerEvents: 'none' });
  b.dataset.fx = '1';
  document.body.appendChild(b);
  const a = b.animate([{ transform: `translate(${from[0]}px,${from[1]}px) scale(${from[2]}) scaleY(1)` }, { transform: `translate(${(from[0] + to[0]) / 2}px,${(from[1] + to[1]) / 2 - 40}px) scale(${(from[2] + to[2]) / 2}) scaleY(.5)` }, { transform: `translate(${to[0]}px,${to[1]}px) scale(${to[2]}) scaleY(1)` }], { duration: ms, delay, easing: 'ease-in-out', fill: 'both' });
  a.finished.finally(() => b.remove());
  return a;
}
async function halloweenExit(T, id, h) {
  const W = innerWidth, H = innerHeight;
  const dark = layer({ background: 'radial-gradient(circle, rgba(60,20,90,.9), #07040f 75%)', opacity: '0', zIndex: '999' });
  dark.animate([{ opacity: 0 }, { opacity: 0.95 }], { duration: 800, fill: 'forwards' });
  // the swarm bursts out of the middle and swallows the room
  for (let i = 0; i < 34; i++) { const a = Math.random() * 6.283, r = 200 + Math.random() * Math.max(W, H); bat(60 + Math.random() * 90, [W / 2, H / 2, 0.2], [W / 2 + Math.cos(a) * r * 0.5, H / 2 + Math.sin(a) * r * 0.5, 1.6], 800 + Math.random() * 400, Math.random() * 250); }
  await wait(900);
  await h.close();
  const page = pageEls();
  const anims = page.map((el) => done(el.animate([{ transform: 'scale(1.06)', filter: 'brightness(.6)' }, { transform: 'none', filter: 'none' }], { duration: 900, easing: 'ease-out' })));
  for (let i = 0; i < 24; i++) { const a = Math.random() * 6.283; bat(50 + Math.random() * 70, [W / 2 + (Math.random() - 0.5) * 200, H / 2, 1.4], [W / 2 + Math.cos(a) * W, H / 2 + Math.sin(a) * H, 2.4], 800 + Math.random() * 400, Math.random() * 200); }
  await Promise.all([done(dark.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 800, fill: 'forwards' })), ...anims]);
  dark.remove();
}

/* ======================================================================= DARK (horizon sweep & zoom-out) */
async function darkExit(T, id, h) {
  const w = worldEl();
  const veil = layer({ background: '#0b111c', opacity: '0', zIndex: '999' });
  const horizon = layer({ top: '50%', bottom: 'auto', height: '2px', background: accent(), boxShadow: `0 0 28px 6px ${accent()}`, transform: 'scaleX(0)', zIndex: '1000' });
  const out = [];
  if (w) out.push(done(w.animate([{ transform: 'scale(1)', filter: 'blur(0px)' }, { transform: 'scale(0.88)', filter: 'blur(10px)' }], { duration: 600, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })));
  out.push(done(veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 550, easing: 'ease-in', fill: 'forwards' })));
  out.push(done(horizon.animate([{ transform: 'scaleX(0)', opacity: 0.4 }, { transform: 'scaleX(1)', opacity: 1 }], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' })));
  await Promise.all(out);
  await h.close();
  const page = pageEls();
  const anims = page.map((el) => done(el.animate([{ transform: 'scale(0.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' })));
  await Promise.all([
    done(veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 550, easing: 'ease-out', fill: 'forwards' })),
    done(horizon.animate([{ transform: 'scaleX(1)', opacity: 1 }, { transform: 'scaleX(1.1)', opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' })),
    ...anims
  ]);
  veil.remove();
  horizon.remove();
}

/* ======================================================================= LIGHT (page flip / doors) */
async function lightExit(T, id, h) {
  const mk = (side) => {
    const d = layer({ background: 'repeating-linear-gradient(90deg, #e6edf7 0 38px, #d3deee 38px 40px)', width: '50.5%', boxShadow: '0 0 40px rgba(0,0,0,.25)' });
    d.style.inset = '0 auto 0 auto';
    d.style.top = '0'; d.style.bottom = '0';
    if (side === 'l') d.style.left = '0'; else d.style.right = '0';
    const handle = document.createElement('div');
    Object.assign(handle.style, { position: 'absolute', top: '48%', [side === 'l' ? 'right' : 'left']: '18px', width: '14px', height: '70px', borderRadius: '8px', background: accent(), boxShadow: '0 0 0 3px rgba(0,0,0,.15)' });
    d.appendChild(handle);
    d.style.transform = `translateX(${side === 'l' ? '-100%' : '100%'})`;
    return d;
  };
  const L = mk('l'), R = mk('r');
  const close = { duration: 700, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' };
  await Promise.all([done(L.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], close)), done(R.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], close))]);
  await h.close();
  await wait(150);
  const open = { duration: 800, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' };
  const anims = pageEls().map((el) => done(el.animate([{ transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 800, easing: 'ease-out' })));
  await Promise.all([done(L.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], open)), done(R.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], open)), ...anims]);
  L.remove();
  R.remove();
}

const EXIT = { pixel: pixelExit, christmas: xmasExit, cyberpunk: cyberExit, halloween: halloweenExit, dark: darkExit, light: lightExit };

export async function playExit(id, h) {
  const T = themeById(id);
  try {
    await (EXIT[T.id] || darkExit)(T, T.id, h);
  } catch (e) {
    console.warn('exit transition failed', e);
    await h.close();
  } finally {
    document.querySelectorAll('[data-fx]').forEach((n) => n.remove());
    const page = pageEls();
    cancelProgrammatic(page);
    reset(page);
    const w = worldEl();
    if (w) {
      cancelProgrammatic([w]);
      reset([w]);
    }
  }
}
