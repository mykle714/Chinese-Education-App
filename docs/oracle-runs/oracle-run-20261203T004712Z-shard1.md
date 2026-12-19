# Oracle run 20261203T004712Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. Role NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T004712Z-20261203T004712Z-shard1-new.sql.gz`. It was written successfully. `DET_BACKUP_KEEP=1` means shard 0's 01:17 dump has since pruned it. The surviving pre-image is `det-20261203T011713Z-shard0-r0117.sql.gz`.
- **Usage:**

  | | Session | Weekly |
  |---|---|---|
  | Mid-run | 24% | 77% |
  | End | 29% | 77% |

- **Batch (25):** 皇恩, 偏偏, 测量船, 灰柳莺, 灰脚柳莺, 乌嘴柳莺, 烟柳莺, 灯珠, 特种警察, 珠三角, 珠宝, 珠山区, 珠江, 珠流, 珠玉, 珠算, 班珠尔, 理财, 理发店, 生物测定, 生财有道, 发国难财, 发横财, 白眼珠, 百货商店
- **§3c drops:** none.
- **Result:** 24 of 25 promoted (dry run, then apply).
  - **皇恩 unblocked:** 恩 is clustered now, and 皇恩 was promoted.
  - **偏偏 (id 9041) is still not ready.** Its component 偏 (id 9036, shard 0, not discoverable) has no `definitionClusters`, so `backfill-breakdown-senses` skips 偏偏 and exports no prompt.
  - **Convergence:** apart from that structural block, the planner re-run over the batch returned 0 prompts across 0 scripts. 偏偏's breakdown-senses step is the only step still named, and it exports nothing.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Reviewed fields overwritten since run start | 0 |
  | Discoverable rows without a level | 0 |
  | Promoted batch rows missing a required column | 0 (only 偏偏 is listed, and it is not discoverable) |
  | Breakdown-sense / sentence-sense drift (in batch) | 0 / 0 |

## Review flags
- **Clustering:**
  - Cluster review notes on 生财有道 and 珠玉.
  - 珠玉 needed a hand-answered tiebreak prompt.
- **Long definitions:**
  - 珠算's first draft was rejected as too long.
  - Its retry was accepted, and the retry won adjudication.
- **偏偏:** it was already enriched by earlier rounds but was re-processed by the batch's scripts. The work was redundant, but it did no harm.
- **Example sentences:** all 23 were updated. Four were rewritten after review:

  | Word | Problem with the draft |
  |---|---|
  | 珠流 | unnatural 那么珠流 |
  | 生财有道 | redundant 做生意很生财有道 |
  | 珠玉 | 我们班的珠玉; the rewrite uses the "outstanding person" sense |
  | 白眼珠 | odd question about a kitten |

- **Segmentation exceptions stored:** 5 tokens on 5 of 57 audited sentences: 头上, 奶奶的, 还有, 才能, 最近.
- **Segmenter dictionary gaps (not fixable by the audit):** 景德镇 and 广州 / 深圳 were segmented into single characters.
- **一家 has no fitting sense candidate** for "a (shop / household)":
  - In 理发店's sentence #0, 一家 was tagged "a school or group". That tag is wrong.
  - In 珠山区's sentence, the sense was omitted, and the validator accepted it.
  - The fix belongs in 一家's own clusters.
- **Breakdown-sense review flags:**
  - 乌嘴柳莺: 嘴 as a bird's bill.
  - 烟柳莺: 烟 as a smoky colour.
  - 特种警察: 察 bound in 警察.
  - 珠三角: 角 as in 三角洲.
  - 珠流: a rare literary compound.
  - 班珠尔: 班 and 尔 are phonetic.
  - 生财有道: 生 means "generate", but no such cluster exists, so "to grow" was used.
- **Classifier:** 19 words updated, 12 with a measure word:
  - 只: the four 柳莺 species
  - 艘/条: 测量船
  - 颗/个: 灯珠
  - 名/个/位: 特种警察
  - 件/颗: 珠宝
  - 条: 珠江
  - 颗: 珠玉
  - 家/间: 理发店
  - 家/座: 百货商店
- **Breakdown-elaboration:**
  - 15 notes were drafted. 14 were accepted.
  - 发横财 was rejected (`wrong_literal_translation`, `invented_imagery`): the draft read 横 as "sideways". It was repaired to "“Get rich unexpected money”: money that arrives out of nowhere rather than from steady work, often by improper means."
  - 珠江 got an origin note (Sea Pearl Rock at Guangzhou).
  - 班珠尔 got a sound note.
  - 8 words have no note by design.
- **Superposition:** all 44 characters were already current, so there were 0 prompts. The apply run stamped all 23 rows.
