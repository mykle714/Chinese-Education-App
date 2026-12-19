# Oracle run 2026-12-15T06:17Z (shard 0/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 06:17Z–06:24Z | 17.6% → 17.7% | null (no open window reading) | 1 | none |

The round ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` printed `0 prompt(s) total across 0 script(s)`.
Weekly use stayed about flat. That is expected for ~180 short icon-judge answers on Ultra. Every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T061709Z-shard02-0617.sql.gz`.
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
There were 100 discoverable zh rows (列车员 … 刺破). The only pending step was `backfill-icons` v5 (always-version refresh). No rows were promoted, because this was not a `--new` round.

## Per script: backfill-icons
- There were 5 apply passes, and 89 + 62 + 20 + 9 = 180 judge prompts were authored. The validator rejected no answers.
- 84 rows got a judge-accepted icon (25 + 42 + 11 + 6 across the passes). About 10 rows completed without a prompt.
- 6 rows were stamped with `iconId` NULL:
  - 初文, 别无 and 别无他用 stayed below the score floor of 2/5 after 4 judged candidates.
  - 刺史 (Shrek) and 刺激物 (an irritant hazard sign) were below the floor after 1 judged candidate.
  - 制度化 had no search match.

## Sample judgments
- Accepted:
  - 初创公司 → launched rocket (4)
  - 利纳克斯 → Linux logo (5)
  - 别针 → Safety Pin (5)
  - 初潮 → menstruation/periods (4, clinical)
  - 利维坦 → Whale (3)
  - 制空权 → Fighter Jet (4)
- Rejected:
  - 利益输送 → Star of David: unrelated, and inappropriate for this word
  - 初步 → heating Draft (homograph)
  - 刺客 → Deadpool (franchise character); a ninja was accepted instead

## Worth a human look (weak 3/5 accepts)
- 别克 → generic Car (brand)
- 刺五加 → Mortar and Pestle
- 利什曼病 → Sick/bandage
- 别子 → Padlock
- 初夜 → partly-cloudy night (the night sense only; the "first sexual encounter" sense is deliberately not pictured)

## Guardrails
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no reviewed field could be touched.
- There were no content-policy drops.
