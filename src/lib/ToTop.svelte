<script>
  import { onMount } from 'svelte';
  import { themeState } from '$lib/theme.svelte.js';

  let p = $state(0);
  let shown = $state(false);
  let end = $state(false);
  let phase = $state('idle'); // idle | fly | land
  let timers = [];

  function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    shown = window.scrollY > window.innerHeight * 0.6;
    end = max > 0 && p > 0.96;
  }
  onMount(() => {
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      timers.forEach(clearTimeout);
    };
  });

  function up() {
    if (phase !== 'idle') return;
    navigator.vibrate?.(10);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo(0, 0);
      return;
    }
    phase = 'fly';
    window.dispatchEvent(new CustomEvent('scene-boost')); // the 3D background surges too
    window.scrollTo({ top: 0, behavior: 'smooth' });
    timers.push(setTimeout(() => (phase = 'land'), 950));
    timers.push(setTimeout(() => (phase = 'idle'), 1500));
    // if the smooth scroll was cancelled by the browser, make sure we still end up at the top
    timers.push(setTimeout(() => { if (window.scrollY > 4) window.scrollTo(0, 0); }, 2600));
  }
</script>

<button
  type="button"
  class="totop t-{themeState.id}"
  class:shown
  class:end
  data-phase={phase}
  style="--p:{p}"
  aria-label="Back to top"
  tabindex={shown ? 0 : -1}
  onclick={up}
