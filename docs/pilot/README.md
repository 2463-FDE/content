# Pilot: 30 PRs with pstack and the proof rule

Started Dec 4 2026 on this repo only. The question: does working this way (Lauren Tan's pstack, checks before prompts, proof for every claim) keep quality up at speed, and do we actually follow it? The portfolio repo is not in the pilot.

## What every pilot PR does

1. Work through pstack (`/pstack:poteto-mode` for the plan, `/pstack:tdd` for the change, `/pstack:correct` when the owner corrects an agent). Skip only Cursor-only steps, with pstack's `Skipped in Claude Code:` line.
2. Fill the PR template. Every claim in Proof carries its proof.
3. Prove learner-facing changes with the `verify-content` skill (`.claude/skills/verify-content/`), and copy the run folder to `docs/pilot/proof/pr-<n>/`.
4. Run both suites (the Stop hook does this), then audit the PR and append the record:

```bash
python3 docs/pilot/audit_pr.py --pr <n> --append
```

5. The owner reviews and merges. A merge with a principle marked skipped is allowed, but it is counted.

## What the audit records

One JSON line per PR in `log.jsonl`: size, files and lines, criteria IDs, claims and claims without proof, and each principle as `followed`, `skipped: <reason>` or `check by hand`. Short judgment review is always `check by hand`: note the reviewer's minutes and verdict in the record by hand after review.

## Friday read-out

Sum the week's records: claims without proof, principles skipped (and which), fix PRs that followed a pilot PR, and reverts. Plot quality against adherence. Suggested stop line, for the owner to confirm: fixes rise above the pre-pilot rate, fewer than 90% of criteria have a named test, or any principle sits under 80% for two weeks running.

## Proof kept here

`proof/pr-<n>/` holds what each PR's Proof section cites: command output, `run.json`, screenshots.
