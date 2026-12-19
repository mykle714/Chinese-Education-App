# Oracle run 20261214T071714Z (shard-0-2, REFRESH, zh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 07:17Z → ~07:22Z | 5.2% → 5.3% | null (no window reported) | 1 | none |

The round ended at §6c case 1: `oracle-plan.js --words=<batch>` printed **0 prompt(s) total across 0 script(s)**.
Flat-usage note: weekly_all rose 0.1 point for 68 short judge prompts, in line with the last two rounds (+0.1 for 77 and for 49). Every answer was appended to `oracle-answers.shard-0-2.jsonl` by this session.

## Backup
`server/backups/det-20261214T071714Z-shard0-r0717.sql.gz`. A copy is in `/tmp/` because the shared KEEP=1 rule prunes the original.
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
This round continues the backfill-icons v5 refresh backlog. Batch: the next 50 discoverable rows in planner order, 一手包办 … 一生一世 (一手包办,一打,一技之长,一把好手,一把年纪,一把手,一把死拿,一拍两散,一排,一击入洞,一改再改,一文不值,一文不名,一斑,一方面,一族,一日三秋,一日三餐,一日之雅,一日千里,一早,一时,一时半刻,一更,一会,一会儿,一望无际,一望而知,一木难支,一本正经,一杆进洞,一枪命中,一次性,一次方程,一次总付,一步登天,一气,一气之下,一波三折,一派胡言,一流,一清早,一准,一炮打响,一炮而红,一无所闻,一无是处,一犯再犯,一生,一生一世).
All 50 rows were refreshed because their v5 icons stamp was missing (`--stale` was not used).

## Per script: backfill-icons
- **Prompts:** 3 apply links, 68 judge prompts (36 + 27 + 5) exported and answered, 0 validator rejections, 0 errors.
- **Unchanged icons:** 14 rows already had an `iconId`. They were stamped but not re-judged.
- **Newly linked (35):**
  - Accepted on the first search: 一技之长 → language-skill, 一把好手 → expert, 一把年纪 → old, 一拍两散 → break-up, 一早/一清早 → morning, 一望无际 → binoculars, 一木难支 → lonely, 一次方程 → equation.
  - Accepted on a stand-in term: 一把手 → boss, 一把死拿 → donkey ("mule"), 一改再改 → edit, 一文不值 → trash, 一斑 → leopard, 一日三餐 → meal, 一日之雅 → handshake, 一日千里 → rocket, 一时半刻 → hourglass, 一望而知 → eye, 一枪命中 → target, 一次性 → coffee-to-go ("disposable cup"), 一次总付 → money bag, 一步登天 → entering-heaven, 一波三折 → winding road, 一准 → checkmark, 一炮打响 → jackpot, 一炮而红 → star, 一无所闻 → question mark, 一无是处 → thumbs down, 一犯再犯 → repeat, 一手包办 → juggler, 一击入洞/一杆进洞 → golf, 一日三秋 → broken heart, 一更 → lantern.
- **Left NULL (1):** 一派胡言. Its best candidate scored 1/5 (an energy-efficiency label, then a UI "language" glyph). "nonsense" returned nothing usable.

### Sample decisions
- 一文不值 "worthless": the search returned a first-place medal, which means the opposite, so I rejected it. A trash can was accepted at 3.
- 一把死拿 "stubborn": a danger-of-death sign matched 死, so I rejected it. "mule" returned a donkey, accepted at 3.
- 一手包办 "run the whole show": a full music band (several people) was rejected because it contradicts "alone". A juggler was accepted at 3.
- 一击入洞 "hole in one": the street-manhole "Hole" icon was rejected twice. The generic golf icon was accepted at 4.

## Guardrails
- discoverable_without_level = 0.
- The §5 validation check (example-sentences ranAt after the run start) returned 0 rows.
- No clusterer ran, so breakdown-sense drift cannot have changed. The probe was not re-run.
- Content-policy drops: none.

## Uncertain
- Borderline stand-ins accepted at 3: 一准 → checkmark, 一无所闻 → question mark, 一次性 → coffee cup, 一步登天 → "entering heaven alive" (a religious-ascension figure).
- The 14 carried icons (for example 一时, 一会, 一生) were not re-judged. The open question from earlier reports still applies: should a `--stale` re-judge exist?
