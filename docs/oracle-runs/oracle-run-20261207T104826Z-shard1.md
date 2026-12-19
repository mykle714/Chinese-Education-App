# Oracle run 20261207T104826Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 10:17Z → 10:48Z | 9% → 10% | 1 | none |

**Ended by:** convergence — the planner re-run over the batch's own word list returned 0 prompts across 0 scripts. No weekly override set.

## Backup
`server/backups/det-20261207T101712Z-shard1-r1017d7.sql.gz` — **already pruned** by shard 3's 10:47Z dump (KEEP=1 is shared across shards).

## Words promoted (25/25, none rejected)
半夏 (16705, L6); 印染 (17509, L6); 吃播 (19465, L4); 商业计划 (22073, L5); 回味无穷 (23753, L5); 国防利益 (24297, L6); 城市规划 (25509, L5); 压力锅 (26601, L4); 夏代 (26805, L6); 夏历 (26829, L5); 夏河县 (26833, L6); 夏尔巴人 (26841, L6); 夏县 (26845, L6); 多益 (27265, L5); 大奖赛 (28037, L5); 大锅 (28333, L4); 妇女 (30689, L3); 妇女运动 (30693, L5); 妇产科 (30701, L5); 实操 (33169, L5); 对称破缺 (34009, L6); 小区广播 (34181, L6); 少女峰 (34637, L6); 峰回路转 (35713, L6); 峰火台 (35717, L6)

Corpus after the round: 42,233 discoverable / 114,701 zh rows (all shards; a moving subset).

## Content-policy drops
None.

## Review flags
- **Cluster review:**
  - 多益 is Taiwan usage; the mainland term is 托业.
  - 峰火台 is a variant writing of 烽火台.
  - 回味无穷's "memorable" gloss duplicates "(fig.) memorable" in the definitions.
  - 峰回路转's lead gloss "a new turn" reads awkwardly.
- **Long definition:** the 吃播 draft was over the cap and was fixed by the retry and the chooser.
- **Example sentences:**
  - 国防利益 sentence 1 was rejected as translation_mismatch ("sell out the defense interests"). It was repaired to 任何人都不能出卖【国防利益】 / "No one may betray the nation's defense interests."
  - 6 segment exceptions were stored. The segmenter produced these wrong splits:
    - 个人 in 几百个人
    - 人们 in 工人们 (recurring; it also appeared last round)
    - 里人 in 村里人
    - 要看 in 招人时要看
    - 天冷 in 冬天冷不冷
    - 真是 in 故事真是回味无穷
- **Breakdown senses** (best guesses, carrying review notes):
  - Transliterations, where no sense applies semantically:
    - 夏尔巴人: 夏, 尔, 巴 (巴 got "surname Ba")
    - 多益: 多
    - 夏河县: 夏, a place name taken from the Daxia River
  - Checks:
    - 夏县: 夏 → "the Xia dynasty" (traditionally linked to the Xia capital)
    - 对称破缺: 对 → "a pair", 称 → "to fit / to suit"
    - 妇产科: 科 → "administrative section"
  - Missing labels:
    - 峰 has no candidate list. 峰火台 uses 峰 for 烽 "beacon".
    - 穷 has no "end / limit" sense for 无穷.
- **Classifier:** 9 nouns got classifiers; the other 16 words got none.
  - 半夏 株
  - 商业计划 份/个
  - 压力锅 个/口
  - 夏尔巴人 个/名
  - 大奖赛 场/届
  - 大锅 口
  - 妇女 个/名/位
  - 妇女运动 场
  - 小区广播 条
  - 少女峰 座
  - 峰火台 座
- **Breakdown elaboration:** 11 notes kept; the other 14 words got none.
  - Image notes: 回味无穷, 大奖赛 (a calque of grand prix), 实操, 小区广播, 少女峰 (a calque of Jungfrau), 峰回路转, 峰火台.
  - Origin notes: 半夏, 夏历.
  - Sound notes: 夏尔巴人, 多益.
  - 半夏 was repaired: the validator rejected "gathered at midsummer" as unsupported, and the note became "named for growing in the fifth lunar month".
- **Superposition:** 1 new character grouping, 峰: 山 | 夂 | 丰.
- No SENSE SPLIT or SENSE RENAMED lines.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown or difficulty | 0 |
| Validated or flagged fields on batch rows | 0 |
| Rows with an orphaned breakdown sense (corpus-wide) | 0 |

## Drift
- **sentenceSenseOrphan:** 380 rows corpus-wide, down from 428 last round. Nothing in this batch; this worker does not own the reconcile.
- **breakdownSenseOrphan:** 0.
