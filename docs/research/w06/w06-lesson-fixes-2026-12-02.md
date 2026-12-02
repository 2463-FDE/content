# Week 6 lesson fixes: sources re-read 2026-12-02

Research-first record for the High items in the Weeks 6 to 10 part of the 2026-12-02 lesson-fix list. Sources were read on 2026-12-02 over public, unauthenticated HTTP. No broker was contacted.

## Committed offset is the next offset to read (d1 trace, applied)

- The KafkaConsumer javadoc for Kafka 4.4.0 says, in its offsets section: "The committed offset should always be the offset of the next message that your application will read." It also says the consumer's position "will be one larger than the highest offset the consumer has seen in that partition." Source: [KafkaConsumer (kafka 4.4.0 API)](https://kafka.apache.org/44/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html), accessed 2026-12-02.
- Lesson change: in "Follow one keyed payment event through the log", the opening "committed 40" now reads as next to read (offset 40 not yet processed). After the group finishes offsets 40 and 41 it shows 42, after the second pay-1042 record 43, and the ledger-posting row in the last step shows 43. The step 3 note says Kafka stores the next offset to read.

## A new group replays from the start with auto.offset.reset=earliest (d1 trace and CLI section, applied)

- Kafka 4.4 consumer configs: `auto.offset.reset` is "What to do when there is no initial offset in Kafka or if the current offset does not exist any more on the server"; "earliest: automatically reset the offset to the earliest offset"; "latest: automatically reset the offset to the latest offset". Type string, Default: latest. Source: [Kafka 4.4 consumer configs](https://kafka.apache.org/44/configuration/consumer-configs/), accessed 2026-12-02.
- Lesson change: the trace step is now "A new reconciliation group starts from the beginning (auto.offset.reset=earliest)", its offset row says the new group has no committed offset yet and starts at the earliest retained offset, and the note says the default, latest, starts at the log end. The CLI section says a fresh group set to `auto.offset.reset=earliest` can replay retained records.
- Not changed here: the lesson's Sources link `https://kafka.apache.org/documentation/` is a redirect stub today (its body reads "Redirecting..."); that is the separate Low item on W6 source links.

## Medium pass (2026-12-02)

Sources read 2026-12-02 over public HTTP. Internal-consistency fixes cite the lesson's own rule (Kafka stores the next offset to read, from the High pass above) or the lesson's own vocabulary.

### Durability settings and unclean election (d1 "Make the producer contract explicit", applied)

- Amazon MSK default configuration: `unclean.leader.election.enable` "Indicates if you want replicas not in the ISR set to serve as leader as a last resort, even though this might result in data loss"; default `true` for a non-tiered storage cluster, `false` for a tiered storage-enabled cluster. `min.insync.replicas`: "you might create a topic with a replication factor of 3, set min.insync.replicas to 2, and produce with acks of "all". This ensures that the producer raises an exception if a majority of replicas don't receive a write." Source: [Default Amazon MSK configuration](https://docs.aws.amazon.com/msk/latest/developerguide/msk-default-configuration.html), checked 2026-12-02.
- MSK Express brokers list `unclean.leader.election.enable` as read-only with value FALSE and `min.insync.replicas` as 2. Source: [Express broker read-only configurations](https://docs.aws.amazon.com/he_il/msk/latest/developerguide/msk-configuration-express-read-only.html) (English text), checked 2026-12-02.
- Kafka 4.4 producer configs: `acks` default `all`; "acks=all This means the leader will wait for the full set of in-sync replicas to acknowledge the record." Source: [Kafka 4.4 producer configs](https://kafka.apache.org/44/configuration/producer-configs/), checked 2026-12-02. librdkafka `acks` default `-1` (all).
- Lesson change: one sentence naming acks=all, replication factor 3 and min.insync.replicas=2, and telling learners to check unclean.leader.election.enable on MSK Standard brokers, where it defaults to true unless tiered storage is on.

### confluent-kafka defaults for idempotence and commits (d2 "Use Python clients without teaching API recall", applied)

- librdkafka CONFIGURATION (the configuration reference for confluent-kafka): `enable.idempotence` Default `false`; `enable.auto.commit` Default `true`, "Automatically and periodically commit offsets in the background"; `enable.auto.offset.store` Default `true`, "Automatically store offset of last message provided to application. The offset store is an in-memory store of the next offset to (auto-)commit for each partition." Source: [librdkafka CONFIGURATION](https://docs.confluent.io/platform/current/clients/librdkafka/html/md_CONFIGURATION.html), checked 2026-12-02.
- Contrast, not taught: the Java producer defaults `enable.idempotence` to `true` ("Idempotence is enabled by default if no conflicting configurations are set"), Kafka 4.4 producer configs above.
- Lesson change: the Python-client section names both confluent-kafka defaults: set enable.idempotence=true explicitly, and get commit-after-work with manual commits or with auto-commit plus enable.auto.offset.store=false and offsets stored only after the side effect.

### Offset convention in the broker-failure drill (d4, applied)

- Rule: the committed offset is the next offset to read (KafkaConsumer 4.4.0 javadoc, quoted above).
- The drill's handler probe says offset 119 was in flight and redelivered, so the committed offset must be 119 (next to read), with offsets 119 and 120 retained below log-end 121. Lesson change: "ledger-posting P2: 119 committed (next to read); log-end 121, so offsets 119 and 120 are retained, none lost". The handler probe is unchanged. Chosen over the list's other option (keep 118 and explain a pending commit) because it needs no extra failure story.

### Two ages in the readout evidence practice (d5, applied)

- Internal consistency, no vendor claim. The lesson's own alert example is "oldest accepted document exceeds the freshness SLO" (d3), an end-to-end measure; the per-partition rows are Kafka-side record ages. Lesson change: the rates artifact reads "oldest unfinished document (end to end)", the distribution artifact reads "Kafka record age" per partition, and the activity's explanation names both ages.

### Skipped

- Archify figures off-scenario (all W6 days): skipped. Figures are generated and provenance-controlled under the `docs/research/w06/archify-*` drift rules; re-theming them is a regeneration task, not a text fix.

Cache: the five W6 shells now load `curriculum-lessons-w06.js?v=20261202-fix` (was `?v=20261014`), so learners pick up the High and Medium text changes.

## Low pass (2026-12-02)

Sources read 2026-12-02 over public HTTP.

### Kafka source links (lesson Sources, applied)

- `https://kafka.apache.org/44/` is the Kafka 4.4 documentation landing page ("Apache Kafka documentation for version 4.4.x"); `https://kafka.apache.org/44/design/design/` is "Design | Apache Kafka" and `https://kafka.apache.org/44/operations/` is "Operations | Apache Kafka". Checked 2026-12-02. The unversioned `documentation/`, `#design` and `#operations` links pointed at a redirect stub.
- Lesson change: the three Sources links now point to those versioned pages.

### Share-group caveat on the idle-consumer rule (d1 params practice, applied)

- Apache Kafka 4.2.0 release announcement: "Kafka Queues (Share Groups) is now production-ready." Source: [Apache Kafka 4.2.0 Release Announcement](https://kafka.apache.org/blog/2026/02/17/apache-kafka-4.2.0-release-announcement/), checked 2026-12-02.
- Lesson change: the params intro says the one-owner-per-partition rule holds in a classic consumer group and that share groups behave differently.

### Consumer span name (d4 trace practice, applied)

- OpenTelemetry messaging spans: "The span name SHOULD be `{messaging.operation.name} {destination}`"; document status Development. Source: [Semantic conventions for messaging spans](https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/), checked 2026-12-02.
- Lesson change: the consumer span reads "process payments.initiated (linked; OTel messaging conventions, status Development)".

### Internal consistency (no external claim)

- d2 schema report now says `payment.initiated` is the event type carried on the `payments.initiated` topic.
- d1 trace: "reservations consumer (group: ledger-posting)" now reads "ledger-posting consumer (group: ledger-posting)", removing a Weeks 1 to 5 term.
