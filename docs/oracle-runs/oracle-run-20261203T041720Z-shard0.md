# Oracle run 20261203T041720Z — shard 0/2 (REFRESH worker, zh only)

- **Scope:** `--discoverable` (unsharded) found 2 cross-row drift rows, so this round was a refresh round. No `--new` batch was run.
- **Batch:** 话音, 一鼓作气
- **Backup:** `server/backups/det-20261203T041720Z-20261203T041720Z-shard0-refresh.sql.gz` (the label repeats the timestamp). Copy at `/tmp/det-20261203T041720Z-20261203T041720Z-shard0-refresh.sql.gz` in case shard-1's backup prunes it (KEEP=1). Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U <user> -d <db>`.
- **Convergence:** `oracle-plan.js --words=话音,一鼓作气` returned 0 prompts across 0 scripts (§6c case 1).
- **Usage:** session 2% → 3%, weekly 82% → 82%. Usage stayed flat because the round only answered two prompts. All answers came from `oracle-answers.shard-0-2.jsonl`.

## Per script
| Script | Mode | Prompts | Result |
|---|---|---|---|
| backfill-example-sentences | `--reconcile` | 1 pair-mapper | 1 tag remapped (passA) |
| backfill-breakdown-senses | `--reconcile` | 1 | Updated 1 |

## Content
- **话音** (sentenceSenseOrphan): 鼓's old label "to drum; to strike (a drum)" was split by a re-clustering. The one sample is 他话音刚落，大家就【鼓】起掌来。 It now maps to "to strike", because 鼓掌 means "to clap" (to strike the palms).
- **一鼓作气** (breakdownSenseOrphan):
  - 一 → "one (the number)"
  - 作 → "to do / engage in" (review note: the real sense is "to rouse", as in 振作, and there is no exact candidate)
  - 气 → "vital energy (qi)" (review note: the real sense is "morale / courage")
  - 鼓 → "drum / to drum"

## Verification
- Validated fields moved: 0
- `discoverable_without_level`: 0
- Breakdown orphaned senses: 1 → 0
- zh discoverable: 33673

## Flags
- Neither 作 nor 气 has a "rouse / morale" sense among its clusters.
- Content policy: no words were dropped.
