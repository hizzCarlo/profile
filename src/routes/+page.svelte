<script>
  import { profile as p } from '$lib/profile.js';
  import Chart from '$lib/Chart.svelte';
  import { reveal } from '$lib/reveal.js';
  import { openWorld } from '$lib/world.svelte.js';

  const thesis = p.projects[0];
  const FIRST = 8;
  let showAll = $state(false);
</script>

<svelte:head>
  <title>{p.name} | {p.role}</title>
  <meta name="description" content="{p.name}: {p.role}. Thesis: {thesis.name}, {thesis.tagline}." />
</svelte:head>

<main>
  <header class="hero" id="home" data-scene>

    <p class="eyebrow">{p.role}, Gordon College</p>
    <h1>
      <span class="given">{p.given}</span>
      <span class="family">{p.family}</span>
    </h1>

    <div class="figure">
      <img class="portrait" src="/photo-round.png" alt="Portrait of {p.name}" width="240" height="240" />
      <a class="cta" href="#projects">
        <span>See my work</span>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v14m0 0-5-5m5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </a>
    </div>

    <p class="pitch">{p.pitch}</p>
    <div class="extras">
    <p class="hint">Try the background: move your cursor or tap a glowing node.</p>
    <button type="button" class="enter3d" onclick={openWorld}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" /></svg>
      Walk around my 3D room
    </button>
    </div>

    <a class="thesis" href="/projects/{thesis.slug}">
      <Chart compact />
      <span class="thesis-text">
        <strong>Thesis: {thesis.name}</strong>
        <span>{thesis.tagline}</span>
        <em>Read the case study</em>
      </span>
    </a>
  </header>

  <section id="projects" class="block glass" data-scene>
    <h2 use:reveal>Projects</h2>
    <ul class="projects">
      {#each p.projects as pr, i}
        <li hidden={!showAll && i >= FIRST} use:reveal={{ delay: (i % 6) * 70 }}>
          <a href="/projects/{pr.slug}">
            <span class="p-main">
              <span class="p-kind">{pr.kind}</span>
              <span class="p-name">{pr.name}</span>
              <span class="p-tag">{pr.tagline}</span>
            </span>
            <span class="p-stack">{pr.stack.slice(0, 3).join(', ')}</span>
            <span class="p-go" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h14m0 0-5-5m5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
          </a>
        </li>
      {/each}
    </ul>
    {#if p.projects.length > FIRST}
      <button class="more" use:reveal type="button" aria-expanded={showAll} onclick={() => (showAll = !showAll)}>
        {showAll ? 'Show fewer projects' : `Show all ${p.projects.length} projects`}
      </button>
    {/if}
  </section>

  <section id="skills" class="block glass" data-scene>
    <h2 use:reveal>Skills</h2>
    <div class="skills">
      {#each p.skills as [group, items], gi}
        <div use:reveal={{ delay: (gi % 4) * 80 }}>
          <h3>{group}</h3>
          <ul class="chips">
            {#each items.split(', ') as item}<li>{item}</li>{/each}
          </ul>
        </div>
      {/each}
    </div>
  </section>

  <section id="education" class="block glass" data-scene>
    <h2 use:reveal>Education</h2>
    <ol class="timeline">
      {#each p.education as e, ei}
        <li use:reveal={{ delay: ei * 100 }}>
          <p class="years">{e.years}</p>
          <p class="school">{e.school}</p>
          <p class="detail">{e.detail}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section id="training" class="block glass" data-scene>
    <h2 use:reveal>Training</h2>
    <ul class="training">
      {#each p.training as t, ti}
        <li use:reveal={{ delay: (ti % 4) * 70 }}>
          <p class="t-title">{t.title}</p>
          <p class="t-by">{t.by}</p>
          <p class="t-when">{t.when}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section id="contact" class="contact" data-scene>
    <h2 use:reveal>Let's talk</h2>
    <a class="mail" use:reveal href="mailto:{p.email}">{p.email}</a>
    <p use:reveal={{ delay: 80 }}>{p.location}</p>
    <p class="avail" use:reveal={{ delay: 140 }}>{p.availability} I speak {p.languages}.</p>
    <p><a class="gh" href={p.github} rel="noopener">GitHub: hizzCarlo</a></p>
  </section>

  <p class="credit">Pixel theme music: “Underclocked” by Eric Skiff, licensed under CC BY 4.0.</p>
</main>

<style>
  main { padding-bottom: 0; }

  /* Hero: phone first */
  .hero { position: relative; isolation: isolate; padding: 5.25rem 1.25rem 2.5rem; overflow: clip; }
  .eyebrow { font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--soft); }
  h1 { display: flex; flex-direction: column-reverse; margin-top: 0.5rem; }
  .family {
    font-family: var(--display);
    font-weight: 300;
    font-size: calc(min(21.5vw, 8.5rem) * var(--fs-hero));
    line-height: 0.95;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: transparent;
    -webkit-text-stroke: 1.5px var(--ink);
  }
  .given { font-family: var(--display); font-weight: 800; font-size: calc(1.6rem * var(--fs)); letter-spacing: 0.02em; margin-top: 0.5rem; }

  .figure { position: relative; width: 11.5rem; margin: 0.5rem 0.25rem 0 auto; }
  .portrait {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    border-radius: var(--r-round);
    background: #fff;
    box-shadow: 0 0 0 3px var(--accent), 0 0 0 12px var(--accent-soft);
  }
  .cta {
    position: absolute;
    left: -3.4rem;
    bottom: -1.1rem;
    width: 6.25rem;
    height: 6.25rem;
    border-radius: var(--r-round);
    background: var(--accent);
    color: var(--accent-ink);
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 0.15rem;
    text-align: center;
    text-decoration: none;
    font-family: var(--display);
    font-weight: 800;
    font-size: calc(0.85rem * var(--fs));
    line-height: 1.1;
    box-shadow: 0 0 0 6px var(--ring);
  }
  .cta span { max-width: 4rem; }

  .pitch { margin-top: 2.5rem; max-width: 34ch; font-size: 1.1rem; line-height: 1.55; }
  .enter3d {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    margin-top: 1.1rem;
    min-height: var(--tap);
    padding: 0 1.15rem;
    border: 1px solid var(--accent);
    border-radius: var(--r-pill);
    background: var(--tint);
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.25s, color 0.25s, transform 0.2s;
  }
  .enter3d:hover { background: var(--accent); color: var(--accent-ink); transform: translateY(-2px); }
  .hint { margin-top: 0.9rem; max-width: 34ch; font-size: 0.85rem; color: var(--soft); }

  .thesis {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-top: 1.75rem;
    padding: 1rem 1.25rem 1rem 1rem;
    background: var(--tint);
    border-top: 2px solid var(--accent);
    text-decoration: none;
    clip-path: polygon(0 0, calc(100% - 1.5rem) 0, 100% 1.5rem, 100% 100%, 0 100%);
  }
  .thesis :global(.chart) { width: 5.5rem; flex: none; }
  .thesis-text { display: grid; gap: 0.15rem; font-size: 0.92rem; line-height: 1.35; color: var(--soft); }
  .thesis-text strong { font-family: var(--display); font-size: calc(1.05rem * var(--fs)); color: var(--ink); }
  .thesis-text em { font-style: normal; color: var(--accent-text); font-weight: 500; margin-top: 0.25rem; }

  /* Sections */
  .block { margin: 1.25rem 0.5rem 0; padding: 1.75rem 1rem 1.25rem; scroll-margin-top: 1rem; }
  .block h2 { margin-bottom: 1.25rem; }

  .projects a {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.5rem 1rem;
    align-items: center;
    padding: 1.15rem 0;
    border-top: 1px solid var(--line);
    text-decoration: none;
    min-height: 5rem;
  }
  .projects li:last-child a { border-bottom: 1px solid var(--line); }
  .p-main { display: grid; gap: 0.15rem; }
  .p-kind { font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--accent-text); }
  .p-name { font-family: var(--display); font-weight: 600; font-size: calc(1.3rem * var(--fs)); line-height: 1.25; }
  .p-tag { color: var(--soft); font-size: 0.95rem; }
  .p-stack { display: none; color: var(--soft); font-size: 0.9rem; }
  .p-go {
    grid-column: 2;
    grid-row: 1;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: var(--r-round);
    border: 1px solid var(--line);
    display: grid;
    place-items: center;
    transition: background 0.15s, color 0.15s;
  }
  .projects a:hover .p-go, .projects a:focus-visible .p-go { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }

.projects li[hidden] { display: none; }
  .more {
    margin-top: 1.25rem;
    min-height: var(--tap);
    padding: 0 1.25rem;
    border: 1px solid var(--line);
    border-radius: var(--r-pill);
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .more:hover { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }

  .training { display: grid; gap: 1.1rem; }
  .training li { padding-left: 0.9rem; border-left: 3px solid var(--accent); }
  .t-title { font-weight: 700; line-height: 1.35; }
  .t-by { color: var(--soft); font-size: 0.92rem; }
  .t-when { color: var(--accent-text); font-size: 0.85rem; font-weight: 700; }

  .skills { display: grid; gap: 1.5rem; }
  .skills h3 { font-family: var(--display); font-weight: 600; font-size: calc(1.05rem * var(--fs)); margin: 0 0 0.6rem; }

  .timeline { position: relative; margin: 0; padding: 0 0 0 1.5rem; display: grid; gap: 1.75rem; }
  .timeline::before { content: ''; position: absolute; left: 0.28rem; top: 0.5rem; bottom: 0.5rem; width: 2px; background: var(--line); }
  .timeline li { position: relative; }
  .timeline li::before {
    content: '';
    position: absolute;
    left: -1.5rem;
    top: 0.4rem;
    width: 0.6rem;
    height: 0.6rem;
    border-radius: var(--r-round);
    background: var(--accent);
  }
  .years { font-family: var(--display); color: var(--accent-text); font-size: 0.9rem; }
  .school { font-family: var(--display); font-weight: 600; font-size: calc(1.2rem * var(--fs)); line-height: 1.3; }
  .detail { color: var(--soft); max-width: 40ch; }

  .contact {
    margin: 1.25rem 0.5rem 0.5rem;
    padding: 2.25rem 1.25rem 2.5rem;
    background: var(--accent-glass);
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
    color: var(--accent-ink);
    border-radius: var(--r-lg);
    scroll-margin-top: 1rem;
  }
  .contact h2 { margin-bottom: 0.75rem; }
  .mail {
    display: block;
    font-family: var(--display);
    font-weight: 800;
    font-size: calc(clamp(1.1rem, 5.6vw, 2rem) * var(--fs));
    line-height: 1.2;
    overflow-wrap: anywhere;
    margin-bottom: 0.75rem;
    padding: 0.4rem 0;
  }
  .contact a:focus-visible { outline-color: var(--accent-ink); }
  .credit { margin: 0; padding: 1rem 1.25rem 5.5rem; font-size: 0.8rem; color: var(--soft); text-align: center; }
  .avail { max-width: 44ch; margin-bottom: 0.5rem; }
  .gh { font-weight: 700; display: inline-block; padding: 0.4rem 0; }

  /* Tablet and up */
  @media (min-width: 48rem) {
    .hero { padding: 6rem 2.5rem 3rem; }
    .block { margin: 2rem 1rem 0; padding: 2.5rem 2rem 2rem; }
    .contact { margin: 2rem 1rem 1rem; padding: 3rem 2rem; }
    .skills { grid-template-columns: 1fr 1fr; gap: 2rem; }
    .training { grid-template-columns: 1fr 1fr; gap: 1.5rem 2rem; }
    .p-stack { display: block; text-align: right; }
    .projects a { grid-template-columns: minmax(0, 1fr) 14rem 2.5rem; }
    .p-go { grid-column: auto; grid-row: auto; }
    .p-name { font-size: calc(1.6rem * var(--fs)); }
  }

  /* Desktop */
  @media (min-width: 64rem) {
    .hero {
      display: grid;
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
      grid-template-areas: 'eyebrow figure' 'name figure' 'pitch figure' 'extra figure' 'thesis thesis';
      column-gap: 3rem;
      padding: 8rem 3.5rem 3.5rem;
      min-height: 40rem;
    }
    .eyebrow { grid-area: eyebrow; align-self: end; }
    h1 { grid-area: name; margin-top: 0.75rem; }
    .family { font-size: calc(clamp(5rem, 9.6vw, 9.5rem) * var(--fs-hero)); }
    .given { font-size: calc(2.25rem * var(--fs)); }
    .pitch { grid-area: pitch; font-size: 1.25rem; margin-top: 2rem; }
    .extras { grid-area: extra; }
    .figure { grid-area: figure; width: min(20rem, 100%); margin: 0 auto; align-self: center; }
    .thesis { grid-area: thesis; width: min(26rem, 100%); margin: 3rem 0 0 auto; }
    .thesis :global(.chart) { width: 6.5rem; }
    .cta { left: -4rem; width: 7.25rem; height: 7.25rem; font-size: calc(0.95rem * var(--fs)); }
    .block { margin: 2.5rem 1.25rem 0; padding: 3.5rem 3rem 3rem; }
    .contact { margin: 2.5rem 1.25rem 1.25rem; padding: 4rem 3rem; }
    .mail { font-size: calc(clamp(1.6rem, 3.4vw, 3rem) * var(--fs)); }
  }
</style>
