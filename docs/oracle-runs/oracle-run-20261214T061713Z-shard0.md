# Oracle run 20261214T061713Z (shard-0-2, REFRESH, zh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 06:17Z → ~06:40Z | 4.7% → 4.8% | null (no window reported) | 1 | none |

The round ended at §6c case 1: `oracle-plan.js --words=<batch>` printed **0 prompt(s) total across 0 script(s)**.
Flat-usage note: weekly_all rose only 0.1 point for 49 short judge prompts. That fits the previous round (+0.1 for 77 prompts). Every answer was appended to `oracle-answers.shard-0-2.jsonl` by this session.

## Backup
`server/backups/det-20261214T061713Z-shard0-r0617.sql.gz`. A copy is in `/tmp/` because the shared KEEP=1 rule prunes the original.
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
This round continues the backfill-icons v5 refresh backlog that commit 6f07488d created. Batch: the next 50 discoverable rows in planner order, 一回事 … 一手 (一回事,一国两制,一场空,一壁,一夜之间,一夜情,一夜爆红,一夜露水,一大早,一大通,一如,一如往常,一如所料,一孔之见,一字,一字不差,一字不识,一字儿,一字千金,一学就会,一定,一家,一家之主,一家人,一家子,一审,一对,一对一,一对儿,一展身手,一己,一席之地,一席话,一年半载,一年多,一年生,一度,一往无前,一律,一径,一心,一心一德,一心一意,一心二用,一心多用,一念之差,一意,一成不变,一战,一手).
All 50 rows were refreshed because their v5 icons stamp was missing (`--stale` was not used).

## Per script: backfill-icons
- **Prompts:** 4 apply links, 49 judge prompts exported and answered, 0 validator rejections, 0 errors.
- **Unchanged icons:** 26 rows already had an `iconId`. The script only stamps these and does not re-judge them, the same behavior the previous round reported.
- **Newly linked (22):**
  - Accepted on the first search: 一夜之间, 一夜情, 一夜露水, 一大早, 一学就会, 一往无前.
  - Accepted on a stand-in search term: 一壁 → clock, 一夜爆红 → ratings, 一如往常 → repeat, 一如所料 → prediction, 一孔之见 → keyhole, 一字不差 → quote, 一字千金 → quill, 一审 → court, 一己 → person, 一席之地 → chair, 一席话 → conversation, 一年半载 → calendar, 一径 → up-arrow, 一念之差 → error, 一展身手 → stage, 一律 → checklist.
- **Left NULL (2):**
  - 一国两制: the best of 4 candidates scored 2/5 (HK dollar, festival, handshake). "china map" returned nothing.
  - 一字不识: the only candidate was a numeral "1", and the "illiteracy" search returned nothing.

### Sample decisions
- 一孔之见 "limited outlook": the Outlook Calendar logo was rejected because it matched the homograph "outlook". The next search, "keyhole", was accepted at 3.
- 一席话 "remarks": a row-of-seats icon was rejected because it matched 席 "seat/mat". A two-person conversation icon was accepted at 4.
- 一审 "first instance (law)": military chevrons were rejected. A courthouse was accepted at 4.
- 一夜情 / 一夜露水 "one-night stand": a neutral night-sky icon was accepted at 3. I chose it deliberately because it is not explicit.

## Guardrails
- discoverable_without_level = 0.
- The §5 validation check (example-sentences ranAt) returned 0 rows.
- 一心 has validator rows on exampleSentence0–2. This round gave it only an icons stamp. That step writes `iconId`, not any validatable field.
- Breakdown-sense drift: no clusterer ran, so the drift probe was not re-run.
- Content-policy drops: none. 一夜情 is standard vocabulary, so it was handled under §3c's clinical-vocabulary rule.

## Uncertain
- Borderline stand-ins accepted at 3: 一壁 → clock, 一径 → up-arrow (it points up, not ahead), 一如所料 → psychic prediction.
- The 26 icons carried over from earlier runs were not re-judged, for example 一定, 一对, 一手. The open question from the previous report still applies: should a `--stale` re-judge exist?
