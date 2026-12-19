# Oracle run — 2026-12-15T05:47Z → 05:53Z (shard 1/2, zh, unset role → refresh)

**Ended by:** §6c case 1 — batch converged. `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s).`

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 05:47–05:53Z | 16.8% → 17.1% (both shards draw on it) | not reported (null) | 1 | none |

## Backup
`server/backups/det-20261215T054710Z-s12.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (公公 … 六家, id % 2 = 1), refreshed by `backfill-icons` v5 only (planner: version-stale/missing icon step). No `--new` work this round; nothing promoted.

## Per script
`backfill-icons` (v5): judge chain 71 → 54 → 14 → 6 → 1 → 0 prompts, Errors 0 on every apply, no validator rejections.
Result: **98 linked, 2 iconId NULL** — 六合八法 (icons8 only returned number-6 / taekwondo / acrobatics / generic user glyphs), 六四事件 (June-calendar, Christmas candle, Halloween headstone, plain flower rejected; chain ended null).

## Sample authored judgements
- 公立 "public" → generic Messaging/"Public" status glyph: rejected (2) → "school" → School icon accepted (4).
- 公章 "official seal" → Seal (the animal): rejected (1) → "stamp" → rubber stamp accepted (5).
- 公羊 "ram" → Ram truck logo: rejected (1) → "sheep" accepted (4).
- 公知 → Futurama Professor Farnsworth and Google Scholar logo both rejected as trademarks → "thinker" → Critical Thinking accepted (3).
- 公民投票/公民表决 → plain cardboard "Box" for "ballot box" rejected → "vote" → checked checkbox accepted (3).

## Uncertain / worth a human look
- Several weak-but-accepted stand-ins at score 3: 公营/公营经济/公费 → municipal building; 六分仪 (sextant) → compass; 六价 → molecule; 公因式 → equation icon (re-captured once with a new icons8 variant, `(none)` category).
- 公众人物 re-captured its first prompt from scratch mid-chain (new figure-skating variant); the existing celebrity answer then linked it.

## Guardrails
validatedClause-protected fields moved: 0. discoverable_without_level: 0. rows_with_orphaned_sense: 0 (unchanged). Content-policy drops: 0.
Answers provably from `server/logs/oracle-answers.shard-1-2.jsonl` (scripts `server/logs/ans.r0547.l1–l5.py`).
