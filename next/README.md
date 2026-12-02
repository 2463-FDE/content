# next/: the redesigned site, staged

This folder holds the redesigned FDE program site while it is built one pull request at a time. Nothing on the current site links here yet, so learners keep using the pages they know until the switch.

## What is here now

- `shell.css`, `shell.js`: tokens for light and dark, the top bar, controls, search (`/` or Ctrl+K) and the theme switch.
- `ask.css`, `ask.js`, `ask-context.js`: the Ask side chat. In this staged copy it gives drafted replies and makes no network calls.
- `data.js`: the 50-day program outline that search and Ask read.
- `pages.js`: the pages search can open. A page is listed here in the same pull request that adds it.
- `index.html`: a specimen page that shows the tokens, type, controls, search and Ask.

## Rollout order

1. Shell and tokens (this folder as it stands).
2. Curriculum page and the Week 1 Day 1 lesson, with the day's video hosted outside git.
3. Client page.
4. AI news brief.
5. The remaining lessons, week by week.
6. The study-assistant backend for Ask, once its keys exist.
7. Switching the home page to the new site.

## Viewing it

Serve the repository root with any static server and open `/next/index.html`. Until the new lesson pages land, a day picked in search opens the current site's lesson.

## Checks

`node --test tests/next-shell.test.cjs` checks that every colour token has dark values for both the system setting and the theme switch, that focus, reduced motion and print are handled, that nothing calls an outside host, that no private names appear, and that every page has a language, a title, a skip link and one heading.
