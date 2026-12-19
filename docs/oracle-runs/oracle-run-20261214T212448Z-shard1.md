# Oracle run, shard 1/2 (NEW role, zh only), 2026-12-14 20:47Z → 21:24Z

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| five_hour: no window open (None) | weekly_all 11% → 12% (11.4% precise), resets 2026-12-21T01:00Z | 1 | none |

**How the round ended:** §6c case 1, the batch converged. The planner re-run over the batch (`--shard=1/2 --words=<batch>`) printed `3 prompt(s) total across 1 script(s)`, and all 3 were `backfill-breakdown-senses --words=扣扣,融融,霍霍`.

That is the known stall trio, not new work. An export-only pass over the three showed this:
- `Found 3 … Updated 0, Skipped 3`, and no prompts were captured.
- The component characters 扣, 融 and 霍 have 0 `definitionClusters`.

**Flat usage:** weekly_all moved 11% → 12%, which is consistent with Ultra. Every answer was authored in this session through `server/logs/oracle-answers.shard-1-2.jsonl`. I did not halt.

## Backup
`server/backups/det-20261214T204710Z-shard1-2-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (22)
| Word | id | Pronunciation | Level |
|---|---|---|---|
| 不符 | 2723 | bù fú | 5 |
| 不紧不慢 | 2751 | bù jǐn bù màn | 5 |
| 中宣部 | 3471 | zhōng xuān bù | 6 |
| 乘搭 | 4157 | chéng dā | 6 |
| 乳贴 | 4395 | rǔ tiē | 6 |
| 伊利格瑞 | 6707 | yī lì gé ruì | 6 |
| 休止符 | 6883 | xiū zhǐ fú | 6 |
| 伯利兹 | 6925 | bó lì zī | 6 |
| 防夹 | 113161 | fáng jiā | 6 |
| 陈迹 | 114095 | chén jì | 6 |
| 陆陆续续 | 114201 | lù lù xù xù | 5 |
| 顺延 | 117485 | shùn yán | 6 |
| 风吹草动 | 118267 | fēng chuī cǎo dòng | 6 |
| 斗批改 | 121013 | doù pī gǎi | 6 |
| 斗私批修 | 121025 | doù sī pī xiū | 6 |
| 鱼尾纹 | 121273 | yú wěi wén | 6 |
| 麦块 | 122367 | mài kuài | 6 |
| 麻袋 | 122527 | má dài | 5 |
| 黄庭经 | 122627 | huáng tíng jīng | 6 |
| 黑桃 | 123011 | hēi táo | 5 |
| 鼓吹 | 123463 | gǔ chuī | 6 |
| 龙纹 | 123847 | lóng wén | 6 |

**Not promoted:** 扣扣 (44655), 融融 (96535) and 霍霍 (116221). The blocker for all three is `backfill-breakdown-senses` (the stall trio).

**Corpus after promotion:** 48,919 discoverable of 114,701 zh rows. This is a moving subset, since the backfill keeps promoting rows.

## Per script
Every step ran export → author → apply.

- **dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms:** applied, and the validators rejected nothing.
- **icons:** took 6 passes. 斗私批修 re-captured judge prompts for about 5 of them before it settled.
- **hsk-level and frequency-score:** applied.
- **cluster-definitions:** applied. See the cluster review flags below.
- **process/gloss:** the gloss checks rejected two answers, and I fixed both: 中宣部 became "CCP propaganda body" and 黑桃 became "spade".
- **long-definitions:**
  - The reviewer rejected 乘搭 and 不紧不慢. The adjudicator picked the opus draft for both.
  - 顺延's first draft was rejected; the retry was accepted.
- **citations:** applied.
- **example-sentences:** chained until PENDING was 0.
  - Seg-audit, sentence 1: split 的话 and 人们.
  - Seg-audit, sentence 2: split 才能 in the 龙纹 sentence.
  - Seg-audit, sentence 3: all `[]`.
  - 顺延 got an extra sentence, 因为天气不好，航班都顺延到了下午。, which passed its own seg-audit and tagger.
- **classifier:** 22 answered, Updated 22, 0 errors. Non-empty classifiers:
  - 乳贴 对/片
  - 休止符 个
  - 鱼尾纹 条/道
  - 麻袋 个/条
  - 黄庭经 部/本
  - 黑桃 张
  - 龙纹 条
- **breakdown-senses:** 21 answered, Updated 21. Each reviewNote is listed under "Anything uncertain" below.
- **breakdown-elaboration:** 22 notes, 16 validator reviews, and 1 over-cap/critique retry. Ended at PENDING 0.
  - Null notes: 乘搭, 乳贴, 防夹, 陆陆续续, 麻袋, 龙纹.
  - My validator review rejected 不符's first note, "Not match tally". The quote added a word that is not in the characters. The retry, "Not tally", was accepted.
  - 斗批改's note was cut under the 100-character cap.
- **superposition-groups:** 5 characters (兹, 宣, 搭, 瑞, 符), Updated 5.
  - 宣 has two forced single-stroke tiles: the top and bottom bars of 亘's 二, which sit far apart around 日.
  - 搭 has one forced single-stroke tile: the 一 inside 亼, boxed in by closed parts.

## Cluster review flags
Six `⚠ CLUSTER REVIEW` flags came from cluster-definitions:
- 防夹: POS.
- 风吹草动: literal gloss.
- 斗批改 and 斗私批修: slogans.
- 鼓吹: negative tinge.

## Guardrail evidence (§5)
- `discoverable_without_level` = 0.
- Validated-field query (example-sentences ranAt > 2026-12-14T20:47Z, approve/flag) = 0 rows.
- Orphan-sense drift: 0 rows corpus-wide.

## Sample content
- 黑桃 longDef: "The black suit of playing cards marked with a pointed leaf shape. In many card…"; sentence: 我手里只剩下一张【黑桃】了。
- 风吹草动 longDef: "A four-character saying for being on edge, where even a tiny hint of…"; sentence: 一有【风吹草动】，他就紧张得睡不着。
- 鼓吹 sentence: 有些人到处【鼓吹】这种减肥方法。
- 龙纹 sentence: 在古代，只有皇帝才能穿有【龙纹】的衣服。
- 顺延 sentence: 节日如果正好是星期天，假期就顺延一天。
- 不符 elaboration: “Not tally”: 符 was a split tally whose two halves had to fit together. Here they don't.

## Anything uncertain
- **Pinyin data defect:** 斗批改 and 斗私批修 display "doù" (an invalid diacritic placement for dòu). Same class as 豆袋弹 and 板块构造 in earlier rounds; this comes from the source data, not this round.
- **Breakdown-sense reviewNotes:**
  - 中 in 中宣部 is an abbreviation of 中共.
  - 伊利格瑞 and 伯利兹 are phonetic transliterations.
  - 修 in 斗私批修 means "revisionism", mapped to "to repair".
  - 麦 in 麦块 is phonetic.
  - 鼓 in 鼓吹 means "to rouse".
- **乳贴:** authored as clinical clothing vocabulary (§3c: not a drop).
- **The stall trio 扣扣/融融/霍霍 keeps winning a shard-1 batch slot every round** and can never be promoted until 扣/融/霍 get clusters. Their single-char rows need `backfill-cluster-definitions` (they are not discoverable). Alternatively, breakdown-senses could stamp words whose components all lack clusters. Either one would free 3 slots per round.

## Content-policy drops
None this round.
