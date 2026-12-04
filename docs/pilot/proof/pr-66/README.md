# Proof for claude/weekly-asks-real-model (PR 66)

Captured Dec 4 2026 in a cloud Claude Code session, on commit 8e64b21, before this proof commit (which adds only this folder and one line in `docs/pilot/log.jsonl`).

- `suites.txt`: both suites, plus the PR's own criteria tests by name.
- `builders.txt`: both builders' `--check`.
- `verify-content.txt`: the verify-content skill's serve and doctor ran; drive did not, because this session has no Chromium. Nothing learner-facing is proven in a browser.
- `audit.json`: `docs/pilot/audit_pr.py` on the PR's live body and diff, run with `--body` and `--diff`. `--pr 66` failed here because the script's `REPO` is still `2463-fde/content` (`docs/pilot/audit_pr.py:22`), so the record has `"pr": null` and a `ref`.

Unverified:
- pstack was not used. The plugin was not installed in this session: the request came as a note from another Claude session, and installing a plugin needs Charles's own yes. The audit marks `shared-skills` as followed because the Adherence section has a `Skills used:` line; it does not check that pstack ran.
- Short judgment review: Charles's minutes and verdict, to add by hand after review.
