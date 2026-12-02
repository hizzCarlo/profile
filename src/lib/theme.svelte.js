import { themeById, autoTheme } from './themes.js';
import { runFx } from './themeFx.js';
import { applyCustomColors } from './customColors.svelte.js';

export const themeState = $state({ id: 'dark', mode: 'auto', busy: false });

/** Reads the theme the inline script in app.html already applied. */
export function syncTheme() {
  const de = document.documentElement;
  themeState.id = themeById(de.getAttribute('data-theme')).id;
  themeState.mode = de.getAttribute('data-theme-mode') === 'manual' ? 'manual' : 'auto';
  applyCustomColors(themeState.id);
}

function commit(id, mode) {
  const de = document.documentElement;
  de.setAttribute('data-theme', id);
  de.setAttribute('data-theme-mode', mode);
  themeState.id = id;
  themeState.mode = mode;
  try {
    if (mode === 'manual') {
      localStorage.setItem('theme', id);
      localStorage.setItem('themeMode', 'manual');
    } else {
      localStorage.removeItem('theme');
      localStorage.setItem('themeMode', 'auto');
    }
  } catch {}
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', themeById(id).chrome);
  applyCustomColors(id);
}

/** mode 'manual' = the visitor picked it; 'auto' = holiday or device setting. */
export async function changeTheme(id, origin, mode = 'manual') {
  if (themeState.busy) return;
  if (id === themeState.id) return commit(id, mode);
  const T = themeById(id);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return commit(id, mode);
  themeState.busy = true;
  await runFx(T, origin || { x: innerWidth - 40, y: innerHeight - 40 }, () => commit(id, mode));
  themeState.busy = false;
}

export function useAuto(origin) {
  return changeTheme(autoTheme(), origin, 'auto');
}
