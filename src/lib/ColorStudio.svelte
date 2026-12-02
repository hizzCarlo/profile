<script>
  import { THEMES, themeById } from '$lib/themes.js';
  import { themeState } from '$lib/theme.svelte.js';
  import {
    TARGETS, customState, getMeta, setTarget, resetTarget, resetTheme, parseColor,
    hexToRgb, rgbToHsv, hsvToHex, contrast, blend
  } from '$lib/customColors.svelte.js';

  let open = $state(false);
  let root = $state();
  let wheel = $state();
  let targetId = $state('accent');
  let h = $state(0);
  let s = $state(1);
  let v = $state(1);
  let a = $state(1);
  let hexText = $state('#ffffff');
  let swatches = $state({});
  let ratios = $state({ ink: 0, soft: 0 });

  const target = $derived(TARGETS.find((t) => t.id === targetId));
  const hex = $derived(hsvToHex(h, s, v));
  const hueHex = $derived(hsvToHex(h, 1, 1));

  function currentOf(t) {
    const meta = getMeta(themeState.id)[t.id];
    if (meta) return meta;
    if (t.id === 'bg') return { hex: themeById(themeState.id).fxColor, a: 1 };
    const c = parseColor(getComputedStyle(document.documentElement).getPropertyValue(t.read));
    return c || { hex: '#ffffff', a: 1 };
  }
  function load() {
    const c = currentOf(target);
    [h, s, v] = rgbToHsv(...hexToRgb(c.hex));
    a = c.a ?? 1;
    hexText = c.hex;
  }
  function refresh() {
    const sw = {};
    TARGETS.forEach((t) => (sw[t.id] = currentOf(t).hex));
    swatches = sw;
    const meta = getMeta(themeState.id);
    const bgRep = meta.bg?.hex || themeById(themeState.id).fxColor;
    const pn = meta.panels ? { hex: meta.panels.hex, a: meta.panels.a } : parseColor(getComputedStyle(document.documentElement).getPropertyValue('--glass'));
    const under = pn ? blend(pn.hex, pn.a, bgRep) : bgRep;
    ratios = {
      ink: contrast(currentOf(TARGETS[0]).hex, under),
      soft: contrast(currentOf(TARGETS[1]).hex, under)
    };
  }

  // keep the picker in step with the theme, the chosen target, and resets
  $effect(() => {
    themeState.id;
    targetId;
    customState.v;
    if (open) {
      refresh();
    }
  });
  $effect(() => {
    themeState.id;
    targetId;
    if (open) load();
  });

  let raf = 0;
  function apply() {
    hexText = hex;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => setTarget(themeState.id, targetId, hex, a));
  }

  function fromPointer(e) {
    const r = wheel.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const rad = r.width / 2;
    s = Math.min(1, Math.hypot(dx, dy) / rad);
    h = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    apply();
  }
  function down(e) {
    wheel.setPointerCapture(e.pointerId);
    fromPointer(e);
  }
  function move(e) {
    if (e.buttons || e.pointerType === 'touch') fromPointer(e);
  }
  function key(e) {
    const step = e.shiftKey ? 10 : 3;
    if (e.key === 'ArrowLeft') h = (h - step + 360) % 360;
    else if (e.key === 'ArrowRight') h = (h + step) % 360;
    else if (e.key === 'ArrowUp') s = Math.min(1, s + step / 100);
    else if (e.key === 'ArrowDown') s = Math.max(0, s - step / 100);
    else return;
    e.preventDefault();
    apply();
  }
  function onHex(e) {
    const t = e.currentTarget.value.trim();
    hexText = t;
    if (/^#?[0-9a-fA-F]{6}$/.test(t)) {
      const c = t.startsWith('#') ? t : '#' + t;
      [h, s, v] = rgbToHsv(...hexToRgb(c));
      apply();
    }
  }
  function onKey(e) {
    if (e.key === 'Escape' && open) open = false;
  }
  function onDown(e) {
    if (open && root && !root.contains(e.target)) open = false;
  }

  const mx = $derived(50 + 50 * s * Math.sin((h * Math.PI) / 180));
  const my = $derived(50 - 50 * s * Math.cos((h * Math.PI) / 180));
  const customised = $derived(customState.v >= 0 && Object.keys(getMeta(themeState.id)).length > 0);
