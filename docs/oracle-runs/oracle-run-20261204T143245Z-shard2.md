# Oracle run 20261204T143245Z — shard 2/4, zh `--new`

**Outcome:** converged (the planner re-run returned 0 prompts across 0 scripts). All **25/25 were promoted** to discoverable.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T143245Z-20261204T143245Z-shard2-new.sql.gz` (taken at round start; no longer on disk when this report was written, presumably pruned by retention) |
| Batch | 随风倒, 鱼翅汤, 莺歌燕舞, 黄汤, 全额, 助动词, 助学金, 助推, 助产, 助长, 动态助词, 名额, 守望相助, 差额选举, 数额, 无助, 相助, 补足额, 语助词, 语气助词, 足额, 额外性, 额度, 额济纳, 额角 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Difficulty | 5: 全额, 助动词, 助学金, 名额, 数额, 无助, 相助, 语气助词, 额度, 鱼翅汤 · 6: the other 15 |
| Content-policy drops | none |
| Usage | weekly_all 35% (34.6) at the end; resets 2026-12-07T01:00Z |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0** at the end, so no rise
- Batch rows missing `partsOfSpeech` / `longDefinition` / `exampleSentences` / `frequencyScore` / `breakdown` / `difficulty`: **0**

## Step outcomes
| Step | Result |
|---|---|
| POS, word-forms, process-definitions-array, hsk-level, frequency-score | done |
| cluster-definitions | 25 updated. There are three multi-sense words: 助推 (boost / nudge behavior), 无助 (helpless / no help), 黄汤 (liquor / muddy water). |
| long-definitions | 25 updated |
| example-sentences | written over the review → segmentation-audit → tagger chain, 3 sentences per word. It ended at Updated 25, Failed 0. 10 segment exceptions were stored. |
| classifier | 25 updated: 3 with a classifier (助学金 笔, 名额 个, 鱼翅汤 碗/份), 22 without |
| breakdown-senses | 25/25 tagged; 5 review notes |
| breakdown-elaboration | 9 notes, all accepted by the validator: 助长 (origin, 揠苗助长), 名额, 守望相助, 差额选举, 语气助词, 随风倒, 莺歌燕舞, 黄汤, and 额济纳 (sound). The other 16 have no note. |
| superposition-groups | 0 prompts (41 characters already current); the apply step was still run, 25/25 complete |

## Review flags
- **Pronunciation:** 额济纳's primary reading has no tone mark on 额 (cedict has E2). The cluster review printed a note about it.
- **Weak example sentences:** the sentence reviewer accepted them, but a human should look.
  - 补足额: "我来付补足额" and "由公司出补足额" are awkward. The word is rare outside finance.
  - 相助: "互相相助" is redundant, though attested.
- **Segmentation audit:** these segmenter glue defects were split:
  - 个人 (×1), 目的
  - 在内 (额济纳在内蒙古), 完了 (×2), 要有, 新政 (新政策), 还有, 真是
  - 无助 in 无助于 was also reported, but the segment survived to the tagger (the target-word segment is apparently protected). That sentence uses 无助于 "does not help", not 无助 "helpless".
- **Breakdown-sense review notes:** nominal picks where no candidate fits:
  - 动态助词 态 (no "aspect" sense)
  - 名额 名 ("classifier for people")
  - 差额选举 差 ("different")
  - 语气助词 气 ("vital energy (qi)"; no "tone" sense)
  - 额济纳: a transliteration
- **Tagger:** 下 in 下了大雨 has no "to fall (rain)" sense, so it was tagged "down / below / downward".
