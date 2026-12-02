# Week 1 lesson fixes: sources re-read 2026-12-02

Research-first record for the High items from the 2026-12-02 lesson-fix list that touch Week 1 pages. Every source below was read on 2026-12-02 over public, unauthenticated HTTP. No paid API call, account inspection, or model enablement occurred.

## Model catalog and cache multipliers (d2 price table, d4 caching paragraph, d5 config card)

- Anthropic's models overview lists four current models: Fable 5.2 (`claude-fable-5-2`, $8 / $40 per million input / output tokens), Opus 5.5 (`claude-opus-5-5`, $4 / $20), Sonnet 5.5 (`claude-sonnet-5-5`, $2 / $10) and Haiku 5.5 (`claude-haiku-5-5`, from $0.10 / from $0.50). Fable 5.1 ($10 / $50) now appears only in the "All models" table, not under "Latest models". The page states that every Claude model ID is a pinned snapshot, including the dateless IDs. Source: [Anthropic Models overview](https://platform.claude.com/docs/en/about-claude/models/overview), accessed 2026-12-02.
- Prompt caching: 5-minute writes are 1.25x base input, 1-hour writes are 2x, reads are 0.1x by default. Cache hits on Fable 5.2, Mythos 5.2, Fable 5.1 and Mythos 5.1 are 0.025x; on Opus 5.5 and Sonnet 5.5 they are 0.05x. The Fable 5.2 row shows $10 (5m write), $16 (1h write) and $0.20 (hit) per million tokens. Source: [Anthropic Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), accessed 2026-12-02.
- Lesson change: d2's price table row becomes Fable 5.2 $8 / $40; d4's cache paragraph names Fable 5.2 at 0.025x and its verification date moves to 2026-12-02 (all its multipliers were re-read that day; the Core 30 word count is unchanged). The d5 config card (which loads an Anthropic API key) uses the Claude API ID `claude-haiku-5-5` exactly as the overview lists it.

## Bedrock IDs used in `bedrock-runtime` code

- The AWS Bedrock model cards list the bare IDs `anthropic.claude-haiku-5-5` and `anthropic.claude-sonnet-5-5` on both `bedrock-runtime` and `bedrock-mantle`. Converse calls on `bedrock-runtime` for these models go through a `us.` or `global.` inference profile, and `bedrock-mantle` has no Converse API, so the lesson's `us.anthropic.claude-*-5-5` profiles stand. Source: AWS Bedrock model cards for Claude Haiku 5.5 and Sonnet 5.5, accessed 2026-12-02 (corrected after an independent check; the earlier wording cited an overview footnote that does not exist).
- The AWS Haiku 5.5 and Sonnet 5.5 model cards list, for `bedrock-runtime`, the US geo inference profiles `us.anthropic.claude-haiku-5-5` and `us.anthropic.claude-sonnet-5-5` and the global profiles `global.anthropic.claude-*-5-5`. The Sonnet 5.5 card marks In-Region as not supported in every `bedrock-runtime` Region, so a bare ID in a Converse call on `bedrock-runtime` would not run. Sources: [AWS Claude Haiku 5.5 model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-haiku-5-5.html) and [AWS Claude Sonnet 5.5 model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-5.html), accessed 2026-12-02.
- Course rule kept: `bedrock-runtime` Converse examples use the US geo profile for the pinned 5.5 model; Claude API examples use the overview's Claude API ID.

## Resilient transport (d5 `transport.py`)

