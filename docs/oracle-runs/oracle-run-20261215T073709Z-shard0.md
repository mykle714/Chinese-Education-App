# Oracle run — 2026-12-15T07:37Z, shard 0/2 (zh, refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 07:37Z–07:46Z | 18.6% → 18.6% | null (no window reading) | 1 |

The run ended at §6c case 1: `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` printed **0 prompt(s) total across 0 script(s)**.
A flat weekly reading is normal for a short icon-judge round on Ultra. All answers came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T073709Z-shard02-0737.sql.gz`. To restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
There were 100 already-discoverable zh rows (劳累 … 北海道). Their only pending step was `backfill-icons` v5, which is required and always runs. No new words were promoted.

## Per script: backfill-icons v5
- 8 apply links answered 86 + 58 + 18 + 8 + 2 + 1 + 1 + 1 = 175 judge prompts. The validator rejected none of them.
- 85 rows were linked through the judge or the cache. The rest needed no prompt.
- 1 row was stamped with a NULL icon: **北朱雀**. Its only candidate was a peacock (2/5, below the floor). It appears as "no icon" on every pass, as 克里米亚 did before.
- **势态 came back in 8 consecutive passes.** The icons8 first result for "situation" changes between calls (So So hand → Head in Sand → …), so each pass starts a new chain. I steered it back to an answered chain, and it settled on the Weather forecast icon (3/5).

## Judgment calls worth a look
- 北京市 → Great Wall (3/5); the Temple of Heaven and Forbidden City searches found nothing useful.
- 北周 / 北朝 → Pagoda (3/5) as a stand-in for "Chinese dynasty".
- 北洋系 → Soldier (military chevrons, 3/5).
- 势态 → Weather forecast (3/5) as a stand-in for "reading the situation".
- 包皮 → wrapped Gift (4/5), for the "wrapping" sense (the row also lists "foreskin").
- 北爱尔兰 → UK flag. The Republic of Ireland flag was rejected.

## Guardrails
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no reviewed field could have been touched.
- No content-policy drops.
