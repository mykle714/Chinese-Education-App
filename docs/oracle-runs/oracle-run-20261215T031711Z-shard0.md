# Oracle run 2026-12-15T03:17Z (shard 0/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 03:17Z → ~03:45Z | 14.9% → 15.1% | null (no open window reported) | 1 |

The round ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --limit=200` printed **0 prompt(s) total across 0 script(s)**. No guardrail tripped and the round was not parked.
Usage rose by 0.2 points. That is in line with earlier icon-judge rounds on Ultra, so the flat-usage check does not apply. All answers came from `server/logs/oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T031711Z-shard0-0317.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
Plan: `--discoverable --limit=100 --shard=0/2` returned only `backfill-icons` (v5, always), on 100 discoverable rows from 传道书 to 先天. The rows were refreshed because their backfill-icons stamp was below manifest v5. No `--new` work was done and nothing was promoted.

## Per script: backfill-icons v5
- Export: 95 judge prompts; the other 5 rows were done without a prompt.
- Apply links: 95 → 64 → 24 → 11 → 1 → 2 → 0 prompts, so **197 judge answers authored**, with 0 validator failures.
- Result: **97 rows linked, 3 stamped `iconId` NULL**: 传销 (scam/recruitment angles all rejected), 充好 and 充军 (no acceptable candidate).
- Words that re-captured a prompt because icons8 search is nondeterministic: 元资料 (tag → data, accepted at 3) and 充作.

## Judgment calls worth a look (all accepted at 3/5)
- 伤天害理 → Torture (stands for an outrageous act)
- 元代 / 元末 → Great Wall (a generic Chinese-dynasty symbol, not Yuan-specific)
- 元肉 → Lychee (stands in for longan)
- 元阳县 → Rice Bowl (meant to evoke its rice terraces)
- 元山 → North Korea flag
- 尽管 → Yin Yang (stands for contrast, as in "although")
- 尽可能 / 充其量 → Speedometer
- 先兵后礼 → Sword
- 元配 → Bride
- 优步 → Uber Eats logo

Rejected outright as homographs: Arch Linux for 元恶, the Opera browser for 元曲, Notion for 先入为主, a phone charger for several 充- words, Yuan currency for the Yuan dynasty, and the DC Atom character for 价电子.

## Guardrail evidence
- `discoverable_without_level` = 0.
- Reviewed fields touched since round start = 0. Icons write no validatable field.
- The writer ran only with `--words=<batch>`, and every apply was guarded against an empty list.

## Content-policy drops
None.
