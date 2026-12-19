# Oracle run 2026-12-15T07:27Z → 07:35Z — shard 1/2, zh, unset role (refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 07:27–07:35Z | 18.5% → 18.6% | not reported (null) | 1 | none |

Ended by: **§6c convergence**. `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
Flat-usage check: +0.1 pt for ~175 short icon-judge answers, consistent with the earlier rounds today (0.0–0.3 pt per round). All answers came from `oracle-answers.shard-1-2.jsonl`, so this is not anomalous.

## Backup
`server/backups/det-20261215T072709Z-shard1-2.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words (100 discoverable rows, odd ids, 列王记下 … 刺刺不休)
The only refresh step was `backfill-icons` v5, which was pending on all 100 rows (it is a new required step). Batch:
列王记下,列表,列车,列车长,初一,初二,初具规模,初创,初升,初夏,初婚,初审,初年,初探,初更,初次,初步设想,初犯,初等代数,初级,初级小学,初叶,初设,初试身手,初选,初露才华,初露头角,别,别传,别名,别太客气,别字,别有天地,别有用心,别样,别树一旗,别无二致,别无他物,别理,别看,别脸,别苗头,别处,别说,别开生面,利事,利他,利他林,利他行为,利伯维尔,利古里亚,利国利民,利害,利害关系,利川市,利己主义,利得税,利息率,利欲心,利手,利乐包,利比亚,利民,利率,利用,利益冲突,利益集团,利空,利索,利宾纳,利钱,利雅得,利马,利马索尔,到不行,到任,到来,到家,到得,到手软,到案,到此一游,到访,到头,到点,制动,制定,制度,制式,制服,制止,制约,制钱,制高点,刺,刺中,刺伤,刺儿李,刺儿头,刺刺不休

The batch is 98 icons linked and 2 stamped null: **初设** and **初试身手** (icons8 had no acceptable candidate after 4–5 search angles).
No `--new` work and no promotions this round.

## Per script
- **backfill-icons**: 6 judge links, 88 → 59 → 14 → 9 → 3 → 2 → 0 prompts. Errors 0, 0 validator rejections.
- One authored answer (到来, link 2) repeated an already-tried `nextSearchTerm` ("arrival"). It was caught before the apply and superseded with "airplane landing" by appending a newer line, which wins over the earlier one.
- icons8 variants restarted some chains: 初等代数, 初试身手 (twice), 别说, 别有用心, 利他行为, 到来.

## Sample judgments
- 初创 (startup): rejected the aircraft "Startup" icon as the wrong homograph. Searched "rocket launch" and accepted it (4).
- 利害 (pros and cons): searched "balance scale" and accepted Scale (4).
- 到此一游 ("X was here"): rejected the X logo, searched "graffiti" and accepted it (5).
- 别有用心 (ulterior motive): rejected a medical mask and a protection mask, then accepted Spy (3).
- Lower-confidence accepts at score 3: the sword for 刺 / 刺中 / 刺伤, the city block for 利川市, and the Italy / Cyprus / Gabon / Saudi flags for the place names.

## Guardrail evidence
- `discoverable_without_level`: 0.
- Validator-reviewed rows touched by backfill-icons this round: 0.
- Orphaned breakdown senses, corpus-wide: 0 (the round did not touch clusters).

## Content-policy drops
None.
