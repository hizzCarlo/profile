// Looping background music for the Christmas and Halloween themes.
// Browsers only allow sound after a tap or key press, so music starts after the first interaction.
// A file in static/audio/<theme>.mp3 is used if present; otherwise a small Web Audio tune plays.

export const musicState = $state({ available: false, playing: false, muted: false, waiting: false });

const TRACKS = { christmas: '/audio/christmas.mp3', halloween: '/audio/halloween.mp3', pixel: '/audio/pixel.mp3', cyberpunk: '/audio/cyberpunk.mp3' };
const VOLUME = 0.3;
let gesture = false;
let themeId = null;
let current = null; // { stop() }
let token = 0;

try { musicState.muted = localStorage.getItem('music') === 'off'; } catch {}

export function initMusic() {
  const first = () => {
    gesture = true;
    window.removeEventListener('pointerdown', first);
    window.removeEventListener('keydown', first);
    if (musicState.available && !musicState.muted && !musicState.playing) start();
  };
  window.addEventListener('pointerdown', first);
  window.addEventListener('keydown', first);
}

export function setMusicTheme(id) {
  themeId = id;
  const has = !!TRACKS[id];
  musicState.available = has;
  stop();
  if (!has) {
    musicState.waiting = false;
    return;
  }
  if (musicState.muted) return;
  if (gesture) start();
  else musicState.waiting = true;
}

export function toggleMusic() {
  if (musicState.playing) {
    musicState.muted = true;
    try { localStorage.setItem('music', 'off'); } catch {}
    stop();
  } else {
    musicState.muted = false;
    try { localStorage.setItem('music', 'on'); } catch {}
    gesture = true;
    start();
  }
}

function stop() {
  token++;
  if (current) current.stop();
  current = null;
  musicState.playing = false;
}

async function start() {
  if (!TRACKS[themeId] || current) return;
  const my = ++token;
  const id = themeId;
  musicState.waiting = false;
  let handle = null;
  try {
    const head = await fetch(TRACKS[id], { method: 'HEAD' });
    const type = head.headers.get('content-type') || '';
    if (head.ok && /audio|ogg|mpeg|octet/.test(type)) handle = await playFile(TRACKS[id]);
  } catch {}
  if (!handle && (id === 'christmas' || id === 'halloween')) handle = await playSynth(id); // pixel and cyberpunk play only their own file
  if (my !== token || !handle) {
    handle?.stop();
    return;
  }
  current = handle;
  musicState.playing = true;
}

function fade(set, from, to, ms, done) {
  const t0 = performance.now();
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    set(from + (to - from) * k);
    if (k < 1) requestAnimationFrame(tick);
    else done?.();
  };
  tick();
}

async function playFile(url) {
  const el = new Audio(url);
  el.loop = true;
  el.volume = 0;
  await el.play();
  fade((v) => (el.volume = v), 0, VOLUME, 800);
  return {
    stop() {
      fade((v) => (el.volume = Math.max(0, v)), el.volume, 0, 500, () => el.pause());
    }
  };
}

/* ---------- built-in tunes ---------- */
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
const N = { C3: 48, G2: 43, C4: 60, D4: 62, E4: 64, F4: 65, G4: 67 };

// "Jingle Bells" (1857, public domain): [midi, beats]
const CAROL = [
  [N.E4, 1], [N.E4, 1], [N.E4, 2], [N.E4, 1], [N.E4, 1], [N.E4, 2], [N.E4, 1], [N.G4, 1], [N.C4, 1.5], [N.D4, 0.5], [N.E4, 4],
  [N.F4, 1], [N.F4, 1], [N.F4, 1], [N.F4, 1], [N.F4, 1], [N.E4, 1], [N.E4, 1], [N.E4, 0.5], [N.E4, 0.5], [N.G4, 1], [N.G4, 1], [N.F4, 1], [N.D4, 1], [N.C4, 4]
];

