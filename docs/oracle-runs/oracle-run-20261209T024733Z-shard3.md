# Oracle run 2026-12-09T02:47:33Z — shard 3/4 (zh, NEW worker)

Single autonomous cron round. zh only. NEW role: §3 refresh was skipped, and this round ran `--new` only.

## Session budget

| Window | Start → end (UTC) | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| (five_hour not reported) | 02:47 → 03:17 | weekly_all 55% → 56% | 1 | none |

**What ended the run:** the §6c convergence gate. Re-running the planner over this batch's word list returned **0 prompts across 0 scripts**. The round stopped after one batch as instructed.

## Backup

`server/backups/det-20261209T024733Z-shard3-4-new-r0247.sql.gz`

Restore: `gunzip -c server/backups/det-20261209T024733Z-shard3-4-new-r0247.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Words (`--new`, batch of 24)

**Promoted (24 of 24):** 面饼 · 不用谢 · 不辞而别 · 久负盛名 · 交汇处 · 人字拖鞋 · 依属 · 依撒依亚 · 依然 · 依托 · 依云 · 保鲜纸 · 修辞 · 先君 · 分解代谢 · 创汇 · 北朝鲜 · 汇入 · 汇合 · 汇水 · 汇演 · 汇编语言 · 汇丰银行 · 汇点

**Not promoted:** none.

**Corpus:** 45,990 zh rows are now discoverable. This is a moving subset, because the backfill is still running.

## Per script

| Script | Rows updated | Notes |
|---|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | all applicable | — |
| cluster-definitions | 24 | Senses were split for 依云 (Evian / Évian-les-Bains), 先君 (3 senses) and 汇入 (flow into / import data). There were 5 self-flagged reviews (below). |
| long-definitions | 24 | The review rejected 3 drafts. The adjudicator picked the opus draft each time. |
| longdef-citations | 0 prompts | The apply step was run. |
| example-sentences | 24 | 63 sentences were audited. Segment exceptions were stored for 家老, 都会 and 完了. The repairs for 依属 and 汇点 were accepted. **The 汇入 repair was dropped** (see Uncertain). |
| classifier | 24 | 人字拖鞋 双/只 · 依云 瓶 · 保鲜纸 卷/张 · 先君 位 · 汇演 场/台 · 汇编语言 种/门 · 汇丰银行 家 · 面饼 张/块 · all others [] |
| breakdown-senses | 24 | Every character was assigned. Review notes cover the phonetic transliterations (依撒依亚, 依云), 依然's 依/然, 修辞 修 = "to decorate", 代谢 代/谢, 朝鲜 朝 = "morning", and 汇 in 汇演/汇编语言 = "a class; a collection" (the closest available label to "gather/assemble"). |
| breakdown-elaboration | 24 | There are 13 notes, all kept after review except one, and 11 nulls. 创汇 was rejected as restates_definition and repaired to null. 依撒依亚 and 依云 got "sound" notes. |
| superposition-groups | 4 chars | 君 拖 盛 鲜 were authored. 鲜's 鱼 was kept whole, because splitting it would leave its bottom bar as a lone stroke. |

## Uncertain / needs human review

- **汇入 example sentence:** the retry answer did not include `"sense"`. The script silently dropped the repair and **kept the rejected sentence** "下班的人群汇入了地铁站。". It needs a regenerate pass, or a validator could flag it.
- **久负盛名 cedict glosses:** "seasoned" and "special reserve" are odd marketing glosses that were carried into the clusters.
- **人字拖鞋:** the definitions keep the see-also gloss "see also 人字拖[ren2 zi4 tuo1]".
- **汇合:** the "fuse / fusion" glosses were flagged during clustering.
- **The 依云 and 先君 cluster splits** were self-flagged and should be confirmed.
- **Segmentation:** in the 久负盛名 sentence, 杭州 is segmented as 杭/州. In 一家大公司, the 一家 tag used the nearest label, "a school or group".

## Verification (§5)

- `discoverable_without_level` = 0
- validator-reviewed rows in the batch: 0, so there were no protected fields to disturb
- cross-row drift: none reported by the planner
