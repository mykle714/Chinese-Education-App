# Oracle run — 2026-12-15T15:17Z, shard 0/2, zh, refresh (--discoverable)

## Session budget
| Window | five_hour before → after | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| (no 5-hour window open) | null → null | 20.8% → 20.8% | 1 | none |

**How the round ended:** it converged. `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` printed `0 prompt(s) total across 0 script(s)`.
The weekly reading stayed flat. That is benign: this was a small round of icon judging on the Ultra plan, and every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T151712Z-shard0-2.sql.gz`.
Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words
These are 100 discoverable zh rows, 多发病 … 大国 (the 多/夜/梦/大 run). Only `backfill-icons` v5 was pending, because the step is new and always runs.
Cross-row drift was 0 corpus-wide on both probes.

## Per script: backfill-icons
- **Prompts:** 4 apply passes, 79 + 47 + 13 + 3 = 142 judge prompts, all authored. 21 rows produced no judge prompt on export.
- **Result:** 98 rows have an `iconId`. 2 rows were stamped with a NULL icon:
  - **多神教**: best score 2/5. icons8 kept returning "Hindu Swastik" for the hindu-temple and hindu-gods terms. I rejected it because learners are likely to misread it.
  - **大典**: best score 2/5. The candidates were a mortarboard, the Sweden flag (a homograph) and a UI "Collection" glyph.
- **Errors:** 0 validator rejections and 0 script errors.
- **How I judged:** I rejected candidates that were keyed off a homograph: the Great Britain flag for 大功/大胜/大仙 ("great"), Microsoft Word for 多义词/多音节词, a soccer ball for 多足类, a bay leaf for 大亚湾, "Polysexual" for 多党, and the Minecraft character for 大五码. I accepted metaphor icons at a score of 3, for example a phoenix for 多难兴邦, a mate calabash for 夜开花 (bottle gourd), and Scooby-Doo for 大丹犬.

## Guardrails
- `discoverable_without_level` = 0.
- Writes to reviewed fields = 0.
- There were no validator-protected rows in the batch.
- No clusterer ran, so the round cannot have added drift.
- There were no content-policy drops.

## Worth a human look
- The 多神教 NULL is a judgment call: icons8 only ever offered the swastik symbol.
