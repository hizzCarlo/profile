<script>
  import { THEMES } from '$lib/themes.js';
  import { profile as p } from '$lib/profile.js';
  import { themeState, changeTheme } from '$lib/theme.svelte.js';
  import { customState, getMeta } from '$lib/customColors.svelte.js';
  import { worldState, closeWorld, closeWorldNow, setSnapshot } from '$lib/world.svelte.js';
  import { SPOTS } from '$lib/world3d.js';

  let canvas = $state();
  let engine = $state.raw(null);
  let loading = $state(true);
  let failed = $state(false);
  let near = $state(null);
  let card = $state(null);
  let visited = $state([]);
  let showSpots = $state(false);
  let toast = $state('');
  let exitBtn = $state();
  let drag = $state({ x: 0, y: 0 });
  let dragging = $state(false);
  let dragStart = null;
  let lastAccent;

  const spotLabel = (id) => SPOTS.find((s) => s.id === id)?.label || '';
  const nearLabel = $derived(near ? spotLabel(near) : '');

  // open / close: build the room (three.js is only downloaded when someone asks for it)
  $effect(() => {
    if (!worldState.open || !canvas) return;
    let disposed = false;
    let w = null;
    loading = true;
    failed = false;
    document.body.style.overflow = 'hidden';
    const outside = [...document.querySelectorAll('.frame, .dock, .switcher, .studio, .music, .totop')];
    outside.forEach((e) => (e.inert = true));
    (async () => {
      try {
        const [THREE, { GLTFLoader }, { OrbitControls }, { RoomEnvironment }, { createWorld }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/loaders/GLTFLoader.js'),
          import('three/examples/jsm/controls/OrbitControls.js'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
          import('$lib/world3d.js')
        ]);
        if (disposed) return;
        w = await createWorld(THREE, { GLTFLoader, OrbitControls, RoomEnvironment }, canvas, {
          onNear: (id) => (near = id),
          onSpot: (id) => {
            card = id;
            showSpots = false;
            if (!visited.includes(id)) {
              visited = [...visited, id];
              if (visited.length === SPOTS.length) {
                toast = 'You found everything in the room!';
                setTimeout(() => (toast = ''), 4500);
              }
            }
          }
        });
        if (disposed) {
          w.dispose();
          w = null;
          return;
        }
        w.setTheme(themeState.id);
        visited.forEach((id) => w.markDone(id));
        lastAccent = undefined;
        setSnapshot(() => w.snapshot());
        engine = w;
        loading = false;
      } catch {
        failed = true;
        loading = false;
      }
    })();
    return () => {
      disposed = true;
      setSnapshot(null);
      w?.dispose();
      engine = null;
      near = null;
      card = null;
      showSpots = false;
      document.body.style.overflow = '';
      outside.forEach((e) => (e.inert = false));
    };
  });

  // the room follows the theme and any custom accent colour
  $effect(() => {
    const id = themeState.id;
    engine?.setTheme(id);
    lastAccent = undefined;
  });
  $effect(() => {
    customState.v;
    const hex = getMeta(themeState.id).accent?.hex ?? null;
    if (engine && hex !== lastAccent) {
      lastAccent = hex;
      if (hex) engine.setAccent(hex);
    }
  });

  $effect(() => {
    if (worldState.revealed) exitBtn?.focus();
  });

  $effect(() => {
    card;
    drag = { x: 0, y: 0 };
  });

  function cardDown(e) {
    if (e.target instanceof Element && e.target.closest('button, a')) return;
    dragging = true;
    dragStart = { px: e.clientX, py: e.clientY, x: drag.x, y: drag.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function cardMove(e) {
    if (!dragging || !dragStart) return;
    const maxX = Math.max(60, window.innerWidth / 2 - 60);
    const maxY = Math.max(40, window.innerHeight / 2 - 40);
    drag = {
      x: Math.max(-maxX, Math.min(maxX, dragStart.x + (e.clientX - dragStart.px))),
      y: Math.max(-maxY, Math.min(maxY, dragStart.y + (e.clientY - dragStart.py)))
    };
  }
  function cardUp() {
    dragging = false;
    dragStart = null;
  }

  function onKey(e) {
    if (!worldState.open || e.key !== 'Escape') return;
    if (card) card = null;
    else if (showSpots) showSpots = false;
    else closeWorld();
  }

  const ICON = { dark: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z', light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2', cyberpunk: 'M12 3 21.5 19.5h-19zM12 9.5v5', pixel: 'M5 5h5v3H5zM14 5h5v3h-5zM3 8h18v6H3zM6 14h12v3H6zM9 17h6v3H9z', christmas: 'M12 2.5 7 9h3l-4 5.5h4L5.5 20h13L14 14.5h4L14 9h3z', halloween: 'M12 6.5c-5 0-8.5 3-8.5 7s3.5 6.5 8.5 6.5 8.5-2.5 8.5-6.5-3.5-7-8.5-7zM12 6.5c.2-1.8 1-3 2.6-3.6' };
</script>

<svelte:window onkeydown={onKey} />

{#if worldState.open}
  <div class="world" class:hid={!worldState.revealed} role="dialog" aria-modal="true" aria-label="3D room version of this portfolio">
    <canvas bind:this={canvas}></canvas>

    {#if loading}<p class="status" role="status">Building the room…</p>{/if}
    {#if failed}
      <div class="status fail" role="alert">
        <p>Your browser could not start the 3D room.</p>
        <button type="button" onclick={closeWorld}>Back to the page</button>
      </div>
    {/if}

    <header class="hud">
      <button type="button" class="pill exit" bind:this={exitBtn} onclick={closeWorld}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m0 0 6-6m-6 6 6 6" /></svg>
        Exit 3D
      </button>
      <button type="button" class="pill" aria-expanded={showSpots} onclick={() => (showSpots = !showSpots)}>
        Spots {visited.length}/{SPOTS.length}
      </button>
    </header>

    <div class="themes" role="radiogroup" aria-label="Room theme">
      {#each THEMES as t}
        <button type="button" role="radio" aria-checked={themeState.id === t.id} class="tchip" title={t.label} aria-label={t.label} onclick={(e) => { const r = e.currentTarget.getBoundingClientRect(); changeTheme(t.id, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d={ICON[t.id]} /></svg>
        </button>
      {/each}
    </div>

    {#if showSpots}
      <nav class="spots" aria-label="Objects in the room">
        <p>Pick an object to inspect it.</p>
        {#each SPOTS as s}
          <button type="button" onclick={() => { engine?.goTo(s.id); showSpots = false; }}>
            <span class="tick" class:done={visited.includes(s.id)} aria-hidden="true"></span>{s.label}
          </button>
        {/each}
      </nav>
    {/if}

    <p class="help">Drag to rotate, scroll or pinch to zoom, right-drag to pan. Click a glowing object to open it.</p>

    {#if near && !card}
      <button type="button" class="interact" onclick={() => engine?.interact()}>
        <span>Open</span> {nearLabel}
      </button>
    {/if}

    {#if toast}<p class="toast" role="status">{toast}</p>{/if}

    {#if card}
      <aside
        class="card"
        class:dragging
        style="--dx:{drag.x}px; --dy:{drag.y}px"
        aria-labelledby="wc-title"
      >
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <header onpointerdown={cardDown} onpointermove={cardMove} onpointerup={cardUp} onpointercancel={cardUp}>
          <span class="grip" aria-hidden="true"></span>
          <h2 id="wc-title">{spotLabel(card)}</h2>
          <button type="button" class="x" aria-label="Close" onclick={() => (card = null)}>×</button>
        </header>

        <div class="body">
          {#if card === 'about'}
            <p>{p.pitch}</p>
            <p class="soft">{p.availability} I speak {p.languages}.</p>
            <p class="soft">{p.location}</p>
          {:else if card === 'projects'}
            <ul class="list">
              {#each p.projects.slice(0, 8) as pr}
                <li><a href="/projects/{pr.slug}" onclick={closeWorldNow}><b>{pr.name}</b><span>{pr.tagline}</span></a></li>
              {/each}
            </ul>
            <a class="more" href="/#projects" onclick={closeWorldNow}>See all {p.projects.length} projects</a>
          {:else if card === 'skills'}
            {#each p.skills as [group, items]}
              <h3>{group}</h3>
              <ul class="chips">{#each items.split(', ') as it}<li>{it}</li>{/each}</ul>
            {/each}
          {:else if card === 'education'}
            <ol class="tl">
              {#each p.education as e}
                <li><i>{e.years}</i><b>{e.school}</b><span>{e.detail}</span></li>
              {/each}
            </ol>
          {:else if card === 'training'}
            <ul class="list">
              {#each p.training as t}
                <li class="plain"><b>{t.title}</b><span>{t.by}, {t.when}</span></li>
              {/each}
            </ul>
          {:else if card === 'contact'}
            <p>The quickest way to reach me:</p>
            <a class="big" href="mailto:{p.email}">{p.email}</a>
            <p><a href={p.github} rel="noopener">GitHub: hizzCarlo</a></p>
            <p class="soft">{p.location}</p>
          {:else if card === 'thesis'}
            <p>{p.projects[0].overview[0]}</p>
            <ul class="pts">{#each p.projects[0].highlights as h}<li>{h}</li>{/each}</ul>
            <a class="more" href="/projects/isotes" onclick={closeWorldNow}>Read the case study</a>
          {/if}
        </div>
      </aside>
    {/if}
  </div>
{/if}

<style>
  .hid { visibility: hidden; }
  .world { position: fixed; inset: 0; z-index: 100; background: var(--bg); color: var(--ink); font-family: var(--text); }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  .status { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 0.8rem; margin: 0; background: var(--bg); text-align: center; }
  .fail button, .pill, .interact, .more {
    min-height: var(--tap); padding: 0 1.1rem; border: 0; border-radius: var(--r-pill);
    background: var(--accent); color: var(--accent-ink); font: inherit; font-weight: 700; cursor: pointer;
  }
  .hud { position: absolute; top: max(0.75rem, env(safe-area-inset-top)); left: 0.75rem; right: 0.75rem; display: flex; justify-content: space-between; gap: 0.5rem; pointer-events: none; }
  .hud .pill { pointer-events: auto; display: inline-flex; align-items: center; gap: 0.4rem; background: var(--dock); color: var(--ink); box-shadow: 0 0 0 1px var(--line); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
  .hud .exit { background: var(--accent); color: var(--accent-ink); box-shadow: none; }
  .themes { position: absolute; top: calc(max(0.75rem, env(safe-area-inset-top)) + 3.4rem); right: 0.75rem; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.3rem; max-width: 9.2rem; }
  .tchip { width: 2.75rem; height: 2.75rem; display: grid; place-items: center; padding: 0; border: 0; border-radius: var(--r-round); background: var(--dock); color: var(--ink); box-shadow: 0 0 0 1px var(--line); cursor: pointer; }
  .tchip[aria-checked='true'] { background: var(--accent); color: var(--accent-ink); }

  .spots { position: absolute; top: calc(max(0.75rem, env(safe-area-inset-top)) + 3.4rem); left: 0.75rem; width: min(17rem, calc(100vw - 11rem)); display: grid; gap: 0.3rem; padding: 0.7rem; background: var(--dock); border-radius: var(--r-lg); box-shadow: 0 0 0 1px var(--line); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
  .spots p { margin: 0 0 0.2rem; color: var(--soft); font-size: 0.85rem; }
  .spots button { display: flex; align-items: center; gap: 0.5rem; min-height: var(--tap); padding: 0 0.7rem; border: 1px solid var(--line); border-radius: var(--r-pill); background: transparent; color: var(--ink); font: inherit; text-align: left; cursor: pointer; }
  .tick { width: 0.7rem; height: 0.7rem; border-radius: var(--r-round); border: 2px solid var(--accent-text); flex: none; }
  .tick.done { background: var(--accent-text); }

  @media (pointer: coarse) { .help { display: none; } }

  .help { position: absolute; left: 50%; bottom: 1rem; translate: -50% 0; margin: 0; padding: 0.4rem 0.9rem; max-width: calc(100vw - 2rem); background: var(--dock); border-radius: var(--r-pill); box-shadow: 0 0 0 1px var(--line); font-size: 0.85rem; text-align: center; }
  .interact { position: absolute; right: 1rem; bottom: calc(1.6rem + env(safe-area-inset-bottom)); max-width: calc(100vw - 11rem); box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4); animation: bump 1.2s ease-in-out infinite; }
  .interact span { opacity: 0.75; margin-right: 0.3rem; }
  @keyframes bump { 50% { transform: translateY(-4px); } }
  .toast { position: absolute; left: 50%; top: 30%; translate: -50% 0; margin: 0; padding: 0.7rem 1.1rem; background: var(--accent); color: var(--accent-ink); border-radius: var(--r-pill); font-weight: 700; text-align: center; animation: pop 0.5s cubic-bezier(0.3, 1.6, 0.5, 1); }
  @keyframes pop { from { transform: scale(0.6); opacity: 0; } }

  .card {
    position: absolute; z-index: 4; left: 50%; top: 50%;
    width: min(27rem, calc(100vw - 1.5rem)); max-height: min(76vh, 38rem);
    display: flex; flex-direction: column;
    transform: translate(calc(-50% + var(--dx, 0px)), calc(-50% + var(--dy, 0px)));
    background: var(--glass);
    background: color-mix(in srgb, var(--glass) 78%, transparent);
    color: var(--ink);
    border-radius: var(--r-xl);
    border: 1px solid var(--line);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 18px 48px rgba(0, 0, 0, 0.45);
    -webkit-backdrop-filter: blur(20px) saturate(1.4); backdrop-filter: blur(20px) saturate(1.4);
    animation: cardpop 0.3s cubic-bezier(0.2, 0.9, 0.2, 1);
  }
  @keyframes cardpop { from { opacity: 0; scale: 0.94; } }
  .card header {
    position: relative; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;
    padding: 1.05rem 1rem 0.65rem 1.25rem;
    border-bottom: 1px solid var(--line);
    cursor: grab; touch-action: none; user-select: none;
  }
  .card.dragging header { cursor: grabbing; }
  .grip {
    position: absolute; top: 0.38rem; left: 50%; translate: -50% 0;
    width: 2.4rem; height: 0.22rem; border-radius: var(--r-pill);
    background: var(--line); pointer-events: none;
  }
  .card h2 { margin: 0; font-family: var(--display); font-size: calc(1.25rem * var(--fs)); }
  .card h2::after { display: none !important; }
  .x { width: 2.5rem; height: 2.5rem; flex: none; border: 0; border-radius: var(--r-round); background: var(--tint); color: var(--ink); font-size: 1.45rem; cursor: pointer; }
  .body { overflow-y: auto; padding: 0.85rem 1.25rem 1.25rem; display: grid; gap: 0.7rem; align-content: start; }

  :global(:root[data-theme='cyberpunk']) .card {
    clip-path: polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px);
    border-color: rgba(255, 43, 214, 0.65);
    box-shadow: inset 0 0 0 1px rgba(255, 43, 214, 0.55), 0 0 30px rgba(29, 233, 255, 0.18), 0 18px 48px rgba(0, 0, 0, 0.5);
  }
  :global(:root[data-theme='cyberpunk']) .card h2 {
    font-style: italic; text-transform: uppercase; letter-spacing: 0.08em;
    text-shadow: 1.5px 0 rgba(255, 43, 214, 0.7), -1.5px 0 rgba(29, 233, 255, 0.65);
  }
  :global(:root[data-theme='pixel']) .card {
    border-radius: 0; border: 3px solid var(--ink);
    box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.65);
  }
  :global(:root[data-theme='pixel']) .card h2 { font-size: calc(0.95rem * var(--fs)); }
  :global(:root[data-theme='christmas']) .card {
    border-color: rgba(255, 255, 255, 0.75);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 0 0 2px rgba(214, 40, 57, 0.8), 0 18px 48px rgba(0, 0, 0, 0.5);
  }
  :global(:root[data-theme='halloween']) .card {
    border-color: rgba(255, 122, 0, 0.6);
    box-shadow: inset 0 1px 0 rgba(255, 154, 60, 0.25), 0 0 32px rgba(255, 122, 0, 0.25), 0 18px 48px rgba(0, 0, 0, 0.55);
  }
  :global(:root[data-theme='halloween']) .card h2 { letter-spacing: 0.04em; }
  .body p { margin: 0; }
  .soft { color: var(--soft); }
  .body h3 { margin: 0.4rem 0 0; font-family: var(--display); font-size: calc(1rem * var(--fs)); }
  .list { margin: 0; padding: 0; list-style: none; display: grid; gap: 0.2rem; }
  .list a, .list li.plain { display: grid; gap: 0.1rem; padding: 0.55rem 0; border-top: 1px solid var(--line); text-decoration: none; }
  .list span, .tl span { color: var(--soft); font-size: 0.92rem; }
  .tl { margin: 0; padding: 0; list-style: none; display: grid; gap: 1rem; }
  .tl li { display: grid; gap: 0.1rem; padding-left: 0.8rem; border-left: 3px solid var(--accent); }
  .tl i { font-style: normal; color: var(--accent-text); font-weight: 700; font-size: 0.9rem; }
  .pts { margin: 0; padding-left: 1.1rem; display: grid; gap: 0.4rem; }
  .big { font-family: var(--display); font-weight: 800; font-size: calc(1.1rem * var(--fs)); overflow-wrap: anywhere; }
  .more { display: inline-grid; place-items: center; justify-self: start; text-decoration: none; }

  @media (min-width: 48rem) {
    .themes { max-width: none; flex-wrap: nowrap; }
    .spots { width: 17rem; }
  }
</style>
