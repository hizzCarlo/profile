import { tick } from 'svelte';
import { themeState } from './theme.svelte.js';
import { playExit } from './worldFx.js';

export const worldState = $state({ open: false, revealed: false, busy: false });

let snapshotFn = null;

/** World.svelte registers a snapshot callback for the exit transition. */
export const setSnapshot = (fn) => { snapshotFn = fn; };

export function openWorld() {
  if (worldState.open || worldState.busy) return;
  worldState.revealed = true;
  worldState.open = true;
}

/** Leaves with the theme's exit animation. */
export async function closeWorld() {
  if (!worldState.open || worldState.busy) return;
  worldState.busy = true;
  const close = async () => { worldState.open = false; worldState.revealed = false; await tick(); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) await close();
  else await playExit(themeState.id, { snapshot: () => { try { return snapshotFn?.() ?? null; } catch { return null; } }, close });
  worldState.open = false;
  worldState.revealed = false;
  worldState.busy = false;
}

/** Leaves at once, with no animation (used when a link inside the room navigates to another page). */
export function closeWorldNow() {
  worldState.open = false;
  worldState.revealed = false;
  worldState.busy = false;
}
