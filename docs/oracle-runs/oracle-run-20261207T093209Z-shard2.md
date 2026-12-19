# Oracle run 2026-12-07T09:32:09Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. `--discoverable` was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261207T093211Z-20261207T093209Z-shard2-new.sql.gz`. Already pruned by shard 0/4's refresh backup (`det-20261207T100211Z-shard04-refresh.sql.gz`, which postdates this round's writes up to example-sentences); KEEP=1 is shared across shards.
- **Batch (25):** 手写识别, 手拿包, 拜, 拜倒, 拜城, 拜天地, 拜把子, 拜望, 拜物教, 拜托, 拜读, 拿下, 拿主意, 拿来, 拿到, 拿架子, 拿走, 新古典, 明末清初, 朝拜圣山, 末代, 末座, 末日论, 末端, 末叶
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts. The post-example-sentences re-plan surfaced backfill-classifier as a late step; it ran, then breakdown-senses, breakdown-elaboration and superposition-groups ran, and the next re-run was 0/0.
- **Promotion:** `promote-discoverable.js --apply` → Promoted: 25 | Not ready: 0.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| process-definitions-array | 25 |
| parts-of-speech | 25 |
| word-forms | 25 |
| hsk-level | 25 |
| frequency-score | 25 |
| cluster-definitions | 25 |
| long-definitions | 25 |
| longdef-citations | stamped, 0 prompts |
| example-sentences | 25 |
| classifier | 25 stamped; only 手拿包 got a classifier (个/只) |
| breakdown-senses | 24 |
| breakdown-elaboration | 11 notes kept; 末座 and 末叶 rejected at review, then retried to null |
| superposition-groups | 24/24; 0-prompt export, then apply |

## Review notes / flags for a human
- **Multi-sense clusters:**

  | Word | Clusters |
  |---|---|
  | 拜 | bow · greetings · visit · take as master · polite prefix (adverb) · appoint |
  | 拜托 | ask a favor · please! (interjection) |
  | 拿下 | win · capture |

- **CLUSTER REVIEW:**
  - 拜倒: "to grovel" is figurative.
  - 拜天地: there is a cross-reference note, and verb vs noun POS needs a look.
- **Word-forms doubt:** 拜天地 is a verb but was given noun forms.
- **Long definitions:** 拜天地 and 拜把子 came out over 200 characters and were shortened before apply.
- **Example-sentence rejections (6) and their retries:**
  - 拜 sentences 0, 1 and 2 used lexicalized compounds (拜佛 / 拜年 / 拜访), so 拜 did not stand alone. The retries are 拜了三拜, 拜了个早年 and 拜了拜…长辈.
  - 朝拜圣山 sentence 0 was redundant with 五台山.
  - 末代 sentence 2 was about a product model.
  - 末座 sentence 2 was an exam ranking.
  - Split-target drafts (拜…天地, 拜…把子, 拿…主意) were rewritten as contiguous targets before export.
- **Segmentation / data-quality flags. The tags these force are visible to learners:**
  - **拜城 sentence 1:** 新疆 and 阿克苏 are segmented as single characters. 新, 阿, 克 and 苏 were forced to the nearest candidate senses.
  - **拜城 sentence 2:** 克孜尔 is segmented as single characters. 克 was forced to "Tibetan unit of land area" and 尔 to "you (literary)".
  - **拜 retry "拜了个早年":** the segmenter produced 早年. I missed it at the audit and answered `[]`, so it is tagged "many years ago". It should be 早 + 年. This needs a re-tag or a dictionary fix.
  - **拜望 sentence 3:** 王 (surname) has no surname cluster and was tagged "king / monarch".
  - **对他来说 in 朝拜圣山 sentence 3:** 来 has no fitting cluster, so "(between verbs) in order to" was used.
  - **Audits that found real problems:** 不愿/意向 (it should read 愿意/向) and 恭恭敬敬 (the audit reported 恭敬).
- **BREAKDOWN SENSE REVIEW (weak fits):**
  - 拜城: 拜 is phonetic.
  - 拜天地: 地 means "earth".
  - 拜把子: 把 and 拜.
  - 拿下: 下.
  - 拿主意: 主.
  - 拿架子: 架.
  - 手写识别: 识.

## §5 verification
- **Batch:** 25/25 discoverable, with 0 missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, difficulty, breakdown or classifier.
- **Validated fields moved since the run started:** 0 rows.
- **discoverable_without_level:** 0.
- **Breakdown-sense orphans (§5 SQL):** 0. The planner's probe went from 2 to 2, so this round added none.
- **sentenceSenseOrphan (planner, corpus-wide):** went from 428 to 384, a drop. That is the refresh worker's reconcile, not this round.
- **Budget at end:** seven_day 9.4%; the five_hour window is not open.
- **Content-policy drops:** none.
