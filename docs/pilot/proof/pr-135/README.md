# Proof for claude/desk-ai-usage (PR 135)

Captured Dec 4 2026 in a cloud Claude Code session (no browser in it), with pstack 0.15.51 installed from the `cursor-plugins` marketplace at aa9d1df, scope project.

- `red-green.txt`: the card's test file run against main (fails, no card) and on this branch (12 of 12 pass).
- `suites.txt`: both suites on this branch, before this proof commit (which adds only this folder).
- `builders.txt`: both builders' `--check`.
- `verify-content.txt`: the verify-content skill's serve and doctor on this branch, and why drive could not run here.
- `audit.json`: `docs/pilot/audit_pr.py` on this branch's own diff (main...2ff5b5a) and PR body. pr is set to 135 by hand, since the audit ran with --body and --diff.
