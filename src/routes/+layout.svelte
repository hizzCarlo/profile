<script>
  import '../app.css';
  import { profile as p } from '$lib/profile.js';
  import Scene from '$lib/Scene.svelte';
  import ThemeSwitcher from '$lib/ThemeSwitcher.svelte';
  import ColorStudio from '$lib/ColorStudio.svelte';
  import MusicToggle from '$lib/MusicToggle.svelte';
  import ToTop from '$lib/ToTop.svelte';
  import World from '$lib/World.svelte';
  import { openWorld } from '$lib/world.svelte.js';
  import { initMusic, setMusicTheme } from '$lib/music.svelte.js';
  import { onMount } from 'svelte';
  import { afterNavigate, onNavigate } from '$app/navigation';
  import { syncTheme, themeState } from '$lib/theme.svelte.js';
  let { children } = $props();
  onMount(() => {
    syncTheme();
    initMusic();
  });
  $effect(() => setMusicTheme(themeState.id));

  /* ---------- which section is on screen (drives the bottom dock and the top bar) ---------- */
  const ITEMS = [
    { id: 'home', label: 'Home', icon: 'M4 11.5 12 4l8 7.5V20h-5v-5.5H9V20H4z' },
    { id: 'projects', label: 'Projects', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
    { id: 'skills', label: 'Skills', icon: 'M13 3 5 13.5h6L10 21l8-10.5h-6z' },
    { id: 'education', label: 'Education', icon: 'M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11.5V16c0 1.2 2.5 2.5 5.5 2.5s5.5-1.3 5.5-2.5v-4.5' },
    { id: 'training', label: 'Training', icon: 'M12 3.5l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7z' },
    { id: 'contact', label: 'Contact', icon: 'M3.5 6h17v12h-17zM3.5 7l8.5 6.5L20.5 7' }
  ];
  let active = $state('home');
  let links = $state([]);
  let cap = $state({ x: 0, w: 0, show: false });
  function measureCap() {
    const idx = ITEMS.findIndex((i) => i.id === active);
    const el = idx >= 0 && idx < 5 ? links[idx] : null;
    cap = el ? { x: el.offsetLeft, w: el.offsetWidth, show: true } : { ...cap, show: false };
  }
  $effect(() => {
    active;
    links.length;
    requestAnimationFrame(measureCap);
  });

  function spy() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    document.documentElement.style.setProperty('--scroll-p', (maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0).toFixed(4));
    if (location.pathname.startsWith('/projects/')) {
      active = 'projects';
      return;
    }
    const els = ITEMS.map((i) => document.getElementById(i.id));
    if (els.some((e) => !e)) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    const probe = window.innerHeight * (0.4 + 0.55 * progress);
    let idx = 0;
    els.forEach((e, k) => {
      if (e.getBoundingClientRect().top <= probe) idx = k;
    });
    active = ITEMS[idx].id;
  }
  function go(id) {
    navigator.vibrate?.(8);
    // a short ring on the section you jumped to, after the smooth scroll gets there
    const el = document.getElementById(id);
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate([{ outline: '3px solid var(--accent)', outlineOffset: '4px' }, { outline: '3px solid transparent', outlineOffset: '10px' }], { duration: 900, delay: 450, easing: 'ease-out' });
  }
  onMount(() => {
    spy();
    window.addEventListener('scroll', spy, { passive: true });
    window.addEventListener('resize', spy);
    window.addEventListener('resize', measureCap);
    document.fonts?.ready.then(measureCap);
    return () => {
      window.removeEventListener('resize', measureCap);
      window.removeEventListener('scroll', spy);
      window.removeEventListener('resize', spy);
    };
  });
  afterNavigate(() => requestAnimationFrame(spy));

  /* ---------- page transitions: a shared title morph plus a themed reveal (see app.css) ---------- */
  onNavigate((nav) => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = nav.to?.url.pathname || '';
    const from = nav.from?.url.pathname || '';
    const isProj = (p) => p.startsWith('/projects/');
    if (!isProj(to) && !isProj(from)) return;
    const de = document.documentElement;
    de.dataset.vt = isProj(to) && !isProj(from) ? 'open' : !isProj(to) && isProj(from) ? 'close' : 'swap';
    const name = (path) => document.querySelector(`.projects a[href="${path}"] .p-name`);
    if (isProj(to)) name(to)?.style.setProperty('view-transition-name', 'pname');
    return new Promise((resolve) => {
      const t = document.startViewTransition(async () => {
        resolve();
        await nav.complete;
        if (isProj(from)) name(from)?.style.setProperty('view-transition-name', 'pname');
      });
      t.finished.finally(() => {
        delete de.dataset.vt;
        document.querySelectorAll('.p-name').forEach((e) => e.style.removeProperty('view-transition-name'));
      });
    });
  });
