# Proof for the pilot harness PR

Captured Dec 4 2026 in a cloud Claude Code session (Claude Code 2.1.336) on this branch.

- `pstack-install.txt`: pstack 0.15.51 installed from the `cursor-plugins` marketplace at commit aa9d1df, scope project, enabled.
- `hooks.txt`: each hook run with the stdin shape the hooks docs give; exit 2 blocks or reports, exit 0 lets the step through.
- `stop-hook-catches-past-mistake.txt`: the Stop hook fails the stop when #103's old brand line is put back in `auth.js`.
- `naming-ratchet-catches-past-mistake.txt`: the new ratchet test fails on the same change (231 uses, baseline 230).
- `verify-skill-serve-doctor-stop.txt`: the verify skill's serve, doctor and stop, and the reason drive could not run here (no Chromium in this container).
- `suites.txt`: both suites on the final tree.

The hooks were run by hand, not fired by a live session. The first pilot PR made in a session opened in this repo is the first live proof.
