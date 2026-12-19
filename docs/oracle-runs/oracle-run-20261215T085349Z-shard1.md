# Oracle run — 2026-12-15T08:47Z → 08:54Z (shard 1/2, zh, unset role → REFRESH)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 08:47–08:54Z | 19.0% → 19.0% | null (no window open) | 1 | none |

Ended by **§6c convergence**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
Flat weekly reading: one small icon-judge round (~160 short JSON answers); it fits the run's established ~0.1–0.2 pt/round, so it is not an anomaly. The answer path was oracle-only: every prompt was captured to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T084711Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
There are 100 already-discoverable rows (劳动营 … 北大西洋, id%2=1). Each was refreshed because `backfill-icons` v5 is an "always" required step. No new words were promoted.
There are 2 rows with a null `iconId`: 化合价 (no icons8 result at all) and 包办 (the judge rejected every candidate: Package, Music Band, and the DIY search found nothing).

## Per script
`backfill-icons` (v5): judge chain 86 → 58 → 13 → 4 → 1 → 0. There were 162 answers in total, with 0 validator failures and 0 errors.
- 势能 restarted its chain on a non-deterministic icons8 re-search. It was finally linked to Physics.
- 包饭 also restarted (via the original term) and was linked to "Real Food for Meals".

## Sample judgments
- 化为泡影 → Soap Bubble (accepted, 4): "A soap bubble is the 泡影 image of vanishing to nothing."
- 劳而无功 → Rock via "boulder" (accepted, 3): this is a Sisyphus metaphor.
- 包封: the animal Seal was rejected twice (homograph). It was linked to Envelope.
- 包二奶 / 包养: "sugar daddy" hit the Sugar ingredient, which was rejected. Both were linked to Money Bag.

## Guardrail evidence
- discoverable_without_level = 0
- reviewed_touched (backfill-icons ranAt > 08:47Z) = 0
- The breakdown-orphan check does not apply: this round ran no clustering.

## Uncertain
- Several of the accepted icons are loose metaphors (score 3), for example 包罗万象 → Globe, 化名 → "Who" user, 势如破竹 → Bamboo, and 包承组/包乘组 → Flight Crew. A human may want to spot-check them.

## Content-policy drops
None. 包二奶 and 包养 are ordinary dictionary vocabulary and got neutral icons. 包皮环切 got Scalpel.
