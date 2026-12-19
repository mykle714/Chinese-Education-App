# Oracle run 2026-12-15T00:37Z — shard 0/2, zh, refresh

**Ended by:** convergence (§6c case 1). `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` → `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | five_hour | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| 00:37Z → ~01:00Z | null (no open window reported) | 13% → 14% | 1 | none |

Answers came only from `oracle-answers.shard-0-2.jsonl` (every apply ran with `BACKFILL_ORACLE=apply`), so the 1-point weekly rise is consistent with ~160 judge prompts on Ultra.

## Backup
`server/backups/det-20261215T003710Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Scope
`--discoverable --limit=100 --shard=0/2` → only `backfill-icons` v5 was pending, on 100 discoverable rows (人父 … 代理人). The rows were refreshed because the step is required since 2026-12-13 and these rows had no stamp yet.

## backfill-icons
- 7 apply passes. Judge prompts per pass: 81 + 53 + 19 + 5 + 1 + 1 + 1 = 161. There were 0 validator failures.
- **99/100 rows linked. 1 row was stamped `iconId` NULL:** 仁义道德 (the best score was 2/5, below the floor after 4 judged candidates). 19 rows were completed without a prompt.
- 代班 needed 5 prompts because icons8 search is nondeterministic. It ended on the Coworker icon (3/5, intent "coworker").
- **Homograph hits rejected:** 仁 kernel→almond/flax seeds (several 仁* words); 什叶派→leaf; 仁川→creek; 仙草→plain grass; 仙贝 "cracker"→flash-bang; 付清 "off"→a UI switch; 代班 "substitute"→sweetener; 仁义道德 "duty"→duty-free.
- **Calls worth a human look (accepted at 3/5):**
  - Generic `map pin` icons for 仁和区 / 仁寿 / 仁爱乡 / 仁怀县 / 仙居. They mark the word as a place name but do not identify it.
  - 仙人跳 → Phishing (lure metaphor)
  - 人矿 → Worker
  - 人类学家 → Historian figure
  - 仙去 → Angel
  - 代宗 → (Chinese) Dragon
  - 仁川 → Airport

## Guardrails (§5)
- `discoverable_without_level` = 0
- reviewed fields touched = 0 (icons write no validatable field)
- no promotion this round (refresh only)

## ⚠ Finding: `--words` convergence checks were silently capped at 50 rows
`oracle-plan.js` sets `LIMIT = Number(val('limit') || 50)` and applies it even when `--words=` is given. Since 2026-12-14 the refresh batch is 100 rows, so the §6c check `oracle-plan.js --words=<batch>` (with no `--limit`) only looked at 50 of the 100 rows.
- In this round, that check printed **0/0 while 代班 was still pending**. With `--limit=200` the same check printed 1 prompt.
- The earlier 100-row rounds today that reported "converged 0/0" (shard-0 notes from 23:06Z onward) may have closed with leftover rows. This loses no data: those rows are still unstamped, so the next `--discoverable` plan picks them up again.
- **Fix suggestion:** when `--words` is given, default `LIMIT` to the number of words. Until then, pass `--limit=<batch size>` on the convergence check. A code edit was not made in this unattended round.
