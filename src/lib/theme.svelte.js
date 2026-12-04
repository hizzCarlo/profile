import { themeById, seasonalTheme, systemTheme, THEME_IDS } from './themes.js';
import { runFx } from './themeFx.js';
import { applyCustomColors } from './customColors.svelte.js';

export const themeState = $state({ id: 'dark', busy: false, holiday: true });

const dayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

function prefs() {
  let saved = null, day = null, holiday = true;
  try {
    saved = localStorage.getItem('theme');
    day = localStorage.getItem('themeDay');
    holiday = localStorage.getItem('holidayAuto') !== 'off';
  } catch {}
  if (saved === 'scifi') saved = 'cyberpunk';
  return { saved: THEME_IDS.includes(saved) ? saved : null, day, holiday };
}

/** Reads the theme the inline script in app.html already applied. */
export function syncTheme() {
  themeState.id = themeById(document.documentElement.getAttribute('data-theme')).id;
  themeState.holiday = prefs().holiday;
  applyCustomColors(themeState.id);
}

function commit(id, manual) {
  document.documentElement.setAttribute('data-theme', id);
  themeState.id = id;
  if (manual) {
    try {
      localStorage.setItem('theme', id);
      localStorage.setItem('themeDay', dayKey()); // a manual pick holds for the rest of today, even on a holiday
    } catch {}
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', themeById(id).chrome);
  applyCustomColors(id);
}

/** manual = the visitor picked it (saved). Otherwise it was applied by the holiday setting (not saved). */
export async function changeTheme(id, origin, manual = true) {
  if (themeState.busy) return;
  if (id === themeState.id) return commit(id, manual);
  const T = themeById(id);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return commit(id, manual);
  themeState.busy = true;
  await runFx(T, origin || { x: innerWidth - 40, y: innerHeight - 40 }, () => commit(id, manual));
  themeState.busy = false;
}

/** The holiday setting: on by default. On a holiday date it switches the theme automatically. */
export async function setHolidayAuto(on, origin) {
  themeState.holiday = on;
  try {
    localStorage.setItem('holidayAuto', on ? 'on' : 'off');
    if (on) localStorage.removeItem('themeDay'); // turning it on hands today back to the holiday theme
  } catch {}
  const { saved } = prefs();
  const season = seasonalTheme();
  const target = on ? season || (saved ?? themeState.id) : saved ?? systemTheme();
  if (target !== themeState.id) await changeTheme(target, origin, false);
}
