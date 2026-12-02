# Week 10 evidence index — rollout, showcase, and handoff

- **Status:** approved curriculum transfer; external execution prohibited
- **Prepared:** 2026-10-14
- **Primary curriculum record:** [`w10-source-excerpt.md`](w10-source-excerpt.md) — verbatim Week 10 section of the approved curriculum record
- **Supporting curriculum record:** RevPro additions record, Week 10 entries 34–37 (included in the same excerpt)
- **Reconciliation record:** 2026-10-13 target-state scout report (program-owner record, not published). Findings used here: the derivative defines W9 as AI security & hardening and W10 as wrap-up, rollout & client showcase; W9–W10 had no reading pages; the client rebranded to "LTM Limited (Formerly LTIMindtree Limited)"; no provisioning, deployment, or external action is authorized.

## Day-by-day transfer

| Day | Approved topic | Required artifact | Scope boundary |
|---|---|---|---|
| D1 | Production rollout planning, NFR verification, decision consolidation, risk, estimation | Reversible cutover plan and workload-placement memo schema | Planning/simulation only; dated provider inputs in [`w10d1-provider-paths.md`](w10d1-provider-paths.md) |
| D2 | Rollout execution, regression, performance, merge/integration, observability, security sign-off | Frozen-candidate release rehearsal | No real merge, deployment, accounts, or infrastructure |
| D3 | Rollback, smoke tests, failure drills, documentation, runbooks, environment and access docs | Handoff package and locally rehearsed operating path | No credentials or external environments |
| D4 | Freeze, readiness review, handoff narrative, capstone dry run, peer review | Frozen demo candidate and readiness record | Exceptions need defined authority and rerun evidence |
| D5 | Executive readout, demo, architecture and cloud-placement defense, sign-off, toolkit | Client showcase and final handoff package | Showcase uses local/simulated evidence; no publication or external send |

## Claim policy

Week 10 teaches a production-shaped decision and handoff process without representing that production activity occurred. Every route repeats the no-deployment boundary where it matters. The two-cloud memo uses shared fields—workload, volume, data boundary, dependency, cost assumption, portability, egress, lock-in, confidence, and flip conditions—so verified data can be integrated without rewriting the lesson.

## Exact evidence gap

Dated provider workload and exit-term evidence now lives in [`w10d1-provider-paths.md`](w10d1-provider-paths.md) and [`w10d5-provider-paths.md`](w10d5-provider-paths.md) (index: [`../w08-w10-production-wave.md`](../w08-w10-production-wave.md)). The showcase still defends method, assumptions, unknowns, and flip conditions; it never asserts a predetermined provider winner or invents client facts.

## Lesson-fix recheck 2026-12-02

- **W10 D3 replay as an operation.** Apache Kafka 4.4 "Basic Kafka Operations": resetting consumer group offsets requires that "the consumer instances are inactive"; `--dry-run` is the default and only displays the offsets to reset, `--execute` applies them, and a scope (`--all-topics` or `--topic`) is required. A reset re-delivers every record after the reset point, so the lesson requires replay to be duplicate-safe through the per-event outcome marker taught in Week 6 Day 2. Source: https://kafka.apache.org/44/operations/basic-kafka-operations/ (accessed 2026-12-02). Expand-then-contract migrations are taught as practice, not as a vendor claim.
- **W10 D1, D2, D4 wording.** Correctness (reconciliation) joins the NFR list; the risk register asks for the data retention and replay window the rollback depends on and repeats Week 9's acceptance rule (authorized stakeholder, recorded rationale, review date); a fix under freeze is a new candidate; Day 4 gives a worked example of which evidence an exception restarts. No external claim.
- **W10 D5 exit terms.** See [`w10d5-provider-paths.md`](w10d5-provider-paths.md). HANDOFF-10-05 now states the Day 3 ten-minute receiver bar still applies (author decision to confirm).