// An original spooky loop in A minor (eighth notes, 0 = rest)
const A = 57;
const SPOOK = [A, A + 3, A + 7, A + 12, A + 11, A + 7, A + 3, A + 7, A + 8, A + 5, A, A + 5, A + 7, A + 11, A + 2, A + 7, A, A + 3, A + 7, A + 12, A + 14, A + 12, A + 7, A + 3, A + 8, 0, A + 11, 0, A + 7, A + 4, A + 3, 0];

async function playSynth(id) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  await ctx.resume();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  master.gain.linearRampToValueAtTime(VOLUME * 0.8, ctx.currentTime + 0.8);

  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const bell = (t, f, dur, vol = 0.5) => {
    [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(([m, g]) => {
      const o = ctx.createOscillator();
      const e = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * m;
      e.gain.setValueAtTime(0.0001, t);
      e.gain.exponentialRampToValueAtTime(vol * g, t + 0.01);
      e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(e).connect(master);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  };
  const tick = (t, vol = 0.12) => {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 7000;
    const e = ctx.createGain();
    e.gain.setValueAtTime(vol, t);
    e.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    s.connect(f).connect(e).connect(master);
    s.start(t);
    s.stop(t + 0.1);
  };
  const tone = (t, f, dur, type, vol, cutoff = 1200) => {
    const o = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const e = ctx.createGain();
    o.type = type;
    o.frequency.value = f;
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(vol, t + 0.03);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(e).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  };

  let timer = 0;
  let nextT = ctx.currentTime + 0.1;
  let i = 0;
  let beat = 0;

  if (id === 'christmas') {
    const spb = 0.5; // 120 bpm
    const total = CAROL.reduce((s, n) => s + n[1], 0);
    const step = () => {
      while (nextT < ctx.currentTime + 0.5) {
        const [m, b] = CAROL[i % CAROL.length];
        bell(nextT, hz(m), Math.max(0.5, b * spb * 1.1));
        tick(nextT, 0.1);
        for (let k = 0; k < b * 2; k++) if ((beat * 2 + k) % 2 === 0) tick(nextT + k * 0.25, 0.07);
        if (Math.floor(beat / 2) !== Math.floor((beat + b) / 2) || beat % 2 === 0) tone(nextT, hz(Math.floor(beat / 2) % 2 ? N.G2 : N.C3), spb * 1.8, 'triangle', 0.16, 600);
        nextT += b * spb;
        beat = (beat + b) % total;
        i++;
      }
    };
    timer = setInterval(step, 120);
  } else {
    const spb = 0.33;
    // low drone, plus slow wind
    const drone = ctx.createOscillator();
    const dl = ctx.createBiquadFilter();
    const dg = ctx.createGain();
    drone.type = 'sawtooth';
    drone.frequency.value = hz(A - 24);
    dl.type = 'lowpass';
    dl.frequency.value = 220;
    dg.gain.value = 0.12;
    drone.connect(dl).connect(dg).connect(master);
    drone.start();
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuf;
    wind.loop = true;
    const wf = ctx.createBiquadFilter();
    wf.type = 'bandpass';
    wf.frequency.value = 500;
    wf.Q.value = 0.8;
    const wg = ctx.createGain();
    wg.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 0.12;
    lg.gain.value = 0.04;
    lfo.connect(lg).connect(wg.gain);
    wind.connect(wf).connect(wg).connect(master);
    wind.start();
    lfo.start();
    const step = () => {
      while (nextT < ctx.currentTime + 0.5) {
        const m = SPOOK[i % SPOOK.length];
        if (m) tone(nextT, hz(m), spb * 2.2, 'triangle', 0.22, 2400);
        if (i % 16 === 0) bell(nextT, hz(A + 24), 2.4, 0.18);
        if (i % 32 === 31) tone(nextT, hz(A + 6), spb * 3, 'sawtooth', 0.1, 900); // tritone sting
        nextT += spb;
        i++;
      }
    };
    timer = setInterval(step, 120);
    return {
      stop() {
        clearInterval(timer);
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
        setTimeout(() => { try { drone.stop(); wind.stop(); lfo.stop(); } catch {} ctx.close(); }, 700);
      }
    };
  }
  return {
    stop() {
      clearInterval(timer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
      setTimeout(() => ctx.close(), 700);
    }
  };
}
