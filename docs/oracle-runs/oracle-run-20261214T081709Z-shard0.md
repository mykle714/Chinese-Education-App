# Oracle run 20261214T081709Z (shard-0-2, REFRESH, zh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 08:17Z → 08:26Z | 5.6% → 5.7% | null (no window reported) | 1 | none |

The round ended at §6c case 1. `oracle-plan.js --words=<batch> --limit=100` printed **0 prompt(s) total across 0 script(s)** for all 53 words.
Flat-usage note: weekly_all rose 0.1 point for 90 short judge prompts plus 2 reconcile prompts. That matches the last three rounds. Every answer was appended to `oracle-answers.shard-0-2.jsonl` by this session.

## Backup
`server/backups/det-20261214T081709Z-shard02-refresh.sql.gz`. A copy is in `/tmp/` because the shared KEEP=1 rule prunes the original.
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
- **backfill-icons v5 refresh backlog:** the next 50 discoverable rows in planner order, 一甲 … 一见如故 (一甲,一甲子,一男半女,一病不起,一盘散沙,一目了然,一直,一眼,一眼望去,一眼看穿,一神教,一穷二白,一站式,一笑了之,一笑置之,一笔带过,一等,一等一,一等奖,一系列,一纸空文,一级,一级棒,一级头,一丝不挂,一经,一网打尽,一线,一线希望,一线生机,一总,一声,一声不响,一股子,一股清流,一股脑,一脉相承,一致,一致字,一致性,一举,一举一动,一举两得,一举成功,一般,一叶知秋,一号木杆,一号电池,一行,一见如故). The v5 stamp was missing on all 50, so `--stale` was not used.
- **Cross-row drift:** the planner reported 3 drift rows corpus-wide that were outside the 50-row window: 今天 (breakdownSenseOrphan), and 以后 and 古 (sentenceSenseOrphan). I found them by running the `DRIFT_PROBES` SQL and added them to the batch. Icons also ran on these three.

## Per script
### backfill-icons
- **Prompts:** 5 apply links, 89 judge prompts (41 + 35 + 8 + 4 + 1). There were 0 validator rejections and 0 errors.
- **Result:** 52 rows linked or carried, and 1 left NULL (一致字). icons8's "hanzi" search returned a cooking pot, and the best candidate scored 2/5, which is below the floor.
- **Search was not deterministic:** 一叶知秋 and 古 each restarted at their first term on a later link, with a different candidate each time. Both were accepted on that later link.
- **Sample decisions:**
  - 一丝不挂 "stark naked": I rejected the literal "Naked" person icon as unsuitable for flashcards. A bath towel was accepted at 3.
  - 古 "ancient": I rejected a "Slavery" icon as misleading. A temple was accepted at 3. An earlier link had offered the Colosseum.
  - 一号木杆 "golf driver": I rejected a car-driver icon as a homograph. A golf icon was accepted at 4.
  - 一线希望 → light at the end of the tunnel (5). 一叶知秋 → autumn leaf (5). 一站式 → shopping mall (4). 一脉相承 → genealogy chart (4).
- **Borderline acceptances at 3:** 一举 → chess queen, 一股脑 → shopping cart, 一网打尽 → a woman fishing (there is no net icon), 一总 → plus sign, 一甲 → exam sheet.

### backfill-example-sentences --reconcile (以后, 古)
- 1 orphaned pair: 今, old label "now; the present time". It maps to the current label "now / the present". 2 tags were rewritten, and no split was needed.

### backfill-breakdown-senses --reconcile (今天)
- 1 prompt. 今 → "this (day, year)", 天 → "a day". 1 row updated.

## Guardrails
- discoverable_without_level = 0.
- The §5 validation check (example-sentences ranAt after the run start) returned 0 rows.
- Drift probes after the round: breakdownSenseOrphan 1 → 0, sentenceSenseOrphan 2 → 0.
- zh discoverable = 48613. No promotion ran this round.
- Content-policy drops: none.

## Uncertain
- 一丝不挂 → towel is a deliberate euphemism. A human may prefer NULL.
- The `--discoverable` planner reports drift rows in its header but does not include them in the batch when the icons backlog fills the 50-row limit. Drift is repaired only if a worker adds those rows by hand. Consider ranking drift ids first in the candidate ORDER BY.
