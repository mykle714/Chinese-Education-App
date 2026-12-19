# Oracle run 20261209T214711Z (shard 3/4, zh, NEW worker)

- **Backup:** server/backups/det-20261209T214711Z-shard3-r2147.sql.gz
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). No --discoverable scope (owned by another worker).
- **Batch (25):** 扣扣,卖完,圣多明各,游手好闲,玩完,用完,考完,致敬,走避,退避三舍,避,避免,避开,避难所,避震鞋,避风处,闲人,闲坐,闲情,闲空,闲章,闲话,阿附,附上,附加

## Result
- Promoted **24/25** (`promote-discoverable.js --apply`).
- Not ready: **扣扣** (id 44655), blocked on backfill-breakdown-senses: all its components are unclustered (a known stall, planner residue 1).
- Final planner re-run: 1 prompt / 1 script (`--words=扣扣`), which counts as converged.

## Verification
| Check | Result |
|---|---|
| batch discoverable / incomplete | 24 / 0 (避 has NULL breakdown; expected, breakdown is multi-char only) |
| discoverable_without_level (corpus) | 0 |
| breakdown-sense orphan drift (discoverable) | 0 |
| validator guard hits since run start | 0 |
| corpus discoverable (zh, moving subset) | 47825 |
| weekly_all at end | 77.6% (resets 2026-12-14T01:00Z) |

## Review flags
- **CLUSTER REVIEW:** 闲空 ('idle' adjective kept in the same cluster as 'free time'; could be split).
- **SHORT GLOSS REVIEW:** 圣多明各, 闲人.
- **Long definition:** 闲空's adjective definition was rejected for citing an idiom and then rewritten.
- **Example sentences:** these segments were split by seg-audit: 下雨 (in 避一下雨), 在一起 (in 坐在一起), 才能 (in 怎样才能). These were tagged with no sense: 下 (two sentences), 条件.
- **Breakdown senses, review notes:** 玩 in 玩完 is idiomatic. 多 and 明 in 圣多明各 are phonetic only. 游 in 游手好闲 = "idle".
- **Breakdown elaboration:** 8 notes, all accepted by the validator: 玩完, 圣多明各 (sound), 退避三舍 (origin: the Jin prince's 90-li retreat), 游手好闲, 闲章, 闲人, 闲话, 阿附. 15 null.
- **Classifiers:** 避难所 [个, 处], 避震鞋 [双, 只], 闲章 [枚, 方], 闲人 [个], 闲话 [句]. 19 with none.
- **Superposition:** 0 to author (38 chars already current).
- No slurs or explicit content dropped.
