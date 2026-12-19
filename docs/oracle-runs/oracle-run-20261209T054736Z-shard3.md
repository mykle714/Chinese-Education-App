# Oracle run 2026-12-09T05:47:36Z — shard 3/4 (zh, NEW worker)

Single autonomous cron round. zh only. NEW role: §3 refresh was skipped, and this round ran `--new` only.

## Session budget

| Window | Start → end (UTC) | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| (five_hour not reported) | 05:47 → 06:15 | weekly_all 58% → 59% (58.5 precise; weekly_scoped 0%) | 1 | none |

**What ended the run:** the §6c convergence gate. Re-running the planner over this batch's word list (`--full --shard=3/4`) returned **0 prompts across 0 scripts**. The round stopped after one batch as instructed.

## Backup

`server/backups/det-20261209T054736Z-shard3-4-new-r0547.sql.gz`

Restore: `gunzip -c server/backups/det-20261209T054736Z-shard3-4-new-r0547.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Words (`--new`, batch of 24)

**Promoted (24 of 24):** 昌江 · 有责任 · 朝鲜半岛 · 朝鲜文 · 朝鲜语 · 杜 · 杜口 · 杜塞 · 杜拜 · 杜松子酒 · 杜绝 · 杜集区 · 东君 · 东昌区 · 梁上君子 · 植树 · 植牙 · 植物油 · 植物群 · 植皮 · 植发 · 极盛时期 · 乐昌破镜 · 民事责任

**Levels:**
- HSK4: 有责任, 植树, 植物油
- HSK5: 朝鲜半岛, 朝鲜文, 朝鲜语, 杜拜, 杜松子酒, 杜绝, 植牙, 植发
- HSK6: all other words

**Not promoted:** none. 闪闪 is still excluded as the planner's permanent residue (the all-unclustered breakdown-senses stall).

**Content drops:** none. The batch contained no slurs and no explicit words.

**Corpus:** 46,284 zh rows are now discoverable. This is a moving subset, because the backfill is still running.

## Per script

| Script | Rows updated | Notes |
|---|---|---|
| process-definitions-array, parts-of-speech, word-forms, hsk-level | all applicable | — |
| frequency-score | 24 | 1: 杜口, 杜塞, 东君, 乐昌破镜. 3: 朝鲜半岛, 朝鲜语, 杜拜, 杜绝, 植树, 植牙, 植物油, 植发. 4: 有责任. 2: all the rest. The export prints "Errors: 24", which is normal for this script. |
| cluster-definitions | 24 | 昌江 has 2 clusters (Changjiang place name / Chang River). 杜 has 2 clusters (to stop/prevent / birchleaf pear). Every other word has 1. CLUSTER REVIEW lines cover 杜 (the verb is mostly bound/literary and free 杜 is chiefly a surname), 梁上君子 and 乐昌破镜 (literal gloss kept alongside the figurative one). There were no SENSE SPLIT or SENSE RENAMED lines. |
| long-definitions | 24 | The drafts were revised to drop register and regional notes, avoid citing 杜松, and stay within the 200-character cap. |
| example-sentences | 24 | The reviewer rejected 杜 sentence 1 and 乐昌破镜 sentence 0. Both were rewritten and accepted. Segment exceptions stored: 似的, 真是, 才能 ×2. |
| classifier | 24 | 杜 [棵] · 杜松子酒 [杯, 瓶] · 梁上君子 [个] · 植牙 [颗] · 植物油 [瓶, 桶] · all others [] |
| breakdown-senses | 23 | Review notes cover 朝 in 朝鲜 (a state name), 任 in 责任, 杜拜 (a transliteration), 杜 in 杜松, 杜集区 (a place name), 乐 in 乐昌 (Princess Lechang), and 子 in 君子. |
| breakdown-elaboration | 23 | There are 8 notes, all accepted by the validator: 杜口, 杜拜 (sound), 杜松子酒, 东君 (sun god), 梁上君子 (origin: the Han official Chen Shi and a thief on his beam), 植皮, 植发, 乐昌破镜 (origin). 植牙's draft was rejected for a made-up seedling simile, and the repair wrote null. All other words got null. |
| superposition-groups | 1 | The character 杜 was split into 木 + 土. That unblocked the 7 杜-words. |

## Uncertain / needs human review

- **景德镇 segmentation:** in the 昌江 example sentences the segmenter split 景德镇 into 景/德/镇. The seg audit cannot report single-character segments, so the place name ended up with per-character labels (scenery / virtue / small town). The fix belongs in the segmenter dictionary. It is the same proper-noun gap as 四川/沈阳/成都 in the 03:47 round.
- **杜 sentences:** they use the bound/literary constructions 以杜后患 and 防微杜渐, because free-standing verbal 杜 barely exists in modern Chinese.
- **Breakdown sense picks that only fit loosely:**
  - 朝 → "dynasty / reign" in 朝鲜 (no name sense exists)
  - 任 → "to appoint / take a post" in 责任
  - 杜 → "birchleaf pear" in 杜松 (juniper)
  - 杜 → "to stop" in 杜拜 and 杜集区 (transliteration / place name)
  - 乐 → "happy" in 乐昌
  - 子 → "noun suffix" in 君子
- **Origin notes stated as fact:**
  - 东君 (the sun god from the Chu Ci *Nine Songs*)
  - 梁上君子 (Chen Shi, *Book of the Later Han*)
  - 乐昌破镜 (the Chen-dynasty story of Princess Lechang)

  All three are well-attested allusions.

## Verification (§5)

- 0 of 24 rows are incomplete, and all 24 are discoverable. Every row has POS, long definition, example sentences, frequency score, breakdown, classifier, and a difficulty from 4 to 6.
- validator-reviewed rows moved since run start: 0
- `discoverable_without_level` = 0
- orphaned breakdown senses, corpus-wide: 0
- weekly_all 59% (58.5) at end.
