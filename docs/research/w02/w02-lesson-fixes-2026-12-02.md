# Week 2 lesson fixes: sources re-read 2026-12-02

Research-first record for the High items from the 2026-12-02 lesson-fix list that touch Week 2 code tabs. Sources were read on 2026-12-02 over public, unauthenticated HTTP; no account call or model enablement occurred.

## Current Claude models in the d4 and d5 code tabs

- Anthropic's models overview lists Sonnet 5.5 (`claude-sonnet-5-5`) and Haiku 5.5 (`claude-haiku-5-5`) as current; Sonnet 4.6 and Haiku 4.5 now appear only in the "All models" table. Anthropic's Model IDs and versions page says IDs for Claude 4.6 and later are pinned snapshots, dateless ones included; older aliases such as `claude-haiku-4-5` still move. Source: [Anthropic Models overview](https://platform.claude.com/docs/en/about-claude/models/overview), accessed 2026-12-02.
- For the `bedrock-runtime` endpoint these tabs call (`boto3` `converse`, `ChatBedrockConverse`), the AWS model cards list the US geo inference profiles `us.anthropic.claude-haiku-5-5` and `us.anthropic.claude-sonnet-5-5`; the Sonnet 5.5 card marks In-Region (bare ID) as not supported on `bedrock-runtime`. The overview's bare Bedrock IDs are for `bedrock-mantle`. Sources: [AWS Claude Haiku 5.5 model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-haiku-5-5.html) and [AWS Claude Sonnet 5.5 model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-5.html), accessed 2026-12-02.
- Lesson change: d4 `evaluate.py` and the d5 `rag.py` / reference-repo `evaluate.py` tabs now pin `us.anthropic.claude-haiku-5-5` (default) and `us.anthropic.claude-sonnet-5-5` (judge), matching Week 1's model cards; comments say Haiku 5.5 / Sonnet 5.5.

## Reranker Region in the d5 reference repo `retrieve.py`

- The Bedrock supported-rerank-models page lists `amazon.rerank-v1:0` in ap-northeast-1, ca-central-1, eu-central-1 and us-west-2, and `cohere.rerank-v3-5:0` in ap-northeast-1, ca-central-1, eu-central-1, us-east-1 and us-west-2. It states: "The Amazon Rerank 1.0 model is not supported in the US East (N. Virginia) AWS Region." Source: [Supported Regions and models for reranking in Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/rerank-supported.html), accessed 2026-12-02.
- Lesson change: d5 `retrieve.py` (client pinned to us-east-1) uses `cohere.rerank-v3-5:0`, the same ARN as the d3 tab (see `w02d3-provider-paths.md`).

## Medium pass (2026-12-02)

- Chunk-size unit (d1 prose, worked example, diagram detail; d1 and d5 `ingest.py` comment). LangChain's recursive splitter page: "How the chunk size is measured: by number of characters", with `chunk_size` defined as "The maximum size of a chunk, where size is determined by the `length_function`" and the example passing `length_function=len`. Source: [LangChain RecursiveCharacterTextSplitter](https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter), accessed 2026-12-02. Lesson change: d1's chunk-size and overlap figures read as characters (the ~118-chunk arithmetic is unchanged), and the code comment says "in characters (len)" instead of "chars/tokens".
- Overlap cost at 40% (d1 worked example). Arithmetic, no vendor claim: a 500-character chunk with 200 characters of overlap advances 300 characters per chunk, so about 500 / 300 = 1.67x the chunks (about two thirds more), and no character falls in more than two chunks. Lesson change: "store the same sentences three times" becomes "about two thirds more chunks, with boundary text stored twice".
- Next-day link (d1 `FDE_NEXT`). Day 2's title is "W2·D2 — Embeddings &amp; Vector Stores" (`weeks/w02/w02d2.html`, read 2026-12-02). Lesson change: label "Day 2 · Embeddings &amp; vector stores".
- GCP product name (d5 placement comparison). "Vertex AI Search is being renamed to Agent Search"; the same page still names "Vertex AI Vector Search" as a separate Vertex AI retrieval engine. Source: [Google Cloud, APIs for building search and RAG experiences](https://docs.cloud.google.com/generative-ai-app-builder/docs/builder-apis), accessed 2026-12-02. Lesson change: "Vertex AI Vector Search / Agent Search (formerly Vertex AI Search)".
