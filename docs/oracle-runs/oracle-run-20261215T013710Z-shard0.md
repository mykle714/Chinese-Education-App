# Oracle run 2026-12-15T01:37Z — shard 0/2, zh, refresh (cron)

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| five_hour: no open window (null) | weekly_all 13.4% → 13.5% | 1 | none |

Ended by: **§6c case 1, the batch converged**. `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` printed `0 prompt(s) total across 0 script(s)`. The same check without `--shard` covered all 100 candidates and also returned 0.
Flat usage: a 0.1-point rise for a ~170-prompt icon-judge round is consistent with earlier Ultra rounds. Every answer came from `oracle-answers.shard-0-2.jsonl`, so no halt.

## Backup
`server/backups/det-20261215T013710Z-shard0-0137.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
`--discoverable --limit=100 --shard=0/2` returned 100 already-discoverable rows. Only one step was pending: **backfill-icons v5** ("always" step). No new words were shipped or promoted.
Batch: 佛卡夏,佛吉尼亚,佛家,佛得角,佛性,佛手瓜,佛教徒,佛书,佛朗明哥,佛法,佛洛伊德,佛珠,佛系,佛罗伦斯,佛罗里达,佛舍利,佛蒙特州,佛骨,作主,作人,作假,作别,作古,作品,作好准备,作威作福,作客,作对,作弄,作怪,作息时间,作恶,作态,作手,作数,作料,作曲家,作东,作业员,作业系统,作死,作为,作用,作画,作笔记,作者权,作色,作证,作风,作马,你,使不得,使出,使徒,使得,使性子,使然,使用价值,使用条款,使用者,使尽,使节,使者,使领馆,来,来世,来劲,来回,来客,来复枪,来意,来日,来朝,来历不明,来源,来潮,来火儿,来犯,来由,来示,来福枪,来义,来自,来华,来苏糖,来宾,来路,来龙去脉,供不应求,供应室,供热,供石,供职,供词,供货商,供销商,依依不舍,依存,依安县,依从

## Per script — backfill-icons v5
| Link | Prompts authored | Linked this pass | Validator failures |
|---|---|---|---|
| export/apply 1 | 82 | 26 | 0 |
| 2 | 56 | 32 | 0 |
| 3 | 24 | 16 | 0 |
| 4 | 8 | 3 (+3 NULL) | 0 |
| 5 | 2 | 1 (+1 NULL) | 0 |

Result: **96 rows have an icon and 4 are stamped `iconId` NULL.** The 4 NULL rows all fell below the score floor (best 2/5 after 4 judged): 使然, 使得 (the search kept returning a game "trigger-mode" glyph for causation terms), 作人, 使者.
Some words were prompted again after an accept because icons8 search is not deterministic: 佛罗伦斯 (Italy flag, then cathedral), 佛洛伊德, 作假, 使尽. No word went past 5 passes.

## Judgment calls worth a look (all accepted at 3/5)
- 佛罗伦斯 → Cathedral (stands in for Florence's Duomo)
- 佛舍利 / 佛骨 → Pagoda (stupa intent)
- 作威作福 → "Abuse" (People / State of Mind)
- 供词 → Policeman (a confession taken under questioning)
- 依安县 → China flag; 依从 → Rules document
- 来潮 → clinical Healthcare "menstruation" icon (4/5). This is standard clinical vocabulary, not a §3c drop.

Rejected as misleading: a Thanos "dictator" icon (作威作福), a Facebook Messenger logo (使者), a caduceus (使者), a Star of David (来历不明), a Jain symbol (供词).

## Guardrails
- discoverable_without_level = 0.
- backfill-icons writes no validatable field, so no approved or flagged field could have been overwritten.
- Content-policy drops: 0.
