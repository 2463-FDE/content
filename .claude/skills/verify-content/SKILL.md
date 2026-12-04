---
name: verify-content
description: Drive the FDE program content site (static HTML lesson pages, the curriculum hub, the sign-in card, cloud-path picker and comprehension checks) in a real browser the way a learner does, and capture proof. Use before you claim a learner-facing change works, and for the Proof section of every pilot PR.
---

# Verify the FDE program content site

The site is static HTML served by GitHub Pages (`README.md`: "Zero build step, zero dependencies"). A learner touches it in a browser. Every page loads `assets/js/roster.js`, which points at the backend Worker `fde-backend.jestercharles.workers.dev`, and `assets/js/auth.js`, which shows a sign-in card until a code is accepted. `control.mjs` serves this checkout on 127.0.0.1, stubs the Worker inside the browser (a real production boundary) and blocks every other outside request, so a run never touches learners' data.

Feature map: `features/README.md`. Drive the feature that matches your change, and every entry point it lists.

## Launch

```bash
export VERIFY_CONTENT_STATE="${TMPDIR:-/tmp}/verify-content"   # two runs side by side need two values
node .claude/skills/verify-content/control.mjs serve > "$VERIFY_CONTENT_STATE.log" 2>&1 &
until grep -q READY "$VERIFY_CONTENT_STATE.log"; do sleep 0.2; done; cat "$VERIFY_CONTENT_STATE.log"
```

Ready means the log line `READY http://127.0.0.1:<port>/ pid=<pid> root=<this checkout>`. Files are read live, so there is no build and no seed step. The browser needs Playwright (`npm root -g` must hold `playwright`) and a Chromium it can launch: Playwright's own, or set `CHROME_PATH` to an installed Chrome or Chromium.

## Doctor

```bash
node .claude/skills/verify-content/control.mjs doctor
```

Passes only when the server pid is alive, it serves this checkout (header `x-verify-root`), `index.html` answers 200 with a `<title>`, and it prints the git rev. A `served rev differs` note means you are looking at uncommitted edits, which is usually what you want. Run it first whenever a drive fails strangely.

## Drive

```bash
node .claude/skills/verify-content/control.mjs drive --path <page> [--sign-in] --step '<verb ...>' [--step ...] [--out <dir>]
```

`--sign-in` signs in through the real card with the synthetic code `SYNTHETIC-LEARNER` (the Worker stub accepts only that code; any other code gets the real "wasn't recognized" path). Each `--step` is one action, run in order, and the run stops at the first failure:

- `goto path="weeks/w01/d1.html"`
- `click role=button name="Sign in"`, `click text="Next"`, `click css="[data-modal=quiz-modal]"`
- `fill label="Access code" value="WRONG"`
- `check role=radio name="GCP"`, `press key=Escape`, `wait ms=300`
- `expect role=heading name="Curriculum hub"`, `expect text="answered"`, `expect-not text="2463"`
- `shot name=after`, `aria name=after`, `storage key=fde_results`

Handles: prefer `role=`+`name=` and `label=`; use `css=` only for a data attribute the page already has (`data-modal`, `data-cloud`). Add `exact=true` to match a name exactly and `nth=N` for the Nth match.

## Evidence

Each drive writes to `--out`, or `$VERIFY_CONTENT_STATE/evidence/<timestamp>/`: `run.json` (every step with pass or fail, the URL, git rev, each Worker call, each blocked outside request and every console error), a screenshot and ARIA snapshot per `shot`/`aria` step, and `final.png` plus `final.aria.txt` (or `failed.*`). For a PR, copy the run folder to `docs/pilot/proof/pr-<n>/` and cite `run.json` and the screenshot in the Proof section.

Proof standards: drive the learner's path (the card, the buttons, the picker), never set `localStorage` or call page functions to fake a state. Capture the action and the state after it, and the stored side effect (`storage key=...`) as well as what is visible. `run.json` must show `"blocked": []` or explain each entry, and no console errors you did not expect.

## Cleanup

```bash
node .claude/skills/verify-content/control.mjs stop
```

Stops only the pid in `$VERIFY_CONTENT_STATE/server.json` and removes that file. Evidence stays under `$VERIFY_CONTENT_STATE/evidence/`. The browser closes at the end of every drive.

## Helpers

`control.mjs` is the only helper: `serve`, `doctor`, `drive`, `stop`, as above. Run `node .claude/skills/verify-content/control.mjs` with no command for usage.

## Status of this skill

Generated with pstack's `create-verification-skill` on Dec 4 2026. `serve`, `doctor` and `stop` ran end to end in the cloud session that made it. `drive` did not: that container has Playwright 1.63 but no Chromium, and its network refused every browser download. The handles in `features/` come from the page source (`assets/js/auth.js`, `assets/js/cloud-path.js`, `assets/js/quiz.js`, `weeks/w01/d1.html`), not from a run. Until `drive` runs once where Chromium exists, treat those recipes as drafts, and say so in your Proof.
