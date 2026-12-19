# Oracle run, shard 1/2 (NEW role, zh only), 2026-12-14 18:47Z → 19:22Z

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| five_hour: no window open (None) | weekly_all 11% → 11% (10.5% precise), resets 2026-12-21T01:00Z | 1 | none |

**How the round ended:** §6c case 1, the batch converged. The planner re-run over the batch (`--shard=1/2`) printed `3 prompt(s) total across 1 script(s)`, and all 3 were `backfill-breakdown-senses --words=扣扣,融融,霍霍`. That is the known stall trio: their component characters have no clusters, so the step can never stamp them. It is not new work.

**Flat usage:** weekly_all stayed at 11% for the whole round. This is consistent with Ultra (a full 25-word round reads ~0.0%). Every answer was authored in this session through the oracle answers file. No halt.

## Backup
`server/backups/det-20261214T184711Z-shard1-2-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (22)
| Word | id | Level |
|---|---|---|
| 续集 | 86489 | 5 |
| 罗纹 | 86907 | 6 |
| 老大娘 | 87737 | 4 |
| 老娘 | 87757 | 5 |
| 而今 | 88019 | 5 |
| 胡吹 | 89439 | 6 |
| 胡桃 | 89465 | 5 |
| 脑袋 | 90043 | 3 |
| 至今 | 91215 | 5 |
| 旧迹 | 91591 | 6 |
| 舞娘 | 91699 | 6 |
| 花纹 | 92413 | 5 |
| 茶袋 | 93035 | 4 |
| 虎纹伯劳 | 95795 | 6 |
| 蛇纹岩 | 96131 | 6 |
| 血块 | 96937 | 5 |
| 血迹 | 97047 | 5 |
| 行李袋 | 97167 | 4 |
| 衣夹 | 97421 | 5 |
| 衣袋 | 97443 | 5 |
| 袋子 | 97595 | 3 |
| 袋鼠国 | 97599 | 6 |

**Not promoted:** 扣扣 (44655), 融融 (96535) and 霍霍 (116221). The blocker for all three is `backfill-breakdown-senses` (the stall trio).

**Corpus after promotion:** 48,875 discoverable of 114,701 zh rows.

## Per script
Every step ran export → author → apply.

- **dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions:** applied with no validator rejections.
- **backfill-icons:** took 4 passes.
- **long-definitions:** took 4 register retries. The adjudicator picked the opus candidate.
- **longdef-citations:** the export captured 0 prompts. It was applied anyway.
- **example-sentences:** ran the full chain for all 3 sentences.
  - Seg-audit split 工人们 → 人们, plus 有一点, 多年 (twice), 手把 and 完了.
  - The 茶袋 rewrite went through its own seg-audit and tagger.
  - Final apply: Updated 1, Failed 0.
- **classifier:** 22 prompts, Updated 22, 0 errors.
- **breakdown-senses:** 17 prompts, Updated 17, 0 failed. One self-flag: `⚠ BREAKDOWN SENSE REVIEW 虎纹伯劳`. In 伯劳 ("shrike") the characters are a phonetic bird name, so no candidate sense really fits 伯 or 劳.
- **breakdown-elaboration:** 22 prompts and 9 reviews. 罗纹's note was rejected (the gauze picture was a simile, not documented history). Its retry was answered null. Final Failed 0.
- **superposition-groups:** 0 prompts (no character needed a model call). Applied.

## Cluster review flags
- 融融 (id=96535): 'happy' kept together (其乐融融)
- 老娘 (id=87757): 'my old lady' may mean 'my wife'; the grandmother and midwife senses are dialectal
- 脑袋 (id=90043): the reading was given as 'nao3 dai'; nao3 dai5 was used

No `SENSE SPLIT` lines appeared.

## Guardrails
- `discoverable_without_level` = 0.
- The validated-field check (approved or flagged rows whose example sentences were rewritten after 18:47Z) returned 0 rows.
- The corpus-wide orphan breakdown-sense drift count is 0 after the round, so no drift was created.
- Every promoted row has partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown and difficulty.

## Content samples
**Long definitions:**
- 续集: "A later book, film, or show that carries on the story of an earlier one. It can also mean the next part of a series that comes out after the first."
- 胡桃: "The nut of the walnut tree, with a hard wrinkled shell, or the tree itself. Its kernel looks like a brain. Many Chinese people eat walnuts believing they are good for the brain because of that look."
- 脑袋 (brains sense): "A person's mind and ability to think things through. It is used to praise or mock how smart someone is, or to tell someone to think harder."

**Example sentences:**
- 这部电影的续集明年夏天上映。
- 你觉得续集比第一部好看吗？
- 用过的茶袋可以放进冰箱里去除异味。
- 小时候，我常在老娘家过暑假。
- 这座桥建于明朝，至今已有五百多年了。

**Breakdown notes:**
- 胡桃 (origin): “Foreign peach”: a peach-like nut brought into China from Central Asia.
- 蛇纹岩: “Snake-pattern rock”: its mottled green looks like snakeskin, as in English “serpentine”.
- 袋鼠国: “Pouch-mouse country”: the kangaroo is a “pouch mouse”, so Australia is its land.

## Uncertain, for a human to double-check
- **Breakdown senses picked as the nearest label:**
  - 虎纹伯劳: 伯/劳 are phonetic and the labels are arbitrary.
  - 而今: 而 is tagged "and".
  - 续集: 集 is tagged "episode (classifier)".
- **Classifiers:** 旧迹 ["处"] and 血迹 ["处","块"] are judgment calls.
- **Oracle disclosure:** the same session authored and reviewed every answer.

## Content-policy drops
None.
