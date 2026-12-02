# W10 D5 provider-path evidence — cloud-placement defense

**Accessed 2026-10-14; rechecked 2026-10-27; exit terms rechecked 2026-12-02.** First-party sources only. The defense uses the W10 D1 memo and does not assert a final provider winner, deployment, or client contract.

## Evidence chain

- GCP workload rows and dated meters: [`w10d1-provider-paths.md`](w10d1-provider-paths.md)
- AWS workload rows and dated meters: [`w10d1-provider-paths.md`](w10d1-provider-paths.md)
- Personal certification evidence remains separate: `assets/js/cert-objectives.js` and `docs/research/certifications/`.

## Exit-cost statements

Source: https://aws.amazon.com/blogs/aws/free-data-transfer-out-to-internet-when-moving-out-of-aws/

- AWS describes free data transfer out when a customer moves all of its data off AWS, subject to support review and service-specific migration planning. This is not a claim that ordinary operating egress is free. Superseded wording: "discontinues use" is not on the page as read 2026-12-02; see the dated conditions in [w10-lesson-fixes-2026-12-02.md](w10-lesson-fixes-2026-12-02.md).

Source: https://cloud.google.com/blog/products/networking/eliminating-data-transfer-fees-when-migrating-off-google-cloud

- Google describes waiving data-transfer fees for eligible customers moving data out of Google Cloud and terminating the agreement, subject to the documented request/approval process and timing. This is not a claim that ordinary operating egress is free.
- 2026-12-02: the program terms page (https://cloud.google.com/exit-cloud) applies per Google Cloud service: the agreement for the service being left ends, and a partial move of one service is not covered. Quotes in [w10-lesson-fixes-2026-12-02.md](w10-lesson-fixes-2026-12-02.md).

Source: https://cloud.google.com/exit-cloud (accessed 2026-12-02)

- Google's exit terms set the process: an Exit Notice before any migration expected to be credited; a Billing Support agent within 14 days; a 30-day Initiation Period; a Migration Period of at least 30 days; then a Completion Notice, after which the agreement for the exited service terminates. "You are not eligible for the free data transfer program if you are not terminating your agreement for the relevant Google Cloud services"; "customers are not permitted to migrate only a portion of a given Google Cloud service under the program", while other services under the same agreement continue. EEA customers may use Data Transfer Essentials for partial moves. Transfers must be over the internet and cover only the listed products.

## Defense rule

Inventory portable artifacts, provider-native dependencies, data volume, export format, transfer path, ordinary egress exposure, waiver eligibility/approval assumptions, remaining service/operations cost, recovery validation, owner, and time. A waiver can reduce one network charge; it does not erase migration labor, dual run, exit conditions, data conversion, downtime, or residual copies. State the conditions that flip the recommendation and the evidence still missing.
