<script>
  import Chart from '$lib/Chart.svelte';
  import { profile as p } from '$lib/profile.js';

  let { data } = $props();
  const pr = $derived(data.project);
  const next = $derived(data.next);
</script>

<svelte:head>
  <title>{pr.name} | {p.name}</title>
  <meta name="description" content="{pr.name}: {pr.tagline}.{pr.stack.length ? ' Built with ' + pr.stack.join(', ') + '.' : ''}" />
</svelte:head>

<main>
  <div class="progress" aria-hidden="true"></div>
  <header class="top">
    <a class="back" href="/#projects">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M19 12H5m0 0 5-5m-5 5 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      All projects
    </a>
    <p class="kind">{pr.kind}</p>
    <h1>{pr.name}</h1>
    <p class="tagline">{pr.tagline}</p>

    {#if pr.private}
      <p class="note">The code for this project is in a private repository.</p>
    {/if}

    {#if pr.repo || pr.live}
      <div class="links">
        {#if pr.repo}<a class="btn primary" href={pr.repo} rel="noopener">View code</a>{/if}
        {#if pr.live}<a class="btn" href={pr.live} rel="noopener">Open live site</a>{/if}
      </div>
    {/if}
  </header>

  <div class="detail glass">
    <section>
      <h2>Overview</h2>
      {#each pr.overview as para}<p>{para}</p>{/each}
      {#if pr.role}<p class="role"><strong>My role:</strong> {pr.role}</p>{/if}
    </section>

    {#if pr.chart}
      <figure aria-label="Illustration: one member's contribution is far below teammates and gets flagged">
        <Chart />
        <figcaption>Illustration: member C stands out against the group and is flagged.</figcaption>
      </figure>
    {/if}

    {#if pr.highlights?.length}
      <section>
        <h2>Highlights</h2>
        <ul class="points">
          {#each pr.highlights as h}<li>{h}</li>{/each}
        </ul>
      </section>
    {/if}

    {#if pr.story}
      <section>
        <h2>What I learned</h2>
        <p>{pr.story}</p>
      </section>
    {/if}

    {#if pr.stack.length}
      <section>
        <h2>Built with</h2>
        <ul class="chips">
          {#each pr.stack as s}<li>{s}</li>{/each}
        </ul>
      </section>
    {/if}
  </div>

  <a class="next" href="/projects/{next.slug}">
    <span>Next project</span>
    <strong>{next.name}</strong>
  </a>
</main>

<style>
  .top { position: relative; isolation: isolate; overflow: clip; padding: 5.25rem 1.25rem 2rem; }
  .back {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: var(--tap);
    font-size: 0.9rem;
    color: var(--soft);
    text-decoration: none;
  }
  .back:hover { color: var(--ink); }
  .kind { margin-top: 1rem; font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--accent-text); }
  h1 {
    view-transition-name: pname;
    margin-top: 0.4rem;
    font-family: var(--display);
    font-weight: 400;
    font-size: calc(clamp(2.4rem, 11.5vw, 5rem) * var(--fs-hero));
    line-height: 1;
    letter-spacing: 0.01em;
    color: transparent;
    -webkit-text-stroke: 1.4px var(--ink);
    overflow-wrap: break-word;
  }
  .tagline { margin-top: 1rem; font-size: 1.15rem; max-width: 34ch; }
  .note { margin-top: 1.25rem; color: var(--soft); font-size: 0.95rem; max-width: 40ch; }
  .links { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1.5rem; }
  .btn {
    min-height: var(--tap);
    padding: 0 1.25rem;
    display: inline-grid;
    place-items: center;
    border: 1px solid var(--line);
    border-radius: var(--r-pill);
    font-weight: 700;
    text-decoration: none;
  }
  .btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }

  /* entrance: the header builds in step by step, and each section rises as it scrolls into view */
  .top > :global(*) { animation: rise 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  .top > :nth-child(1) { animation-delay: 0.05s; }
  .top > :nth-child(2) { animation-delay: 0.12s; }
  .top > :nth-child(4) { animation-delay: 0.26s; }
  .top > :nth-child(5), .top > :nth-child(6) { animation-delay: 0.36s; }
  .top h1 { animation: draw 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) 0.18s both; }
  @keyframes rise { from { opacity: 0; transform: translateY(18px); } }
  @keyframes draw { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }

  .progress {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 4px;
    z-index: 40;
    background: var(--accent);
    transform: scaleX(0);
    transform-origin: 0 50%;
  }
  @supports (animation-timeline: scroll()) {
    .progress { animation: fill linear both; animation-timeline: scroll(root); }
    .detail > :global(*), .next {
      animation: rise linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 55%;
    }
    @keyframes fill { to { transform: scaleX(1); } }
  }

  .detail { margin: 1rem 0.5rem 0; padding: 1.5rem 1rem; display: grid; gap: 2.25rem; }
  .detail h2 { font-size: calc(1.35rem * var(--fs)); margin-bottom: 0.75rem; }
  .detail p { max-width: 60ch; color: var(--ink); }
  .detail p + p { margin-top: 0.75rem; }
  .role { color: var(--soft); }

  figure { padding: 1.25rem; background: var(--tint); border-top: 2px solid var(--accent); max-width: 24rem; clip-path: polygon(0 0, calc(100% - 1.5rem) 0, 100% 1.5rem, 100% 100%, 0 100%); }
  figcaption { margin-top: 0.75rem; font-size: 0.9rem; color: var(--soft); line-height: 1.4; }

  .points { display: grid; gap: 0.9rem; max-width: 60ch; }
  .points li { position: relative; padding-left: 1.4rem; }
  .points li::before { content: ''; position: absolute; left: 0; top: 0.6rem; width: 0.55rem; height: 0.55rem; border-radius: var(--r-round); background: var(--accent); }

  .next {
    display: grid;
    gap: 0.2rem;
    margin: 3rem 0.5rem 0.5rem;
    padding: 1.75rem 1.25rem;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: var(--r-lg);
    text-decoration: none;
  }
  .next span { font-size: 0.85rem; font-weight: 500; }
  .next strong { font-family: var(--display); font-weight: 800; font-size: calc(1.5rem * var(--fs)); line-height: 1.25; }
  .next:focus-visible { outline-color: var(--accent-ink); }

  @media (min-width: 48rem) {
    .top { padding: 6rem 2.5rem 2.5rem; }
    .detail { margin: 1.5rem 1rem 0; padding: 2.5rem 2rem; gap: 3rem; }
    .next { margin: 4rem 1rem 1rem; padding: 2.5rem 2rem; }
    .next strong { font-size: calc(2rem * var(--fs)); }
  }
  @media (min-width: 64rem) {
    .top { padding: 7rem 3.5rem 3rem; }
    .detail { margin: 2rem 1.25rem 0; padding: 3rem 3rem; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); column-gap: 4rem; align-items: start; }
    .detail > :first-child { grid-column: 1; }
    figure { grid-column: 2; grid-row: 1 / span 2; }
    .next { margin: 5rem 1.25rem 1.25rem; }
  }
</style>