- The Bedrock Runtime Converse API lists `ServiceUnavailableException` (HTTP 503) alongside `ThrottlingException` (429), `ModelTimeoutException` (408), `InternalServerException` (500) and `ValidationException` (400). Source: [Converse API reference](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_Converse.html), accessed 2026-12-02.
- AWS troubleshooting: a 503 means the service is temporarily unable to handle the request; retry with exponential backoff and random jitter. Source: [Bedrock API error codes](https://docs.aws.amazon.com/bedrock/latest/userguide/troubleshooting-api-error-codes.html), accessed 2026-12-02.
- `botocore.config.Config` takes `connect_timeout` and `read_timeout` in seconds; both default to 60. Source: [botocore Config reference](https://docs.aws.amazon.com/botocore/latest/reference/config.html), accessed 2026-12-02.
- Lesson change: add `ServiceUnavailableException` to the retried tuple and pass `Config(connect_timeout=5, read_timeout=20)` (20 s matches the page's `TIMEOUT_S = 20`).

## Context overflow (d5 Layer 3)

- "If the input alone already exceeds the model's context window, the API returns a 400 `invalid_request_error` ('prompt is too long') on every model." On Claude 4.5 and newer, a request whose input plus `max_tokens` exceeds the window is accepted and can stop with `stop_reason: "model_context_window_exceeded"`. Source: [Anthropic Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows), accessed 2026-12-02.
- Lesson change: replace "the provider silently truncates an overflowing request" with "an overflowing request is rejected with a 400, or the answer is cut short, and nobody decided which."

## Resilient-call deep dive (d2 `call_model`)

- No vendor claim changed; the fix makes the code match its own prose ("every path that is not a clean result lands in the fallback"): a 400/401 is logged and returns `fallback(request)` without retrying, and the loop does not sleep after the final attempt. Backoff and jitter guidance: [AWS Architecture Blog, Exponential backoff and jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) (already cited in `w01-currency-2026-10-27.md`).

## Medium pass (2026-12-02)

Sources for the Medium items from the same lesson-fix list. Internal-consistency fixes cite the repository file that is the source of truth for the course.

- AI security week (d3 prompt-injection answer, d5 validator answer). The course hub lists "Week 9 · AI Security, Governance &amp; System Hardening". Source: `index.html` in this repository, read 2026-12-02. Lesson change: "Week 4" becomes "Week 9" in both answers.
- Context window size (d1 prose and diagram). "These models have a 1M-token context window" lists Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5 among others; "Other Claude models have a 200k-token context window." Source: [Anthropic Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows), accessed 2026-12-02. Lesson change: the ceiling reads "1M tokens on current Claude models, 200K on older ones", and the diagram's 200K window is labelled "an example size".
- Retry settings (d5 config card, `transport.py` comment, shared retry widget). No vendor claim; the code is the source of truth (`complete(..., max_tries=4, base=1.0, cap=30.0)`, `maxTokens: 512`, the same values as d2's `call_model`). With four tries the loop sleeps at most three times, bounded by 1, 2 and 4 s. Lesson change: config card `MAX_TOKENS = 512`; comment "1, 2, 4s"; the retry widget in `assets/js/interactive.js` (used only on d2 and d5) now shows base 1s, cap 30s, max 4 tries, and shows the exhausted case falling back.
- Extraction schema field names (d3 try-it, `extract_prompt.py`, diagram). No vendor claim; the deep dive's set (`solicitation_number`, `due_date`, `estimated_value_usd`) is used in the try-it and code, and the diagram's `deadline` becomes `due_date`.

## Low pass (2026-12-02)

- Temperature wording (d3, not applied). The fix list asked to say "temperature 0" throughout instead of "temperature ≈ 0". The Claude Opus 5.5 migration guide now says "Omit `temperature`, `top_p`, and `top_k`. Use prompting to guide the model's behavior", that sampling parameters "return a 400 error on both Claude Sonnet 5 and Claude Opus 5.5", and "If you were using `temperature = 0` for determinism, note that it never guaranteed identical outputs on prior models." It does not say whether Haiku 5.5 (the model in d3's code) accepts them. Source: [Claude Opus 5.5 migration guide](https://platform.claude.com/docs/en/models/opus-5-5/migration-guide), checked 2026-12-02. Making "temperature 0" the single answer would harden a claim that may be stale; whether d3 should teach temperature at all, or determinism through schema, prompt and eval instead, needs a currency check on Haiku 5.5 and a content-owner call. Page unchanged.
