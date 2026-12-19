# Oracle run 20261201T231714Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window | session 22%; weekly_all 52% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261201T231714Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
奶牛, 奶站, 奶精, 奶蛋素, 奶农, 奶音, 奶头乐, 奶黄包, 少奶奶, 就事论事, 就口, 就地, 就地正法, 就是说, 就服, 就业, 就业服务, 就业率, 就义, 就里, 就近, 就医, 山东省, 巴格兰省, 布莱尼.

Content screen (§3c): nothing was dropped. 奶头乐 ("tittytainment") is a sociological term, not explicit content.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained:
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk, frequency, clusters: 25/25.
- long-definitions and citations: 25/25.
- example-sentences: generator, reviewer (3 sentences replaced via repair: 就事论事, 就口, 就里), segmentation audit, then the per-sentence tagger links. Ended at PENDING 0.
- breakdown-senses: 25/25 updated.
- breakdown-elaboration: 16 notes, all accepted by the validator. 9 rows got no note.
  - Sound notes: 巴格兰省, 布莱尼.
  - The rest are image notes.
- superposition-groups: 0 prompts. Apply was still run, which marked all 25 rows complete.
- classifier: unblocked by POS, so it surfaced at the convergence check. 6 with a classifier: 奶牛 头/只, 奶站 个/家, 奶农 个/位, 奶黄包 个, 少奶奶 位/个, 就业服务 项. The other 19 are empty.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Batch rows missing POS / longDef / examples / freq / breakdown / difficulty | 0 |
| Reviewed (approve/flag) fields touched since 23:17Z | 0 rows |
| `discoverable_without_level` | 0 |
| `rows_with_orphaned_sense` | 0 |
| zh discoverable (corpus-wide, both shards; a moving subset) | 32442 |

## For human review
- **少奶奶** carries a neutral-tone reading (shào nǎi nai).
- **就地**: two senses were merged into one cluster.
- **就服** is a Taiwan abbreviation of 就业服务.
- **奶农**: the cedict gloss "dairy farming" is inaccurate; the word means a dairy farmer.
- **省 gloss**: the breakdown for 山东省 and 巴格兰省 shows 省 = "(bound form) to come to realize". The right sense is "province". The elaboration notes used the right sense.
- **Forced senses** (no fitting candidate): the transliteration characters 巴/格/兰/布 and those in 斯塔万格; 青岛; 老张's 张; 少奶奶's 奶 (no "grandma / madam" sense); 奶黄包's 包 (no "bun" sense); 服 in 就服/就业服务 (no "service" sense).
- **Segmentation-audit splits:** 天天, 得很, 别说, 人们, 地上, 的话, 完了, 以上, 多头, 家当, 上去.
