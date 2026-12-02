// One switch transition per theme. Each runs over the page, swaps the theme at its midpoint, then clears.
// Built with the Web Animations API so there is no extra CSS to keep in sync.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const done = (anim) => anim.finished.catch(() => {});

function overlay(color) {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, { position: 'fixed', inset: '0', zIndex: '1000', pointerEvents: 'none', background: color, overflow: 'hidden' });
  document.body.appendChild(el);
  return el;
}

async function circle(T, origin, swap) {
  const el = overlay(T.fxColor);
  const at = `${origin.x}px ${origin.y}px`;
  await done(el.animate([{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(150vmax at ${at})` }], { duration: 650, easing: 'cubic-bezier(.6,.05,.3,1)', fill: 'forwards' }));
  swap();
  await wait(60);
  await done(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }));
  el.remove();
}

async function scan(T, origin, swap) {
  const el = overlay(T.fxColor);
  el.style.backgroundImage = 'repeating-linear-gradient(0deg, rgba(217,100,92,.16) 0 1px, transparent 1px 4px)';
  const line = document.createElement('div');
  Object.assign(line.style, { position: 'absolute', left: '0', right: '0', height: '3px', background: T.fxAccent || '#7fe3e8', boxShadow: `0 0 24px 6px ${T.fxAccent || '#7fe3e8'}` });
  el.appendChild(line);
  line.animate([{ top: '0%' }, { top: '100%' }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
  // glitchy jitter while the veil wipes down
  el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 520, easing: 'steps(4)' });
  await done(el.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 520, easing: 'ease-in', fill: 'forwards' }));
  swap();
  line.animate([{ top: '0%' }, { top: '100%' }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
  await done(el.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }], { duration: 520, easing: 'ease-out', fill: 'forwards' }));
  el.remove();
}

async function pixel(T, origin, swap) {
  const el = overlay('transparent');
  const cols = 10;
  const size = Math.ceil(window.innerWidth / cols);
  const rows = Math.ceil(window.innerHeight / size);
  const colors = [T.fxColor, '#ffd93d', '#ff4d8d', '#6bff6b', '#1a1033'];
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const d = document.createElement('div');
      Object.assign(d.style, { position: 'absolute', left: c * size + 'px', top: r * size + 'px', width: size + 'px', height: size + 'px', background: colors[(r * 3 + c * 7) % colors.length], opacity: '0' });
      el.appendChild(d);
      cells.push(d);
    }
  }
  // blocks snap on at random moments (no easing), the theme swaps, then they snap off
  cells.forEach((d) => d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: Math.random() * 450, fill: 'forwards', easing: 'steps(1)' }));
  await wait(520);
  swap();
  await wait(80);
  await Promise.all(cells.map((d) => done(d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: Math.random() * 450, fill: 'forwards', easing: 'steps(1)' }))));
  el.remove();
}

async function snow(T, origin, swap) {
  const el = overlay('transparent');
  const curtain = document.createElement('div');
  Object.assign(curtain.style, { position: 'absolute', inset: '0', background: T.fxColor });
  const edge = document.createElement('div');
  Object.assign(edge.style, { position: 'absolute', left: '0', right: '0', top: '100%', height: '22px', background: 'radial-gradient(circle at 14px 0, #fff 13px, transparent 14px) 0 0 / 28px 22px repeat-x' });
  curtain.appendChild(edge);
  el.appendChild(curtain);
  for (let i = 0; i < 70; i++) {
    const f = document.createElement('div');
    const s = 3 + Math.random() * 6;
    Object.assign(f.style, { position: 'absolute', left: Math.random() * 100 + '%', top: '-10px', width: s + 'px', height: s + 'px', borderRadius: '50%', background: '#fff', opacity: String(0.6 + Math.random() * 0.4) });
    el.appendChild(f);
    f.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${(Math.random() - 0.5) * 80}px, ${window.innerHeight + 30}px)` }], { duration: 900 + Math.random() * 700, delay: Math.random() * 300, fill: 'forwards', easing: 'linear' });
  }
  await done(curtain.animate([{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }], { duration: 620, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' }));
  swap();
  await wait(100);
  await done(curtain.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(105%)' }], { duration: 620, easing: 'ease-in', fill: 'forwards' }));
  el.remove();
}

async function fog(T, origin, swap) {
  const el = overlay('transparent');
  const mist = document.createElement('div');
  Object.assign(mist.style, { position: 'absolute', inset: '-20%', background: 'radial-gradient(circle at 50% 55%, rgba(60,20,90,.95), rgba(8,4,14,.98) 70%)', opacity: '0' });
  el.appendChild(mist);
  const flash = document.createElement('div');
  Object.assign(flash.style, { position: 'absolute', inset: '0', background: '#fff', opacity: '0' });
  el.appendChild(flash);
  const bat = `<svg viewBox="0 0 64 32" width="56" height="28"><path fill="#0a0612" d="M32 8c3 0 4 4 6 4 5-6 14-8 26-6-6 4-7 9-5 14-4-3-8-3-11 1-2-3-5-3-7 1-1-3-3-5-9-5s-8 2-9 5c-2-4-5-4-7-1-3-4-7-4-11-1 2-5 1-10-5-14 12-2 21 0 26 6 2 0 3-4 6-4z"/></svg>`;
  for (let i = 0; i < 6; i++) {
    const b = document.createElement('div');
    b.innerHTML = bat;
    Object.assign(b.style, { position: 'absolute', left: '-80px', top: 10 + Math.random() * 75 + '%' });
    el.appendChild(b);
    b.animate([{ transform: 'translate(0,0) scaleY(1)' }, { transform: `translate(${window.innerWidth + 160}px, ${(Math.random() - 0.5) * 140}px) scaleY(.7)` }], { duration: 900 + Math.random() * 500, delay: Math.random() * 350, fill: 'forwards', easing: 'ease-in-out' });
  }
  flash.animate([{ opacity: 0 }, { opacity: 0.85 }, { opacity: 0 }, { opacity: 0.6 }, { opacity: 0 }], { duration: 520, delay: 160, easing: 'steps(1)' });
  await done(mist.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 560, fill: 'forwards' }));
  swap();
  await wait(120);
  await done(mist.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, fill: 'forwards' }));
  el.remove();
}

const FX = { circle, scan, pixel, snow, fog };

export async function runFx(T, origin, swap) {
  const fx = FX[T.fx] || circle;
  try {
    await fx(T, origin, swap);
  } catch {
    swap();
  }
}
