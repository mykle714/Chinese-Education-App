# Oracle run 2026-12-15T17:07Z → 17:15Z — shard 1/2, zh, refresh

**Ended by:** convergence (§6c) — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `100 candidate rows … 0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 17:07Z → 17:15Z | 21.3% → 21.3% | 1 | none |

`five_hour` is null on this plan. Flat weekly reading: one ~8-minute icon-judge round of 149 short prompts sits inside 0.1 pt, matching this shard's earlier rounds today (20.7 → 21.3 over ~10 rounds). Answers were authored into `oracle-answers.shard-1-2.jsonl` from `oracle-prompts.shard-1-2.jsonl`, so the answer path is this session's.

## Backup
`server/backups/det-20261215T170710Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U <user> -d <db>`.

## Words
100 already-discoverable zh rows (id % 2 = 1), refreshed for `backfill-icons` v5 (the planner's "always" scope): 大局 … 大纪元. No new words, no promotions.

## Per script
`backfill-icons` (v5): judge chain 76 → 50 → 15 → 3 → 3 → 1 → 1 → 0 prompts; Errors 0 on every pass; no validator rejections.
Ended with no icon (iconId NULL, step stamped complete): 大石鸡, 大山猫, 大月氏, 大林. 大林 accepted "Taipei Towers" on the last link but the apply still reported 0 linked.

## Sample decisions
- 大排长龙 → Queue (5); 大月 → Calendar 31 (5); 大笑 → LOL emoji (5); 大犬座 → Constellation (4); 大灭绝 → Pterodactyl Skeleton (4); 大油菜 → rapeseed (5).
- Rejected as misleading: 大理石 "marble" → "Spotted Patterns" clothing-brand logo; 大帝/大朱雀 → Great Britain flag; 大奖赛/大师 → "Grand Master Key"; 大气圈 → Google Earth logo (twice); 大福 → Ford logo; 大盘尾 → Black Widow.

## Uncertain / for review
- Place names used flag or landmark stand-ins (China flag for 大武口/大港/大竹; Taiwan landmark for 大武乡/大林; Hong Kong flag for 大环), scored 3.
- 大湖 (a township) accepted a lake icon because the name literally means "big lake"; 大桥 (Da Qiao, a person) accepted a bridge for the same reason. Both scored 3.

## Guardrails
§5 `discoverable_without_level` = 0. This round ran only the icons step, which writes no validatable field. No §3c drops.
