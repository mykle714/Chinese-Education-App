# Oracle run 2026-12-09T04:47:18Z — shard 3/4 (zh, NEW worker)

Single autonomous cron round. zh only. NEW role: §3 refresh was skipped, and this round ran `--new` only.

## Session budget

| Window | Start → end (UTC) | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| (five_hour not reported) | 04:47 → 05:14 | weekly_all 57% → 58% (weekly_scoped 0%) | 1 | none |

**What ended the run:** the §6c convergence gate. Re-running the planner over this batch's word list returned **0 prompts across 0 scripts**. The round stopped after one batch as instructed.

## Backup

`server/backups/det-20261209T044718Z-shard3-4-new-r0447.sql.gz`

Restore: `gunzip -c server/backups/det-20261209T044718Z-shard3-4-new-r0447.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Words (`--new`, batch of 24)

**Promoted (24 of 24, all at difficulty 6):** 打拼 · 拍拖 · 拖 · 拖吊 · 拖家带口 · 拖拉机 · 拖挂 · 拖欧 · 拖走 · 拖进 · 拖鞋 · 拼 · 拼力 · 拼图玩具 · 拼客 · 拼接 · 拼法 · 拼花地板 · 拼起来 · 拼音字母 · 推辞 · 日盛 · 昌原 · 昌宁

**Not promoted:** none. 闪闪 is still excluded as the planner's permanent residue (the all-unclustered breakdown-senses stall).

**Content drops:** none. The batch contained no slurs and no explicit words.

**Corpus:** 46,186 zh rows are now discoverable. This is a moving subset, because the backfill is still running.

## Per script

| Script | Rows updated | Notes |
|---|---|---|
| process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | all applicable | — |
| cluster-definitions | 24 | 拖 and 拼 got 4 clusters each. Every other word got 1. |
| long-definitions | 24 | The first 推辞 draft was over the 200-character cap and was shortened. |
| longdef-citations | 0 prompts | Nothing to translate. The apply step was run. |
| example-sentences | 24 (3 sentences per word) | The segmentation audit flagged 得很, 家的, 的话 and 好在. Segment exceptions: 4 tokens stored on 4 of the 72 audited sentences. |
| classifier | 24 | 拖拉机 台/辆 · 拖鞋 双/只 · 拼图玩具 套/幅 · 拼客 个/位 · 拼花地板 块 · 拼音字母 个 · all others [] |
| breakdown-senses | 22 | Review notes cover 拍拖 拍, 拼起来 起 and 拼音字母 母. |
| breakdown-elaboration | 24 | There are 7 notes, all accepted by the validator: 拍拖 (origin: Cantonese boats towing side by side), 拖吊, 拖家带口, 拖欧 (origin: a pun on Brexit), 拖鞋, 拼花地板, 拼音字母. All other words got null. |
| superposition-groups | 0 prompts | Apply reported 22 of 22 complete. |

## Uncertain / needs human review

- **拍拖:** the elaboration's origin story (Cantonese boat towing) is folk etymology, though it is widely cited. I believe it is correct but have not verified it.
- **拖欧:** this is a recent coinage, and the Brexit pun note depends on 脱欧. Worth a check that its gloss reads naturally.
- **Breakdown sense picks:** 拍 in 拍拖, 起 in 拼起来 (a resultative complement) and 母 in 拼音字母 ("letter" rather than "mother") all fit loosely.
- **Seg-audit splits:** 得很, 家的, 的话, 好在.

## Verification (§5)

- 0 of 24 rows are incomplete, and all 24 are discoverable.
- validator-reviewed rows moved since run start: 0
- `discoverable_without_level` = 0
- orphaned breakdown senses, corpus-wide: 0
- weekly_all 58% at end.
