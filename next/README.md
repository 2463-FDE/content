# next/: the redesigned site, staged

This folder holds the redesigned FDE program site while it is built one pull request at a time. Nothing on the current site links here yet, so learners keep using the pages they know until the switch.

## What is here now

- `shell.css`, `shell.js`: tokens for light and dark, the top bar, controls, search (`/` or Ctrl+K) and the theme switch.
- `ask.css`, `ask.js`, `ask-context.js`: the Ask side chat. In this staged copy it gives drafted replies and makes no network calls.
- `data.js`: the 50-day program outline that search and Ask read.
- `pages.js`: the pages search can open. A page is listed here in the same pull request that adds it.
- `index.html`: a specimen page that shows the tokens, type, controls, search and Ask.
- `w01d1.html`, `w01d1-data.js`: Week 1 Day 1 in the new design. Both are generated from the current lesson, `weeks/w01/d1.html`, so the text, the predict question and the check never drift from it. After changing that lesson, run `node next/tools/build-w01d1.cjs`.
- `lesson.css`, `lesson.js`, `board/`, `window3d.js`: the lesson layout, the window figure and the 3D flow. three.js is vendored under `assets/vendor/three/0.170.0/`, so the page loads nothing from outside the site.
- `demos.css`, `demos.js`: the lesson's temperature slider and spot-the-problem, drawn in the new design. The live model call stays on the current lesson until sign-in reaches the new site.
- `context/w01d1.md`: what Ask knows about the day.
- `dayvideo.js`, `tools/w01d1-video.part.html`: the day's video player. Videos are hosted outside git; the player is only built in when `tools/media.json` names their address, and until then the page shows a placeholder.

## Rollout order

1. Shell and tokens (this folder as it stands).
2. Curriculum page and the Week 1 Day 1 lesson, with the day's video hosted outside git.
3. Client page.
4. AI news brief.
5. The remaining lessons, week by week.
6. The study-assistant backend for Ask, once its keys exist.
7. Switching the home page to the new site.

## Viewing it

Serve the repository root with any static server and open `/next/index.html`, or `/next/w01d1.html` for the new lesson. Until the other lessons land, a day picked in search opens the current site's lesson.

## Checks

`node --test tests/next-shell.test.cjs` checks that every colour token has dark values for both the system setting and the theme switch, that focus, reduced motion and print are handled, that nothing calls an outside host, that no private names appear, that every page has a language, a title, a skip link to its main area and one heading, and that the Day 1 page matches the current lesson (`node next/tools/build-w01d1.cjs --check`).
