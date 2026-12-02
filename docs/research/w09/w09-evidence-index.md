# Week 9 evidence index — AI security, governance, and hardening

- **Status:** approved curriculum transfer; provider-objective seam closed by the 2026-10-27 production wave ([`../w08-w10-production-wave.md`](../w08-w10-production-wave.md))
- **Prepared:** 2026-10-14
- **Primary curriculum record:** [`w09-source-excerpt.md`](w09-source-excerpt.md) — verbatim Week 9 section of the approved curriculum record
- **Reconciliation record:** 2026-10-13 target-state scout report (program-owner record, not published). Findings used here: the derivative defines W9 as AI security & hardening and W10 as wrap-up, rollout & client showcase; W9–W10 had no reading pages; the client rebranded to "LTM Limited (Formerly LTIMindtree Limited)"; no provisioning, deployment, or external action is authorized.
- **Inherited security evidence:** `docs/research/w09/archive-week8-security/w08d1.md`, `w08d2.md`, `w08d4.md`, and `w08d5.md` (preserved historical filenames; Week 9 now owns security/governance)

## Day-by-day transfer

| Day | Approved topic | Evidence used by the lesson | Scope boundary |
|---|---|---|---|
| D1 | AI threat model: prompt injection, leakage, poisoning, tool misuse | Preserved threat taxonomy, Week 8 reliability evidence, and delivered-system artifacts | One bounded hardening slice; no generic enterprise audit |
| D2 | RBAC, MCP auth, least privilege, PII, secrets, coding-agent guardrails | Preserved prompt-injection architecture plus the approved Week 9 topic list | Provider-neutral; downstream enforcement, not model judgement |
| D3 | Compliance mapping, audit trails, explainability, human oversight, cross-cloud trust | Approved Week 9 topic list and client control-evidence method | No legal conclusion; applicability and provider services need verified evidence |
| D4 | CI security checks, secrets scanning, guardrail comparison, audit, red team | Preserved security research plus the approved audit/red-team milestone | Safe fixtures and local checks only; provider columns stay blank |
| D5 | Audit/remediation, compliance map, readout, certification selection | Approved Friday milestone | Certification-objective mapping is not in this lane |

## Claim policy

The pages make no current provider-service, price, or certification-objective claim. They define neutral decision fields so the parallel AWS/GCP evidence lane can populate a stable integration seam later. Named regulations are curriculum comparison topics, not legal advice or a claim of applicability.

## Exact evidence gap

Superseded 2026-10-27: dated provider-control and certification evidence for D3–D5 now lives in the `w09d3`–`w09d5` provider-path artifacts indexed by [`../w08-w10-production-wave.md`](../w08-w10-production-wave.md). Named regulations remain comparison topics, not legal conclusions.

## Currency recheck 2026-12-02

- **EU AI Act dates (W9 D3 comparison topic).** Regulation (EU) 2026/1744 (Digital Omnibus on AI, OJ L 24.7.2026, in force 27.7.2026) sets the high-risk application dates to 2 December 2027 for Art. 6(2)/Annex III systems and 2 August 2028 for Art. 6(1)/Annex I systems (recital 40). The W9 D3 lesson states no EU date, so no lesson change; any future date claim must use these. Source: https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ:L_202601744 (accessed 2026-12-02).
- **MCP security framing (W9 D2/D4).** MCP revision 2026-07-28 is stateless; session hijacking is replaced by state handle hijacking. The lessons name no MCP session class, so no lesson change; the inherited notes `w08d2.md` and `w08d5.md` are updated. Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices (accessed 2026-12-02).
- **MCP authorization (W9 D2).** The 2026-07-28 authorization page: clients "**MUST** implement Resource Indicators for OAuth 2.0 as defined in RFC 8707" and include `resource` in authorization and token requests; servers "**MUST** validate that access tokens were issued specifically for them as the intended audience" and "**MUST NOT** accept or transit any other tokens"; invalid or expired tokens get HTTP 401; runtime insufficient scope **SHOULD** get HTTP 403 with `error="insufficient_scope"`. The W9 D2 lesson adds one sentence and links the page. Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization (accessed 2026-12-02).
- **Payments vocabulary (W9 D1–D3).** Weeks 1–5 terms (case, customer, claims lead, reservation data) in the Morrowfield Payment Control practice were changed to merchant, payment hold, payment records, and payment operations reviewer. The W9 D5 disposition table now names the client ops sponsor as the authority accepting the rate-limit gap, matching the lesson's own acceptance rule.
