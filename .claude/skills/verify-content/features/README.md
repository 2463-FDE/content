# FDE program content site verification map

This directory is the maintained source for verifying what a learner sees on the content site. Read this index before driving, then use the matching feature file as the recipe. Keep it current with pstack's `maintain-verification-skill` when a page changes.

## Baseline preconditions

- A server from `control.mjs serve` serves this checkout, and `control.mjs doctor` passes.
- Every drive starts in a fresh browser with empty `localStorage`, so the learner is signed out.
- The Worker stub accepts the code `SYNTHETIC-LEARNER` only. No other seed data exists or is needed.
- Never drive an instance that this run did not start.

## Driving conventions

- Pages are paths under the repo root, such as `index.html` or `weeks/w01/d1.html`.
- Use `--sign-in` for any page behind the sign-in card. It signs in through the card, not by writing storage.
- Prefer roles and accessible names over CSS. `css=` is for data attributes the page already uses.
- One drive is one learner session. A later drive starts signed out again.

## Proof and skip reporting

- Capture the action and the state after it: a `shot` and an `aria` step after the key action.
- For anything a learner saves, add a `storage key=...` step so the stored value is in `run.json`.
- Record the feature ID and entry point with the evidence folder you cite.
- Report an entry point you could not reach with the step that failed and the unmet precondition.
- Never report an entry point as verified through a different one.

## Feature entry contract

Each feature file starts with an H1 and one paragraph on what the learner sees. Then exactly four H2s in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with control.mjs` (starting with `Preconditions:`), and `Gotchas`. Keep implementation detail out; name only learner paths, stable handles, required state, commands and observable proof.

## Features

- [Sign-in card](./sign-in.md): the card on every page, a wrong code, a good code, the badge and log out.
- [Daily reading and its check](./daily-reading-check.md): a Week 1 day page, its comprehension check, grading and the saved result.
- [Cloud path picker](./cloud-path.md): choosing AWS, GCP or Both on the hub, the shared `?cloud=` link and what the choice changes.