</script>

<div class="frame">
  <div class="side" aria-hidden="true">{p.family}</div>

  <div class="screen">
    <Scene />
    <header class="bar">
      <nav class="navpill" aria-label="Sections" style="--x:{cap.x}px; --w:{cap.w}px">
        <span class="cap" class:show={cap.show} aria-hidden="true"></span>
        {#each ITEMS.slice(0, 5) as it, i}
          <a href="/#{it.id}" bind:this={links[i]} aria-current={active === it.id ? 'true' : undefined} title={it.label}>
            <svg class="ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d={it.icon} /></svg>
            <span class="t">{it.label}</span>
          </a>
        {/each}
      </nav>
      <a class="tab" href="/" aria-label="{p.name}, home">
        <span>JCH</span>
      </a>
      <div class="bar-right">
        <button type="button" class="worldbtn" onclick={openWorld} aria-label="Open the 3D room version of this portfolio">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" /></svg>
          <span class="t">3D room</span>
        </button>
        <a class="cta" href="/#contact" aria-current={active === 'contact' ? 'true' : undefined}>Contact</a>
      </div>
    </header>

    {@render children()}
  </div>
</div>

<nav class="dock" aria-label="Main">
  {#each ITEMS as it}
    <a href="/#{it.id}" aria-current={active === it.id ? 'true' : undefined} onclick={() => go(it.id)}>
      <svg class="ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d={it.icon} /></svg>
      <span class="lbl">{it.label}</span>
    </a>
  {/each}
</nav>

<ThemeSwitcher />
<ColorStudio />
<MusicToggle />
<ToTop />
<World />

<style>
  .frame { padding: 0.5rem 0.5rem calc(6rem + env(safe-area-inset-bottom)); }
  .side { display: none; }
  .screen {
    position: relative;
    background: var(--screen);
    border-radius: var(--r-xl);
    overflow: clip;
    min-height: calc(100svh - 1rem);
  }

  /* Notched tab hanging from the top edge */
  .tab {
    position: absolute;
    top: 0;
    left: 50%;
    translate: -50% 0;
    z-index: 5;
    width: 8.5rem;
    height: 3.1rem;
    display: grid;
    place-items: center;
    background: var(--accent);
    color: var(--accent-ink);
    font-family: var(--display);
    font-weight: 800;
    font-size: calc(1.35rem * var(--fs));
    letter-spacing: 0.08em;
    text-decoration: none;
    clip-path: polygon(0 0, 100% 0, 91% 100%, 9% 100%);
  }
  .navpill, .bar-right { display: none; }

  /* Thumb-reach dock on phones */
  .dock {
    position: fixed;
    z-index: 20;
    left: 50%;
    translate: -50% 0;
    bottom: calc(0.75rem + env(safe-area-inset-bottom));
    width: calc(100% - 1.5rem);
    max-width: 26rem;
    display: flex;
    gap: 0.25rem;
    padding: 0.3rem;
    background: var(--dock);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border: 1px solid var(--line);
    border-radius: var(--r-pill);
  }
  .dock::before {
    content: '';
    position: absolute;
    left: 1.3rem;
    top: -1px;
    height: 2px;
    width: calc((100% - 2.6rem) * var(--scroll-p, 0));
    background: var(--accent);
    border-radius: 2px;
    pointer-events: none;
  }
  .dock a {
    flex: 1 1 0;
    min-width: 0;
    min-height: var(--tap);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: var(--r-pill);
    text-decoration: none;
    color: var(--ink);
    -webkit-tap-highlight-color: transparent;
    transition: flex-grow 0.5s cubic-bezier(0.3, 1.35, 0.5, 1), background-color 0.3s, color 0.3s, transform 0.15s;
  }
  .dock a:active { transform: scale(0.93); }
  .dock .lbl {
    max-width: 0;
    opacity: 0;
    white-space: nowrap;
    font-size: 0.86rem;
    font-weight: 700;
    transform: translateX(-6px);
    transition: max-width 0.5s cubic-bezier(0.3, 1.2, 0.5, 1), opacity 0.25s, margin 0.4s, transform 0.4s;
  }
  .dock a[aria-current='true'] { flex-grow: 2.8; background: var(--accent); color: var(--accent-ink); }
  .dock a[aria-current='true'] .lbl { max-width: 6.5rem; opacity: 1; margin-left: 0.4rem; transform: none; transition-delay: 0.08s; }
  .dock a[aria-current='true'] .ic { animation: dock-pop 0.55s cubic-bezier(0.3, 1.6, 0.5, 1); }
  @keyframes dock-pop { 0% { transform: scale(0.6) rotate(-14deg); } 100% { transform: none; } }

  @media (min-width: 48rem) {
    .dock { display: none; }
    .frame { padding: 1rem; }
    .screen { min-height: calc(100svh - 2rem); border-radius: var(--r-xl); }
    .bar { position: sticky; top: 0; z-index: 6; height: 3.1rem; margin-bottom: -3.1rem; display: flex; align-items: center; justify-content: space-between; padding: 0 1.25rem; }
    .bar::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: -1px;
      height: 2px;
      background: var(--accent);
      transform: scaleX(var(--scroll-p, 0));
      transform-origin: 0 50%;
      opacity: 0.8;
      pointer-events: none;
    }
    .navpill {
      position: relative;
      display: flex;
      gap: 2px;
      padding: 4px;
      background: var(--dock);
      border: 1px solid var(--line);
      border-radius: var(--r-pill);
      -webkit-backdrop-filter: blur(12px);
      backdrop-filter: blur(12px);
    }
    .cap {
      position: absolute;
      top: 4px;
      bottom: 4px;
      left: 0;
      width: var(--w);
      transform: translateX(var(--x));
      background: var(--accent);
      border-radius: var(--r-pill);
      opacity: 0;
      transition: transform 0.5s cubic-bezier(0.3, 1.3, 0.5, 1), width 0.5s cubic-bezier(0.3, 1.3, 0.5, 1), opacity 0.25s;
    }
    .cap.show { opacity: 1; }
    .navpill a {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.5rem 0.7rem;
      border-radius: var(--r-pill);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      text-decoration: none;
      color: var(--soft);
      transition: color 0.25s;
    }
    .navpill a .t, .worldbtn .t { display: none; }
    .navpill a:hover { color: var(--ink); }
    .navpill a[aria-current='true'] { color: var(--accent-ink); }
    .navpill a[aria-current='true'] .t { display: inline; }
    .bar-right { display: flex; align-items: center; gap: 0.5rem; }
    .worldbtn, .cta {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      min-height: 2.5rem;
      padding: 0 0.85rem;
      border-radius: var(--r-pill);
      font: inherit;
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      text-decoration: none;
      cursor: pointer;
    }
    .worldbtn { background: var(--dock); color: var(--ink); border: 1px solid var(--line); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
    .worldbtn:hover { border-color: var(--accent); }
    .cta { background: var(--accent); color: var(--accent-ink); border: 1px solid var(--accent); transition: background 0.25s, color 0.25s; }
    .cta[aria-current='true'] { background: transparent; color: var(--ink); }
  }

  @media (min-width: 64rem) {
    .worldbtn .t { display: inline; }
    .navpill a { padding: 0.5rem 0.8rem; }
    .bar { padding: 0 1.75rem; }
  }

  @media (min-width: 64rem) {
    .frame { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr); gap: 1.5rem; padding: 1.5rem 1.5rem 1.5rem 0; }
    .side {
      display: block;
      position: sticky;
      top: 1.5rem;
      align-self: start;
      height: calc(100svh - 3rem);
      writing-mode: vertical-rl;
      font-family: var(--display);
      font-weight: 300;
      font-size: calc(clamp(5rem, 11vh, 7.5rem) * var(--fs-hero));
      line-height: 1;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--side-ink);
      padding-left: 1.75rem;
      user-select: none;
    }
    .screen { min-height: calc(100svh - 3rem); }
  }
</style>