</script>

<svelte:window onkeydown={onKey} onpointerdown={onDown} />

<div class="studio" bind:this={root}>
  {#if open}
    <section class="panel" aria-label="Customize colors">
      <header>
        <h2>Colors <small>for {themeById(themeState.id).label}</small></h2>
        <button type="button" class="x" aria-label="Close" onclick={() => (open = false)}>×</button>
      </header>

      <div class="targets" role="radiogroup" aria-label="What to recolor">
        {#each TARGETS as t}
          <button type="button" role="radio" aria-checked={targetId === t.id} class="chip" onclick={() => (targetId = t.id)}>
            <i style="background:{swatches[t.id] || '#888'}"></i>{t.label}
          </button>
        {/each}
      </div>

      <div
        class="wheel"
        bind:this={wheel}
        role="slider"
        tabindex="0"
        aria-label="Color wheel. Arrow keys change hue and saturation."
        aria-valuetext={hex}
        aria-valuenow={Math.round(h)}
        aria-valuemin="0"
        aria-valuemax="360"
        style="--v:{v}"
        onpointerdown={down}
        onpointermove={move}
        onkeydown={key}
      >
        <span class="dot" style="left:{mx}%; top:{my}%; background:{hex}"></span>
      </div>

      <label class="row">Brightness
        <input type="range" min="0" max="1" step="0.01" bind:value={v} oninput={apply} style="--track:linear-gradient(90deg,#000,{hueHex})" />
      </label>
      {#if target.alpha}
        <label class="row">Opacity
          <input type="range" min="0.05" max="1" step="0.01" bind:value={a} oninput={apply} style="--track:linear-gradient(90deg,transparent,{hex})" />
        </label>
      {/if}

      <label class="row hexrow">Hex
        <input class="hex" type="text" value={hexText} oninput={onHex} maxlength="7" spellcheck="false" autocomplete="off" />
        <i class="prev" style="background:{hex}; opacity:{target.alpha ? a : 1}"></i>
      </label>

      <p class="ratio" class:bad={ratios.ink < 4.5 || ratios.soft < 4.5}>
        Text contrast on panels: <b>{ratios.ink.toFixed(1)}:1</b>, secondary <b>{ratios.soft.toFixed(1)}:1</b>.
        {ratios.ink < 4.5 || ratios.soft < 4.5 ? 'Too low to read comfortably. Aim for 4.5:1 or more.' : 'Readable.'}
      </p>

      <div class="actions">
        <button type="button" onclick={() => { resetTarget(themeState.id, targetId); load(); }}>Reset this color</button>
        <button type="button" onclick={() => { resetTheme(themeState.id); load(); }} disabled={!customised}>Reset all for this theme</button>
      </div>
      <p class="hint">Colors are saved on this device, separately for each theme.</p>
    </section>
  {/if}

  <button type="button" class="fab" aria-expanded={open} aria-label="Customize colors" onclick={() => (open = !open)}>
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.2-4-7.8-9-7.8z" />
      <circle cx="7.5" cy="11" r="1" fill="currentColor" /><circle cx="10.5" cy="7.2" r="1" fill="currentColor" /><circle cx="15" cy="7.8" r="1" fill="currentColor" />
    </svg>
  </button>
</div>

<style>
  /* The studio uses fixed colours on purpose, so a bad colour choice can never make it unreadable. */
  .studio { position: fixed; z-index: 30; left: 0.75rem; bottom: calc(5.25rem + env(safe-area-inset-bottom)); }
  .fab {
    width: 3rem; height: 3rem; display: grid; place-items: center; padding: 0;
    border: 1px solid rgba(255, 255, 255, 0.3); border-radius: 50%;
    background: #12171f; color: #f1f5fa; cursor: pointer; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
  }
  .panel {
    position: absolute; left: 0; bottom: 3.6rem;
    width: min(21rem, calc(100vw - 1.5rem)); max-height: min(72vh, 36rem); overflow: auto;
    padding: 1rem; background: #12171f; color: #f1f5fa; border: 1px solid rgba(255, 255, 255, 0.25);
    border-radius: 1rem; box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5); font: 0.9rem/1.4 system-ui, sans-serif;
  }
  header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem; }
  h2 { margin: 0; font: 700 1rem system-ui, sans-serif; }
  .panel h2 { text-transform: none !important; letter-spacing: 0 !important; animation: none !important; font-family: system-ui, sans-serif !important; font-size: 1rem !important; }
  .panel h2::after { display: none !important; }
  h2 small { font-weight: 500; color: #b7c2d3; margin-left: 0.3rem; }
  .x { width: 2.2rem; height: 2.2rem; border: 0; border-radius: 50%; background: #243040; color: #f1f5fa; font-size: 1.3rem; cursor: pointer; }
  .targets { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-bottom: 0.9rem; }
  .chip { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.2rem; padding: 0 0.7rem 0 0.45rem; border: 1px solid #3a4658; border-radius: 999px; background: transparent; color: #f1f5fa; font: inherit; font-size: 0.82rem; cursor: pointer; }
  .chip i { width: 1rem; height: 1rem; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.5); }
  .chip[aria-checked='true'] { background: #f1f5fa; color: #12171f; border-color: #f1f5fa; }

  .wheel {
    position: relative; width: 11.5rem; aspect-ratio: 1; margin: 0 auto 0.9rem; border-radius: 50%; touch-action: none; cursor: crosshair;
    background: radial-gradient(closest-side, #fff, rgba(255, 255, 255, 0)), conic-gradient(hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(360 100% 50%));
  }
  .wheel::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: #000; opacity: calc(1 - var(--v)); pointer-events: none; }
  .wheel:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
  .dot { position: absolute; z-index: 1; width: 1.3rem; height: 1.3rem; margin: -0.65rem 0 0 -0.65rem; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 0 1.5px #000, 0 2px 6px rgba(0, 0, 0, 0.5); pointer-events: none; }

  .row { display: grid; grid-template-columns: 5.2rem 1fr auto; align-items: center; gap: 0.6rem; margin-bottom: 0.6rem; }
  input[type='range'] { width: 100%; height: 1.4rem; -webkit-appearance: none; appearance: none; background: transparent; }
  input[type='range']::-webkit-slider-runnable-track { height: 0.9rem; border-radius: 999px; background: var(--track), repeating-conic-gradient(#666 0 25%, #999 0 50%) 0 0 / 10px 10px; }
  input[type='range']::-moz-range-track { height: 0.9rem; border-radius: 999px; background: var(--track), repeating-conic-gradient(#666 0 25%, #999 0 50%) 0 0 / 10px 10px; }
  input[type='range']::-webkit-slider-thumb { -webkit-appearance: none; width: 1.4rem; height: 1.4rem; margin-top: -0.25rem; border-radius: 50%; background: #fff; border: 2px solid #000; }
  input[type='range']::-moz-range-thumb { width: 1.2rem; height: 1.2rem; border-radius: 50%; background: #fff; border: 2px solid #000; }
  .hexrow { grid-template-columns: 5.2rem 1fr 2.2rem; }
  .hex { min-height: 2.4rem; padding: 0 0.6rem; border: 1px solid #3a4658; border-radius: 0.5rem; background: #0a0e14; color: #f1f5fa; font: 0.95rem ui-monospace, monospace; }
  .prev { width: 2.2rem; height: 2.2rem; border-radius: 0.5rem; border: 1px solid rgba(255, 255, 255, 0.5); }

  .ratio { margin: 0.5rem 0; color: #cdd7e5; }
  .ratio.bad { color: #ffb4a8; }
  .actions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .actions button { min-height: 2.4rem; padding: 0 0.8rem; border: 1px solid #3a4658; border-radius: 0.5rem; background: #1b2431; color: #f1f5fa; font: inherit; cursor: pointer; }
  .actions button:disabled { opacity: 0.5; cursor: default; }
  .hint { margin: 0.6rem 0 0; color: #9eabbf; font-size: 0.8rem; }

  @media (min-width: 48rem) { .studio { left: 1.25rem; bottom: 1.25rem; } }
</style>
