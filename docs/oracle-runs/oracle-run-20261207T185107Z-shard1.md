# Oracle run 20261207T185107Z (shard 1/4, NEW worker, zh only)

- **Scope:** §3b `--new --shard=1/4`, zh only. The §3 refresh scope was skipped because another worker owns it.
- **Batch (25):** 商业版本, 图版, 大山猫, 就餐, 局限于, 底版, 快餐, 排湾族, 排版, 易蒙停, 时限, 有限, 有限单元, 东京湾, 波斯猫, 海外版, 海湾, 消停, 湾, 无限, 无限期, 版主, 版式, 版次, 版面
- **Backup:** `server/backups/det-20261207T181716Z-shard1-r1817d7.sql.gz`. The next shard's backup may prune it (shared KEEP=1).
- **Outcome:** all 25 rows promoted. The planner re-run over the batch showed **0 prompts across 0 scripts**, so the batch converged. No words were dropped and no concerns were logged.
- **Usage at end:** weekly_all 17% (resets 2026-12-14); the five-hour window is not reported.

## Verification (§5)
- Batch: 25/25 rows are discoverable, and partsOfSpeech, longDefinition, exampleSentences, frequencyScore and definitionClusters are all non-null. `breakdown` is non-null on 24 rows; the 25th is 湾, a single character, where the step does not apply.
- Validator rows since 2026-12-07T18:17Z: 0.
- Discoverable rows without a level: 0.
- Breakdown-sense orphan drift: 0.
- `sentenceSenseOrphan` drift: **17** corpus-wide, the same at the start and end of the round. Reconcile belongs to the refresh worker.

## Flags for human review
- **Clusters:**
  - 版主's "webmaster" gloss is loose; "forum moderator" is the real sense.
  - 海湾 gives "(Persian) Gulf" its own cluster.
  - 东京湾 carries both Tokyo Bay and the old name for the Gulf of Tonkin.
  - Other multi-cluster words: 图版, 底版, 消停, 湾, 版面 (3 clusters).
- **大山猫:** the sense label and dd are still the bare Latin name "Lynx rufus". It needs an English dd such as "bobcat".
- **Breakdown gloss for 版:** it shows "a register" in every 版 word (图版, 底版, 排版, 海外版, 版主, 版式, 版次, 版面). The character has no clusters, so this is the wrong sense for all of them; the right one is "printing block / edition". Worth fixing at the character level.
- **Long definitions:** 快餐, 有限 and 版面 were rewritten after review.
- **Example sentences:**
  - 版次 sentence 0 was rejected after a bad 看清/楚 re-segmentation and replaced with "买二手书的时候，最好先查一下【版次】。"
  - 版面 sentence 0 was replaced.
  - Segment-exception flags: 要看 (版次), 都会 (版面), 成了 (有限单元), 人们 (无限期).
  - 湾 appears as a verb (to moor) in "把船湾在岸边".
- **Breakdown senses:**
  - 易蒙停 (Imodium) and 排湾族 (Paiwan) are transliterations, so best-guess senses were assigned with review notes.
  - 波 in 波斯 has no transliteration sense.
  - 就 in 就餐 was mapped to "to approach / move towards".
  - 版式 got no breakdown-senses prompt because none of its characters has clusters.
- **Breakdown elaboration:** 15 notes were written and 9 words got no note. The reviewer rejected 有限, 无限 and 版次 as restates_definition, and they were repaired to no note.
- **Classifiers:** 14 words got one and 11 got none.
