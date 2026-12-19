# Oracle run — 2026-12-15T05:27Z → 05:35Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 05:27Z–05:35Z | 16.1% → 16.3% | 1 | none |

`five_hour` is not reported on this plan (null). Ended by **§6c case 1, convergence**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` printed `0 prompt(s) total across 0 script(s).`

## Backup
`server/backups/det-20261215T052713Z-s12.sql.gz` (61M). Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words
100 already-discoverable rows (全责 … 公元, id % 2 = 1). One step was pending on all of them: `backfill-icons` v5 (required since 2026-12-13, "always" applicability). No `--new` work this round, so nothing was promoted.

## Per script: backfill-icons v5
- Judge prompts per link: 89 → 71 → 23 → 5 → 1 → 0. Errors 0 on every apply. No validator rejections.
- Result: 95 rows linked; 5 stamped with `iconId` NULL: 八角, 两立, 全责, 八仙, 八字眉. All five ran out of good search angles. Star anise only ever returned rating stars, a pepper shaker or a publishing logo; the "Eight Immortals" searches returned number glyphs.
- Some candidates were re-captured mid-chain because icons8 returned a different variant for the same term (全面禁止 → no-entry sign, 八度 → piano keys, 两手空空 → left-handed glyph). Each settled on its next pass.
- Weak acceptances (score 2): 两码事 (apples on a plate, for "apples and oranges"), 两党制 (ticked checkbox, for "vote"), 八宝饭 (jelly dessert). A human may want to swap these.

## Sample judgments
- 八国集团: "summit" returned a summer landscape, so it was rejected. "meeting" returned a meeting icon, accepted at 3.
- 两极分化: magnet (casino) rejected, then a compass north pole accepted at 3 as a stand-in for poles.
- 八达通: an octopus animal (homograph) rejected, then a magnetic card accepted at 3.
- 公了: the "court" icon was rejected because it is the opposite sense (公了 means settling through the authorities rather than privately). It was replaced by a police officer, accepted at 3.

## Guardrails
- reviewed_moved = 0; discoverable_without_level = 0; rows_with_orphaned_sense = 0 (unchanged).
- No cluster review flags (no clusterer ran). No content-policy drops.
- Flat-usage check: weekly_all rose 0.2 points, which fits a small icon-only round. All answers came from `oracle-answers.shard-1-2.jsonl`.

## Process note
The link-2 answer script was missing its `ans={` line. It hit a SyntaxError, and the following apply re-ran with no new answers. That apply wrote nothing new and recaptured the same prompts. I fixed the script and re-applied. No effect on the data.
