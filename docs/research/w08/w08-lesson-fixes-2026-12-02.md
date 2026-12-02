# Week 8 lesson fixes: sources re-read 2026-12-02

Research-first record for the Medium items in the Week 8 part of the 2026-12-02 lesson-fix list (Weeks 6 to 10). Sources were read on 2026-12-02 over public, unauthenticated HTTP. Nothing was planned or applied.

## Error budget as a share of valid events (d1 params practice, applied)

- Google SRE workbook: "the SLO is a target percentage and the error budget is 100% minus the SLO", with the example "if you have a 99.9% success ratio SLO, then a service that receives 3 million requests over a four-week period had a budget of 3,000 (0.1%) errors over that period." The workbook does not convert a request-based budget into time. Source: [Implementing SLOs](https://sre.google/workbook/implementing-slos/), checked 2026-12-02.
- Arithmetic: 28 days is 672 hours; 1% is 6.72 hours and 0.1% is about 40.3 minutes, which hold only if traffic were uniform.
- Lesson change: the 28-day error budget outputs now read "1% of valid events (about 6.7 hours if traffic were uniform)" and "0.1% of valid events (about 40 minutes if traffic were uniform)".

## Persona vocabulary (d4, applied; no technical claim)

- Weeks 6 to 10 use the Morrowfield Payment Control persona. The d4 evidence practice row "claims-adjuster segment" (Weeks 1 to 5 vocabulary) now reads "payment-advisory segment".
- Section 5 "Never silently omit allergies, financial reasons or required evidence" now reads "Never silently omit payment holds, required disclosures or required evidence".

## Collector sending queue and retry limits (d2 "Route through OTLP and a Collector", applied)

- Collector exporterhelper README: `sending_queue` `enabled` "default = true", `queue_size` "defaults to 1000 batches", `storage` "default = none"; `retry_on_failure` `max_elapsed_time` "default = 300s", "the maximum amount of time spent trying to send a batch", after which the batch is dropped. Persistence through a storage extension is what lets queued items be picked up after a restart; without it the queue is in memory. Source: [exporterhelper README](https://github.com/open-telemetry/opentelemetry-collector/blob/main/exporter/exporterhelper/README.md), main branch, checked 2026-12-02.
- Lesson change: two sentences added on the in-memory queue limit, the retry limit and what a restart loses.

## Trace context across Kafka (d3 "Start from the user operation", applied)

- W3C Trace Context: "defines standard HTTP headers"; "While trace context is defined for HTTP, the authors acknowledge it is also relevant for other communication protocols", with other protocols in a separate registry. Source: [Trace Context](https://www.w3.org/TR/trace-context/), checked 2026-12-02.
- OpenTelemetry messaging spans: status Development; "A producer SHOULD attach a message creation context to each message"; consumer spans link to the creation context; consumer traces cannot be correlated with producer traces if the context is not propagated. Source: [Semantic conventions for messaging spans](https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/), checked 2026-12-02.
- Lesson change: header propagation attributed to OpenTelemetry messaging instrumentation using the W3C traceparent format, Development status stated, and "a message without that header starts a new, unlinked trace" added.

## Burn rate on D1 and D5 windows (d1 "Use the error budget as a decision mechanism", d5 "Use burn rate to choose urgency", applied)

- Google SRE workbook: "Burn rate is how fast, relative to the SLO, the service consumes the error budget." Table 5-8 (99.9% SLO, 30-day window): page at burn rate 14.4 over a 1-hour long window with a 5-minute short window, 2% of budget consumed. Source: [Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/), checked 2026-12-02.
- Arithmetic: 14.4 x 1 h / 672 h (28 days) is about 2.1%.
- Lesson change: D1 defines burn rate for the plan-row alert; D5 gives the workbook's windows and period and the 28-day equivalent.

## D5 incident facts (d5 "Declare the incident before debugging", applied; no new vendor claim)

- The facts come from D3's own practice data (change log "retrieval index version bumped v8 to v9 at 09:12"; freshness page "oldest accepted doc 12m > SLO 10m ... budget: 40% left"). D5 now restates them, says Kafka age feeds the freshness signal, and uses "at risk or breached" in the section and the order-practice label, since D3 shows budget left.

## Low pass (2026-12-02)

Sources read 2026-12-02 over public HTTP.

### Guardrail policy when its evaluator is down (d4 failure drill, applied)

- No external claim. The drill now asks the learner to record, as an owned decision, whether the path fails closed (hold or refuse) or fails open when its evaluator is unavailable, and to check the drill follows it.

### Circuit-breaker states citation (docs/research/w08/w08d4.md, applied)

- Azure Architecture Center, Circuit Breaker pattern: Closed "The request from the application is routed to the operation"; Open "fails immediately and an exception is returned"; Half-Open "A limited number of requests ... are allowed to pass through". Source: [Circuit Breaker pattern](https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker), checked 2026-12-02.
- The AWS Builders' Library article now lives at [builder.aws.com](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter) (the old URL returns 302 there); it supports bounded, capped retries and calls breakers "modal behavior" but does not describe the three states. Checked 2026-12-02.

### Model spans link (docs/research/w08/w08d2.md, applied)

- `gen-ai-spans.md` now says "Inference span and metric conventions are defined in Client Inference"; `client-inference.md` defines span `gen_ai.client.inference`, Status Development. Source: [client-inference.md](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md), checked 2026-12-02.

### Follow-up after the independent check (2026-12-02)
- W8 d5 fast-burn reasoning said "budget exhausts in hours". At a 14.4x burn rate a 28-day budget lasts 28 / 14.4 = about 1.9 days (Google SRE workbook, "Alerting on SLOs": 14.4x for 1 hour spends 2% of a 30-day budget; https://sre.google/workbook/alerting-on-slos/, checked 2026-12-02). Now: "at this rate a 28-day budget is gone in about two days, and users are affected now".
