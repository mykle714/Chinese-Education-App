# Oracle run 20261207T174701Z (shard 1/4, NEW worker, zh only)

- **Scope:** §3b `--new --shard=1/4`, zh only. The §3 refresh scope was skipped because another worker owns it.
- **Batch (25):** 亚龙湾, 代餐, 停, 停战日, 停板制度, 停机时间, 停火线, 停当, 停职, 停车库, 停办, 公猫, 出版社, 半无限, 南泥湾, 原典版, 受限, 合唱, 唱功, 唱商, 唱念, 唱机, 唱片, 唱票, 唱针
- **Backup:** `server/backups/det-20261207T171717Z-shard1-r1717d7.sql.gz`. The next shard's backup has since pruned it (shared KEEP=1).
- **Outcome:** all 25 rows promoted. The planner re-run over the batch showed **0 prompts across 0 scripts**, so the batch converged. No words were dropped and no concerns were logged.
- **Usage at end:** weekly_all 16%; the five-hour window is not reported.

## Verification (§5)
- Batch: 25 rows are discoverable, 0 are missing an enrichment column and 0 are missing a classifier.
- Validator-protected rows touched: 0.
- Discoverable rows without a level: 0.
- Breakdown-sense orphan drift: 0 corpus-wide.
- `sentenceSenseOrphan` drift: **66** at both the start and the end of the round. The count is flat, so no reconcile pass ran on it this round; the refresh worker owns that.

## Flags for human review
- **SENSE RENAMED** for 停. The clusterer carried the renamed label forward, and no SENSE SPLIT was reported.
- **CLUSTER REVIEW** flags from the clusterer:
  - 停办 (id 9261): "to cancel" and "shut down" are kept in one cluster.
  - 停当 (id 9245): the "Taiwan pr." pronunciation note sits inside a gloss.
  - 停板制度 (id 9229): "circuit breakers" and "daily price limits" are merged.
  - 唱商 (id 21945): a neologism, glossed with the CEDICT description.
  - 唱念 (id 21949): the opera sense (唱念做打) is missing from the source glosses.
- **Long definitions:** three drafts were rejected by the reviewer and then repaired.
- **Pinyin typo:** 受限 is stored as "shoù xiàn" (the tone mark is on the wrong vowel). It is source data, so it was not changed here.
- **唱念 breakdown sense:** 唱 was tagged with "to sing". The word's dd is "to call out an order", so "to chant; to call out loudly" fits better. Consider re-running breakdown-senses for this word.
- **Example sentences:** the reviewer rejected 唱念 sentence 0, and its retry was accepted.
- **Segmentation splits reported:** 家的, 得很, 有空, 多功能 / 都会, 歌唱, 家老, 多年 (in 五十多年).
- **Segmenter quirks:**
  - 延安 is split as 延/安, and 安 got the "safe / peaceful" sense as a fallback.
  - 三亚 is split as 三/亚.
  - 一家 (in 一家出版社) has no fitting sense, so "a school or group" was chosen.
- **Breakdown elaboration:** 10 notes were written and 13 words got no note. 受限's draft was rejected as restates_definition and repaired to no note. The breakdown-senses review notes on 亚, 板, 间, 火, 停 (in 停当), 出, 受 and 功 record which senses were best guesses.
- **Classifiers:** 12 words got one and 13 got none.
