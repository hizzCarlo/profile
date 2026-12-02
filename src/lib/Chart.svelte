<script>
  // Illustration only: one member contributes far less than the rest.
  let { compact = false } = $props();
  const bars = [
    { label: 'A', h: 78 },
    { label: 'B', h: 64 },
    { label: 'C', h: 12, flagged: true },
    { label: 'D', h: 71 }
  ];
</script>

<div class="chart" class:compact aria-hidden={compact ? 'true' : undefined}>
  {#each bars as b, i}
    <div class="col">
      <div class="bar" class:flagged={b.flagged} style="--h:{b.h}%; --d:{i * 90}ms"></div>
      {#if !compact}<span>{b.label}</span>{/if}
    </div>
  {/each}
</div>

<style>
  .chart { display: flex; align-items: flex-end; gap: 0.75rem; height: 9rem; }
  .chart.compact { height: 3.25rem; gap: 0.35rem; }
  .col {
    flex: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    text-align: center;
    font-family: var(--display);
    font-size: 0.9rem;
    color: var(--soft);
  }
  .bar {
    height: var(--h);
    background: var(--bar);
    border-radius: 0.2rem 0.2rem 0 0;
    transform-origin: bottom;
    animation: grow 700ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
    animation-delay: var(--d);
  }
  .bar.flagged { background: var(--accent); }
  .col span { margin-top: 0.4rem; }
  @keyframes grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
</style>
