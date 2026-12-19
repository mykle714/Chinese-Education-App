# Oracle run 2026-12-15T09:47Z → 09:54Z — shard 1/2, zh, refresh (unset role)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| single round | 19.3% → 19.4% | not reported (null) | 1 |

Ended by **§6c case 1 — converged**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261215T094712Z-shard1-2.sql.gz`
Restore: `gunzip -c server/backups/det-20261215T094712Z-shard1-2.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (南岛 … 卡尔顿, ids odd), refreshed because `backfill-icons` v5 (required zh step) was unstamped. No `--new` work, no promotions.

## Per script — backfill-icons v5
- Judge chain: 99 → 73 → 8 → 1 → 0 prompts; all answers passed the validator; Errors 0.
- Linked: 26 + 65 + 7 + 1 = 99. Stamped with `iconId` NULL: 1 (博福斯 — icons8 returned no candidate, no prompt was ever captured).
- 南泥湾's chain restarted once (icons8 re-search on apply returned the original candidate, a pumpkin); re-rejected toward "farm field", accepted on the next link.

## Sample judgments
- 南极 (south pole): rejected "Christmas Penguin" (holiday mascot) → "Antarctica" → accepted the Antarctica icon.
- 卡司 (cast, acting): rejected "Cast / Healthcare" (plaster-cast homograph) → "actors" → accepted Actors / Cinema.
- 博尔德 (Boulder, CO): rejected "Rock" (boulder homograph) → "Colorado" → accepted Colorado / Maps.
- 卡尼丁 (carnitine): rejected "AK 47" → "supplement pills" → accepted Supplement Bottle.
- Place names with no distinctive pictogram (≈20 counties/districts) were steered to "map location" and accepted at score 3 on a generic Map icon; personal names (博尔顿, 卡内基, 卡梅伦, 卡尔文, 卡尔顿, 卡恩) to "name tag". These are weak cues — a human may prefer NULL for them.

## Uncertain / worth a look
- 南投 / 南投县 got a generic Mountain icon (intended: Sun Moon Lake). 卡位 (jockey for position) got a generic Exercise icon. 博学多才 ended on an Owl ("wise owl" metaphor).

## Guardrail evidence (§5)
- discoverable_without_level = 0; reviewed rows with icons stamped this round = 0; breakdown orphan count 0 (no clustering touched).
- No content-policy drops.
- Flat-ish usage (19.3 → 19.4%): consistent with prior icon-only rounds (~0.1 pt each); every answer came from `oracle-answers.shard-1-2.jsonl` written in this session.
