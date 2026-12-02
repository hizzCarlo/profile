# John Carlo Hizola – profile

SvelteKit 2 + Svelte 5. All content lives in `src/lib/profile.js`.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Deploy on Vercel
1. Push this folder to a GitHub repo.
2. In Vercel: Add New > Project > import the repo. Framework preset: SvelteKit (auto-detected). No settings to change.
3. Click Deploy.

## Themes, colours and music
- Themes (dark, light, cyberpunk, pixel, christmas, halloween) are defined in `src/themes.css` (design tokens),
  `src/lib/themes.js` (3D look, transition, holiday dates) and `src/lib/models.js` (3D models).
- Holiday auto-theme: cyberpunk on Jan 2, pixel on Jan 23, christmas on Dec 20 to 30, halloween on Oct 28 to Nov 5.
  A visitor's manual choice always wins; the "Auto" button in the theme bar goes back to holidays and the device setting.
- Colour wheel (bottom-left) saves per-theme colour overrides in localStorage.
- Music: put `christmas.mp3` / `halloween.mp3` in `static/audio/` (see the README there); otherwise a built-in tune plays.
