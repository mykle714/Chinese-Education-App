# Oracle run 20261203T021712Z — shard 0/2 (REFRESH worker, zh only)

- **Scope:** the `--discoverable` refresh plan reported nothing pending, so this round ran a `--new` batch (`--shard=0/2`) of 25 zh words.
- **Batch:** 以备不测, 佛珠, 便利店, 信封, 偏, 偏光镜, 偏利共生, 偏向, 偏压, 偏安, 偏心率, 偏态, 偏方, 偏极化, 偏私, 偏置电流, 偏听偏信, 偏要, 偏角, 偏转, 偏关, 偏离, 偏头痛, 偏食, 偏黄
- **Backup:** `server/backups/det-20261203T021712Z-shard0-refresh.sql.gz`. It has since been pruned from `server/backups/` by `backup-det.sh` retention (KEEP=1). A copy survives at `/tmp/det-20261203T021712Z-shard0-refresh.sql.gz`.
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts (§6c case 1).
- **Promoted:** 25 of 25. zh discoverable is now 33623.
- **Verification:**
  - Validated fields moved: 0
  - `discoverable_without_level`: 0
  - Missing enrichment columns: 0
  - Breakdown orphaned senses: 0
- **Usage at end:** session 58%, weekly 80%.

## Review flags
- ⚠ **CLUSTER REVIEW:** 偏安 and 偏 were both flagged.
- **偏 clusters:** there are 4 (to lean / slanted; stubbornly / insist on; prejudiced; to deviate). The default sense is "stubbornly / insist on".
- **Multi-cluster words:** 偏向 and 偏食 have 2 clusters each.
- **Taiwan usage:** 偏极化 is a Taiwan-flavoured term; the mainland form is 偏振.
- **Long definitions:** 4 retries went to the adjudicator, and opus won all 4.
- **Example sentences:**
  - The reviewer rejected 偏角 sentence 1 because the target appeared only inside 磁偏角. It was repaired as 这条线和水平线之间的【偏角】是多少度？
  - One more 偏角 sentence was flagged after tagging and repaired by Opus as 这个偏角是怎么算出来的？ It was re-segmented and re-tagged.
  - 偏要 is tagged as an adverb in sentences.
- **Tagger gap:** 下 has no "to fall (rain)" cluster, so 下着大雨 was tagged "down / below / downward".
- **Segment-audit exceptions:**

  | Segment | Sentence |
  |---|---|
  | 好多 | 最好多带 |
  | 都会 | 都会拿着 |
  | 十四 | 二十四 |
  | 面的 | 湖面的 |
  | 过水面 | 经过水面 |

- **Classifier:** 5 rows got a classifier and 20 got none.

  | Word | Classifier |
  |---|---|
  | 佛珠 | 串 / 颗 |
  | 便利店 | 家 |
  | 信封 | 个 |
  | 偏光镜 | 片 / 个 |
  | 偏方 | 个 / 种 |

- **Breakdown-senses reviewNotes:**
  - Several characters have no exact candidate sense: 偏 meaning "one-sided / remote / unorthodox" (偏安, 偏方, 偏头痛, 偏利共生), and the technical "bias" in 偏压 and 偏置电流.
  - 偏关 is a place name.
- **Breakdown elaboration:** 13 image notes were written and 11 rows got NULL. All 13 were accepted.
- **Superposition:** 0 prompts. All 39 characters were already current, and apply reported 24 of 24 complete.
- **Content policy:** there were no drops.