>
  <span class="ring" aria-hidden="true"></span>
  <span class="model" aria-hidden="true">
    <span class="idle">
      {#if themeState.id === 'cyberpunk'}
        <svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M16 3l11 6.5v13L16 29 5 22.5v-13z" /><path d="M16 22V11M11 15.5 16 11l5 4.5" /></svg>
      {:else if themeState.id === 'pixel'}
        <svg viewBox="0 0 16 16" width="28" height="28" fill="currentColor" shape-rendering="crispEdges"><path d="M7 1h2v2H7zM6 3h4v7H6zM4 6h2v5H4zM10 6h2v5h-2zM6 10h4v1H6z" /><path class="flame" d="M7 12h2v3H7z" /></svg>
      {:else if themeState.id === 'christmas'}
        <svg viewBox="0 0 32 32" width="28" height="28" fill="currentColor"><path d="M16 2.5l3.6 7.4 8 1.2-5.8 5.7 1.4 8.1L16 21l-7.2 3.9 1.4-8.1L4.4 11l8-1.2z" /><circle class="spark" cx="6" cy="27" r="1.6" /><circle class="spark s2" cx="26" cy="28" r="1.4" /></svg>
      {:else if themeState.id === 'halloween'}
        <svg viewBox="0 0 32 22" width="32" height="22" fill="currentColor"><g class="wings"><path d="M16 5c1.5 0 2 2 3 2 2.5-3 7-4 13-3-3 2-3.5 4.5-2.5 7-2-1.5-4-1.5-5.5.5-1-1.5-2.5-1.5-3.5.5-.5-1.5-1.5-2.5-4.5-2.5s-4 1-4.5 2.5c-1-2-2.5-2-3.5-.5-1.5-2-3.5-2-5.5-.5 1-2.5.5-5-2.5-7 6-1 10.5 0 13 3 1 0 1.5-2 3-2z" /></g></svg>
      {:else}
        <svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M16 3c4 3 6 8 6 13l-3 4h-6l-3-4c0-5 2-10 6-13z" /><circle cx="16" cy="12" r="2" /><path d="M10 18l-4 5 5-1M22 18l4 5-5-1" /><path class="flame" d="M14 22c0 3 1 5 2 7 1-2 2-4 2-7z" fill="currentColor" /></svg>
      {/if}
    </span>
  </span>
  <span class="lbl">Back to top</span>
</button>

<style>
  .totop {
    position: fixed;
    z-index: 25;
    right: 0.75rem;
    bottom: calc(9.4rem + env(safe-area-inset-bottom));
    display: flex;
    align-items: center;
    justify-content: center;
    height: 3rem;
    min-width: 3rem;
    padding: 0;
    border: 0;
    border-radius: var(--r-pill);
    background: var(--dock);
    color: var(--accent-text);
    cursor: pointer;
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3), 0 0 0 1px var(--line);
    opacity: 0;
    transform: translateY(24px) scale(0.6);
    pointer-events: none;
    transition: opacity 0.35s, transform 0.5s cubic-bezier(0.3, 1.5, 0.5, 1);
  }
  .shown { opacity: 1; transform: none; pointer-events: auto; }
  .totop:active { transform: scale(0.94); }

  /* scroll progress ring, drawn inside the button so no theme shape can clip it */
  .ring {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 3px;
    background: conic-gradient(var(--accent) calc(var(--p) * 360deg), transparent 0);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
    pointer-events: none;
  }
  .model { position: relative; display: grid; place-items: center; width: 3rem; height: 3rem; }
  .idle { display: grid; place-items: center; }
  .lbl {
    max-width: 0;
    overflow: hidden;
    white-space: nowrap;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--ink);
    opacity: 0;
    transition: max-width 0.5s cubic-bezier(0.3, 1.2, 0.5, 1), opacity 0.3s, padding 0.4s;
  }
  .end .lbl { max-width: 7rem; opacity: 1; padding-right: 0.8rem; }

  /* The model (wrapper) handles launch / land / beckon. The theme idle motion lives on the inner span, so they never fight. */
  .end[data-phase='idle'] .model { animation: beckon 1.4s ease-in-out infinite; }
  [data-phase='fly'] .model { animation: launch 0.95s cubic-bezier(0.5, 0, 0.9, 0.4) forwards; }
  [data-phase='fly']::after { content: ''; position: absolute; left: 50%; bottom: 100%; width: 3px; height: 0; margin-left: -1.5px; background: linear-gradient(var(--accent), transparent); animation: trail 0.95s ease-in forwards; pointer-events: none; }
  [data-phase='land'] .model { animation: land 0.5s cubic-bezier(0.3, 1.4, 0.5, 1); }
  @keyframes beckon { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
  @keyframes launch { to { transform: translateY(-110vh) scale(0.7); opacity: 0; } }
  @keyframes trail { to { height: 60vh; opacity: 0; } }
  @keyframes land { from { transform: translateY(40px); opacity: 0; } }

  .t-dark .flame, .t-light .flame { animation: flick 0.25s steps(2) infinite; transform-origin: 16px 22px; }
  @keyframes flick { 50% { transform: scaleY(1.35); } }
  .t-cyberpunk { border-radius: var(--r-pill); }
  .t-cyberpunk .idle { animation: glitch 2.4s steps(1) infinite; }
  @keyframes glitch { 0%, 92%, 100% { transform: none; } 93% { transform: translate(-2px, 1px); } 95% { transform: translate(2px, -1px); } 97% { transform: translate(-1px, 0); } }
  .t-pixel { border-radius: 0; box-shadow: 0 0 0 3px var(--ink), 4px 4px 0 3px rgba(0, 0, 0, 0.6); }
  .t-pixel .idle { animation: pixbob 0.8s steps(2) infinite; }
  @keyframes pixbob { 50% { transform: translateY(-3px); } }
  .t-pixel[data-phase='fly'] .model, .t-pixel[data-phase='land'] .model { animation-timing-function: steps(8); }
  .t-christmas .spark { animation: twinkle 1s ease-in-out infinite; }
  .t-christmas .spark.s2 { animation-delay: 0.5s; }
  @keyframes twinkle { 50% { opacity: 0.2; } }
  .t-christmas .idle svg { animation: spin 6s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .t-halloween .wings { transform-origin: 16px 10px; animation: flap 0.45s ease-in-out infinite; }
  @keyframes flap { 50% { transform: scaleY(0.55) translateY(2px); } }

  @media (min-width: 48rem) { .totop { right: 1.25rem; bottom: 5.5rem; } }
  @media (prefers-reduced-motion: reduce) {
    .totop, .lbl { transition: none; }
    .model, .idle, .idle svg, .flame, .wings, .spark { animation: none !important; }
    .totop::after { display: none; }
  }
</style>
