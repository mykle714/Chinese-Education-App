# Oracle run — 2026-12-15T08:27Z → 08:34Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 08:27Z–08:34Z | 18.9% → 18.9% | n/a (field null on Ultra) | 1 | none |

Ended by §6c case 1: planner over the batch's own words (`--limit=200 --shard=1/2`) printed **0 prompt(s) total across 0 script(s)**.
Flat weekly reading: one small icon-judge round (~144 short prompts) on Ultra; the previous ~10 rounds each moved 0.0–0.3 points. Answers provably came from this session (prompts in `oracle-prompts.shard-1-2.jsonl`, answers appended to `oracle-answers.shard-1-2.jsonl`). Not an anomaly.

## Backup
`server/backups/det-20261215T082712Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words (refresh, 100 discoverable rows, `backfill-icons` v5 — "always" step, required since 2026-12-13)
加的斯,加索尔,加总,加西亚,加试,加护病房,加赛,加车,加农炮,加速器,加达里,加里,加里曼丹,加里波第,加重语气,加长,加麻大,助人为乐,助力,助动车,助战,助手席,助教,助理,助产士,助听器,助记方法,助词,助选,劲射,劲度系数,劲拔,劲敌,劲直,劲草,劲风,勒克斯,勒哈费尔,勒斯波斯,勒死,勒索,勒索软件,勒维纳斯,动,动不动,动乱,动作片,动力,动力学,动口,动向,动员令,动嘴,动因,动土,动工,动弹,动心,动情,动情激素,动感,动态,动态图形,动态影像,动态清零,动手,动手脚,动植物,动武,动气,动物,动物性,动物毒素,动产,动笔,动线,动能车,动词结构,动议,动身,动量,动静,务工,务期,胜任能力,胜出,胜利在望,胜地,胜景,胜算,胜过,劳,劳作,劳伦斯,劳力,劳动,劳动保险,劳动合同,劳动改造,劳动新闻

## Per script
- `backfill-icons` judge chain 80 → 46 → 12 → 4 → 2 → 0 prompts (144 answered). Errors 0, no validator rejections.
- 99 rows linked; 1 stamped with `iconId` NULL: **劲度系数** (spring constant — icons8 returned season springs, a hair scrunchy, nothing physics-like).
- 助记方法 and 胜出 restarted their chains once (icons8 non-determinism; "Come Skin Type N" hand gestures again for 胜出), both then linked (brain; trophy).

## Sample judgments
- 加索尔 (Pau Gasol): rejected Madagascar cartoon → accepted *Basketball Player*.
- 劳 / 劳力: rejected *Labor (Baby/Family)* (childbirth sense) → accepted *Worker*.
- 动情激素 (estrogen): rejected an adult-site logo icons8 returned → accepted *Hormones*.
- 劲敌: rejected two cartoon villains → accepted *Boxing*.
- 劳动改造: rejected "Free Code Camp" logo → accepted *Prison*.

## Guardrail evidence
- discoverable_without_level = 0; breakdown-sense orphans = 0.
- The reviewed-field query (keyed on `backfill-icons` ranAt) returned 2 rows, both **动心** (definitions + partsOfSpeech, flagged 2026-07-25). Not an overwrite: `backfill-icons` writes only `"iconId"` (its sole `UPDATE`), and 动心's other enrichment stamps are all ≤ 2026-11-09. The query matches any validated row the icon step touched, so a non-zero count is expected whenever such a row is in the batch.

## Uncertain
- Low-confidence (score 2) accepts: 劲拔, 劲直, 动产, 务期, 动弹, 勒克斯, 勒死 (rope), 动线, 动议, 胜算, 劳伦斯 (generic man), 加赛, 加速器, 助战, 助记方法, 劲敌 (scoreboard was the 2nd chain; boxing accepted in the other).

## Content-policy drops
None.
