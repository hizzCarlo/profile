<script>
  import { page } from '$app/stores';
</script>

<svelte:head><title>{$page.status} | Hizola</title></svelte:head>

<main class="err">
  <p class="code">{$page.status}</p>
  <h1>{$page.status === 404 ? 'This page does not exist' : 'Something went wrong'}</h1>
  <p class="msg">{$page.error?.message}</p>
  <a class="btn" href="/">Back to the home page</a>
</main>

<style>
  .err { min-height: 70vh; display: grid; align-content: center; justify-items: start; gap: 0.75rem; padding: 6rem 1.25rem 3rem; }
  .code { font-family: var(--display); font-size: calc(clamp(4rem, 22vw, 9rem) * var(--fs-hero)); line-height: 1; color: transparent; -webkit-text-stroke: 1.5px var(--ink); }
  h1 { font-family: var(--display); font-size: calc(1.5rem * var(--fs)); }
  .msg { color: var(--soft); }
  .btn { margin-top: 0.75rem; min-height: var(--tap); padding: 0 1.25rem; display: inline-grid; place-items: center; background: var(--accent); color: var(--accent-ink); border-radius: var(--r-pill); font-weight: 700; text-decoration: none; }
  @media (min-width: 48rem) { .err { padding: 8rem 3rem 4rem; } }
</style>
