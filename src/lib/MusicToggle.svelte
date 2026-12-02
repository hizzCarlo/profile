<script>
  import { musicState, toggleMusic } from '$lib/music.svelte.js';
</script>

{#if musicState.available}
  <button
    type="button"
    class="music"
    class:waiting={musicState.waiting && !musicState.playing}
    aria-pressed={musicState.playing}
    aria-label={musicState.playing ? 'Turn background music off' : 'Turn background music on'}
    onclick={toggleMusic}
  >
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
      {#if musicState.playing}
        <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
      {:else}
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      {/if}
    </svg>
  </button>
{/if}

<style>
  .music {
    position: fixed;
    z-index: 30;
    right: 4.25rem;
    bottom: calc(5.25rem + env(safe-area-inset-bottom));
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
  }
  .waiting { animation: nudge 1.6s ease-in-out infinite; }
  @keyframes nudge { 0%, 100% { box-shadow: 0 0 0 0 var(--accent); } 50% { box-shadow: 0 0 0 8px transparent; } }
  @media (min-width: 48rem) { .music { right: 4.75rem; bottom: 1.25rem; } }
</style>
