<script>
  import { THEMES } from '$lib/themes.js';
  import { themeState, changeTheme, setHolidayAuto } from '$lib/theme.svelte.js';

  let open = $state(false);
  let root = $state();
  let fab = $state();

  const current = $derived(THEMES.find((t) => t.id === themeState.id) || THEMES[0]);

  function pick(t, e) {
    const r = e.currentTarget.getBoundingClientRect();
    changeTheme(t.id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    open = false;
  }
  function toggleHoliday(e) {
    const r = e.currentTarget.getBoundingClientRect();
    setHolidayAuto(!themeState.holiday, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  }
  function onKey(e) {
    if (e.key === 'Escape' && open) {
      open = false;
      fab?.focus();
    }
  }
  function onDown(e) {
    if (open && root && !root.contains(e.target)) open = false;
  }
</script>

{#snippet icon(id)}
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    {#if id === 'light'}
      <circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
    {:else if id === 'dark'}
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    {:else if id === 'cyberpunk'}
      <path d="M12 3 21.5 19.5h-19z" /><path d="M12 9.5v5M12 17.2v.1" />
    {:else if id === 'pixel'}
      <g fill="currentColor" stroke="none" shape-rendering="crispEdges"><path d="M4 6h4v2H4zM14 6h4v2h-4zM2 8h8v2H2zM12 8h8v2h-8zM2 10h18v4H2zM4 14h14v2H4zM6 16h10v2H6zM8 18h6v2H8z" transform="translate(1 -1)" /></g>
    {:else if id === 'christmas'}
      <path d="M12 2.5 7 9h3l-4 5.5h4L5.5 20h13L14 14.5h4L14 9h3z" /><path d="M12 20v2" />
    {:else if id === 'halloween'}
      <path d="M12 6.5c-5 0-8.5 3-8.5 7s3.5 6.5 8.5 6.5 8.5-2.5 8.5-6.5-3.5-7-8.5-7z" /><path d="M12 6.5c.2-1.8 1-3 2.6-3.6" /><path d="M8 12.5l1.8 2 1.8-2zM12.4 12.5l1.8 2 1.8-2zM8.5 17c1 1 2.3 1.4 3.5 1.4s2.5-.4 3.5-1.4" />
    {/if}
  </svg>
{/snippet}

<svelte:window onkeydown={onKey} onpointerdown={onDown} />

<div class="switcher" bind:this={root} class:open>
  <div class="holiday" inert={!open}>
    <span id="holiday-label">Holiday themes</span>
    <button type="button" role="switch" aria-checked={themeState.holiday} aria-labelledby="holiday-label" disabled={themeState.busy} onclick={toggleHoliday}>
      <i aria-hidden="true"></i>
    </button>
  </div>
  <ul class="rail" id="theme-rail" role="radiogroup" aria-label="Theme" inert={!open}>
    {#each THEMES as t, i}
      <li style="--i:{THEMES.length - 1 - i}">
        <button
          type="button"
          role="radio"
          aria-checked={themeState.id === t.id}
          class="opt t-{t.id}"
          disabled={themeState.busy}
          onclick={(e) => pick(t, e)}
        >
          <span class="name">{t.label}</span>
          <span class="ico">{@render icon(t.id)}</span>
        </button>
      </li>
    {/each}
  </ul>

  <button
    type="button"
    class="fab"
    bind:this={fab}
    aria-expanded={open}
    aria-controls="theme-rail"
    aria-label="Choose theme. Current: {current.label}"
    onclick={() => (open = !open)}
  >
    {@render icon(current.id)}
  </button>
</div>

<style>
  .switcher {
    position: fixed;
    z-index: 30;
    right: 0.75rem;
    bottom: calc(5.25rem + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.5rem;
    pointer-events: none;
  }
  .fab {
    pointer-events: auto;
    width: 3rem;
    height: 3rem;
    display: grid;
    place-items: center;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: var(--r-round);
    background: var(--dock);
    color: var(--ink);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    cursor: pointer;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
    transition: transform 0.2s;
  }
  .open .fab { transform: rotate(90deg); }

  .rail { display: grid; gap: 0.4rem; justify-items: end; margin: 0; padding: 0; list-style: none; }
  .rail li {
    opacity: 0;
    transform: translateY(12px) scale(0.85);
    pointer-events: none;
    transition: opacity 0.22s, transform 0.28s cubic-bezier(0.3, 1.4, 0.5, 1);
    transition-delay: calc(var(--i) * 35ms);
  }
  .open .rail li { opacity: 1; transform: none; pointer-events: auto; }

  .opt {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: var(--tap);
    padding: 0 0.35rem 0 0.9rem;
    border: 0;
    cursor: pointer;
    font: inherit;
    font-size: 0.85rem;
    font-weight: 700;
    position: relative;
  }
  .opt:disabled { cursor: progress; opacity: 0.7; }
  .ico { width: 2.1rem; height: 2.1rem; display: grid; place-items: center; flex: none; }
  .opt[aria-checked='true']::after {
    content: '';
    position: absolute;
    inset: -4px;
    border: 2px solid #fff;
    border-radius: inherit;
    pointer-events: none;
    mix-blend-mode: difference;
  }

  /* One design and one hover animation per theme button */
  .t-dark { background: #141c28; color: #f4f7fb; border-radius: 999px; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.2); }
  .t-dark .ico { background: #acacacff; color: #0e1620; border-radius: 50%; }
  .t-dark:hover .ico { animation: moonrock 0.8s ease-in-out; }
  @keyframes moonrock { 0%, 100% { transform: rotate(0); } 30% { transform: rotate(-20deg); } 70% { transform: rotate(14deg); } }

  .t-light { background: #f4f7fb; color: #0f1722; border-radius: 999px; box-shadow: 0 0 0 1px rgba(15, 23, 34, 0.25); }
  .t-light .ico { background: #acacacff; color: #0e1620; border-radius: 50%; }
  .t-light:hover .ico { animation: spin 1.2s linear; }

  .t-cyberpunk { background: #0d0826; color: #f5f21b; font-family: 'Chakra Petch', system-ui, sans-serif; font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase; font-style: italic; clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px); box-shadow: inset 0 0 0 1px #ff2bd6; }
  .t-cyberpunk:hover { animation: glitch 0.5s steps(2) infinite; }
  .t-cyberpunk:hover .ico { color: #1de9ff; }
  @keyframes glitch { 0% { transform: translateX(0); } 25% { transform: translateX(-3px); } 50% { transform: translateX(2px); } 75% { transform: translateX(-1px); } }

  .holiday {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    min-height: var(--tap);
    padding: 0 0.5rem 0 0.9rem;
    background: var(--dock);
    color: var(--ink);
    border-radius: var(--r-pill);
    box-shadow: 0 0 0 1px var(--line);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    font-size: 0.85rem;
    font-weight: 700;
    opacity: 0;
    transform: translateY(12px) scale(0.85);
    pointer-events: none;
    transition: opacity 0.22s, transform 0.28s cubic-bezier(0.3, 1.4, 0.5, 1);
    transition-delay: 0.22s;
  }
  .open .holiday { opacity: 1; transform: none; pointer-events: auto; }
  .holiday button { position: relative; width: 3rem; height: 1.75rem; padding: 0; border: 0; border-radius: var(--r-pill); background: var(--tint); box-shadow: inset 0 0 0 2px var(--line); cursor: pointer; transition: background 0.25s; }
  .holiday button[aria-checked='true'] { background: var(--accent); box-shadow: none; }
  .holiday i { position: absolute; top: 0.25rem; left: 0.25rem; width: 1.25rem; height: 1.25rem; border-radius: var(--r-round); background: var(--ink); transition: transform 0.3s cubic-bezier(0.3, 1.4, 0.5, 1), background 0.25s; }
  .holiday button[aria-checked='true'] i { transform: translateX(1.25rem); background: var(--accent-ink); }

  .t-pixel { background: #1a1033; color: #ffd93d; font-family: 'Press Start 2P', monospace; font-size: 0.55rem; border-radius: 0; box-shadow: 0 0 0 3px #fff8e7, 4px 4px 0 3px #000; }
  .t-pixel:hover { animation: hop 0.5s steps(2) infinite; }
  @keyframes hop { 50% { transform: translateY(-4px); } }

  .t-christmas { background: #b3162a; color: #fff; font-family: 'Mountains of Christmas', serif; font-size: 1.05rem; border-radius: 999px; box-shadow: 0 0 0 2px #fff, 0 0 0 4px #1f7a45; transform-origin: 85% 0; }
  .t-christmas:hover { animation: swing 0.9s ease-in-out infinite; }
  @keyframes swing { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }

  .t-halloween { background: #140a1f; color: #ff9a3c; font-family: 'Creepster', system-ui, sans-serif; font-size: 1.05rem; letter-spacing: 0.04em; border-radius: 999px; box-shadow: 0 0 0 1px #ff7a00, 0 0 16px rgba(255, 122, 0, 0.35); }
  .t-halloween:hover { animation: flick 0.7s steps(1) infinite; }
  @keyframes flick { 0%, 100% { opacity: 1; } 20% { opacity: 0.45; } 40% { opacity: 1; transform: rotate(-2deg); } 70% { opacity: 0.6; transform: rotate(2deg); } }

  @keyframes spin { to { transform: rotate(360deg); } }

  @media (min-width: 48rem) {
    .switcher { right: 1.25rem; bottom: 1.25rem; }
  }
  @media (prefers-reduced-motion: reduce) {
    .rail li, .fab { transition: none; }
    .opt, .opt .ico { animation: none !important; }
  }
</style>
