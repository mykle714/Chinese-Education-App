# Oracle run 20261204T103244Z — shard 2/4, zh `--new`

- **Scope:** zh only. The worker role was NEW, so `--discoverable` was not run. Every planner call used `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T103244Z-shard2-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 来得及, 公燕, 六宫, 冰桥, 冷宫, 刺儿, 刺刀, 刺客, 刺目, 刺花, 劳燕分飞, 十二宫, 南宫市, 南燕, 及其, 及时行乐, 及物, 及耳, 司汤达, 四物汤, 天桥, 子宫, 子宫环, 守宫, 宫位
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch (POS, longDefinition, exampleSentences, frequencyScore, breakdown, difficulty) | 0 |
| Rows carrying the `oracle: true` stamp | 25/25 |
| Approved/flagged validations overwritten | 0 |
| discoverable rows without a level | 0 |
| Orphaned breakdown senses, corpus-wide | 0 |
| Corpus after | 36,413 of 114,701 zh rows are discoverable. This subset is still growing |
| Usage | weekly_all 31% at the end; no five_hour window reported |

## Promoted (id · level)
来得及 7658 L4 · 公燕 11846 L6 · 六宫 11978 L6 · 冰桥 12582 L6 · 冷宫 12686 L6 · 刺儿 14162 L6 · 刺刀 14166 L5 · 刺客 14170 L5 · 刺目 14186 L6 · 刺花 14198 L6 · 劳燕分飞 15666 L6 · 十二宫 16434 L6 · 南宫市 16974 L6 · 南燕 17078 L6 · 及其 18102 L5 · 及时行乐 18106 L6 · 及物 18110 L6 · 及耳 18114 L6 · 司汤达 19378 L6 · 四物汤 23670 L6 · 天桥 28630 L5 · 子宫 31018 L5 · 子宫环 31022 L6 · 守宫 31638 L6 · 宫位 32482 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, POS, word-forms, hsk, frequency-score | 25/25 |
| cluster-definitions | 25/25. The 刺儿 cluster tiebreak needed a retry |
| long-definitions | 25/25. 及其 and 六宫 needed retries |
| longdef-citations | 0 prompts; applied and stamped |
| example-sentences | 25/25 with 3 sentences each, through the audit and tag links |
| breakdown-senses | 25/25 |
| classifier | 11 rows have classifiers: 公燕 次/场, 冰桥 座, 刺儿 根, 刺刀 把, 刺客 个/名, 四物汤 剂/碗, 天桥 座, 子宫 个, 子宫环 个, 守宫 只/条, 宫位 个. The other 14 are `[]` |
| breakdown-elaboration | 19 notes, 6 null (冰桥, 刺儿, 南宫市, 南燕, 及其, 守宫). Sound notes: 及耳, 司汤达. Origin notes: 六宫, 劳燕分飞. Every other note is an image note. The validator accepted all 19. The 六宫 draft was 102 characters, over the 100-character cap, and was trimmed before it was submitted |
| superposition-groups | 0 prompts (all 38 characters were already current); applied, 25/25 rows complete |

## Flags for human review
- **Breakdown gloss for 燕 is the wrong sense.** In both 公燕 and 劳燕分飞, 燕 carries the gloss "Yan, a vassal state". 公燕 uses it as a loan for 宴 (banquet), and 劳燕分飞 means swallow. The 燕 character has no candidate-sense list to pick from, so this is a gap in the 燕 clusters or in the breakdown. The elaboration notes were written against the true senses.
- **Segmenter defect:** in a 南宫市 sentence, 邢台 was split into 邢 + 台. 台 was tagged "platform, stage", the nearest sense available.
- **Segmentation-audit flags** (stored as segment exceptions): 结了 (冰桥), 要有 (及物), 书写 (公燕), 的话 (刺儿), 成了 (六宫), 新修 (天桥).
- **BREAKDOWN SENSE REVIEW:** 公燕, 刺客, 刺花, 劳燕分飞 (劳 = shrike), 十二宫, 南宫市, 及时行乐, 及耳 and 司汤达 (both transliterations), 四物汤, 守宫, 宫位.
- **Reading:** 南燕 is Yān1, the state name.
- **CLUSTER REVIEW:** 天桥 merges the Beijing and Jinan Tianqiao districts into one cluster.
- **SHORT GLOSS REVIEW:** 冷宫 → "palace of exile", 天桥 → "Tianqiao district", 刺儿 → "to mock".

## Disclosure
Oracle mode: the same model authored and then reviewed these answers. Every answer passed the pipeline's unmodified validators.
