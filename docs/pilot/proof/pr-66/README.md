# Proof for claude/weekly-asks-real-model (PR 66)

Captured Dec 4 2026 in a cloud Claude Code session. Suites and builders first ran on commit 8e64b21; the pstack pass re-ran them after its test change (`pstack.txt`).

- `suites.txt`: both suites, plus the PR's own criteria tests by name.
- `builders.txt`: both builders' `--check`.
- `verify-content.txt`: the verify-content skill's serve and doctor ran; drive did not, because this session has no Chromium. Nothing learner-facing is proven in a browser.
- `audit.json`: `docs/pilot/audit_pr.py --pr 66`, run with the fix from PR 136 (`REPO = "fde-program/content"`), on the PR as it stood at commit 28d0408, after the pstack pass. It replaces an earlier run that had to use `--body` and `--diff` and recorded `"pr": null`.

- `pstack.txt`: the pstack pass (installed at the reviewed commit aa9d1df, Charles's yes Dec 4). It holds the criteria tests passing here and failing on main, which old phrases each week had, and the full suites after the test change.

pstack steps followed (Feature playbook, `poteto-mode/playbooks/feature.md`):
- Step 3, throughput checkpoint: blocking first step was the Day 5 merge with main; independent work n/a (one content branch); shared state is `weeks/w01/d5.html`, which main had also rewritten, so it was merged by hand; one worker, because the change is one lesson week.
- Step 5, verify on the matching surface: inconclusive. The surface is a browser, and verify-content `drive` has no Chromium here (`verify-content.txt`). Flagged, not passed.
- `principle-test-behavior-not-implementation`: two tests changed. The bearer-header test no longer pins the variable name `t`. The weeks 3-6 test now bans the phrases main actually had (`inert enterprise-tool integration`, `no provider call`); before, it passed on main for week 4, so it proved nothing there.
- `principle-prove-it-works`: the criteria tests were run against main to show they fail without this change (`pstack.txt`).

pstack steps skipped, with why:
- Step 4, delegate code-writing to a subagent or `arena`: the code was written before pstack was installed. Review separation comes from Charles's short judgment review instead.
- Step 6, rebase into small commits: already small, one commit per step.
- Step 7, `interrogate`: the contested choice (Day 5 parity line and the real-model deliverable) is Charles's content call, not a design to argue out here.
- Step 8, pstack's Opening a PR: our PR template and proof rule come first; the PR stays a draft.
- `/deslop` (cursor-team-kit, not installed) and the shipping, autopilot-full, worktree-cleanup, make-bot-ui and setup-pstack playbooks: not used, by the limits Charles set.

Unverified:
- Learner-facing pages in a browser (no Chromium).
- Short judgment review: Charles's minutes and verdict, to add by hand after review.
