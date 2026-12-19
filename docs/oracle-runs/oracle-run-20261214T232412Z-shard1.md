# Oracle run — 2026-12-14T22:47Z → 23:24Z (shard 1/2, role NEW, zh only)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 22:47Z → 23:24Z | 12% → 13% (12.5% precise), resets 2026-12-21T01:00Z | null (Ultra) | 1 | none |

**How the round ended:** the batch converged (§6c case 1). The planner re-run over the batch printed
`3 prompt(s) total across 1 script(s)`: `backfill-breakdown-senses` for 扣扣/融融/霍霍, the known stall
trio. Their component characters 扣/融/霍 have no clusters, so they can never be stamped. No guardrail tripped.

## Backup
`server/backups/det-20261214T224711Z-shard1-2-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (22)
| id | word | level |
|---|---|---|
| 16613 | 千金难买 | 5 |
| 17185 | 博帕尔 | 6 |
| 17343 | 卡帕 | 6 |
| 18175 | 反右 | 6 |
| 18177 | 反右运动 | 6 |
| 19321 | 右下 | 4 |
| 19325 | 右对齐 | 5 |
| 19331 | 右派 | 5 |
| 19333 | 右玉 | 6 |
| 19341 | 右转 | 2 |
| 19345 | 右首 | 5 |
| 20085 | 名不符实 | 6 |
| 21823 | 唐宣宗 | 6 |
| 22693 | 单方宣告 | 6 |
| 23433 | 严冬 | 5 |
| 24811 | 在逃 | 5 |
| 25445 | 埃尔帕索 | 6 |
| 26141 | 塔帕斯 | 5 |
| 26957 | 外宣 | 6 |
| 26981 | 外搭程式 | 6 |
| 27065 | 外逃 | 5 |
| 28791 | 天门冬科 | 6 |

- **Not promoted:** 扣扣, 融融 and 霍霍, all blocked on `backfill-breakdown-senses` (permanent stall residue).
- **Corpus after the round:** 48,963 of 114,701 zh rows are discoverable.

## Per-script results
| Script | Result |
|---|---|
| dictionary-breakdown, parts-of-speech, process-definitions-array, word-forms, hsk-level, frequency-score | Applied cleanly |
| backfill-icons | No icon for 反右, 反右运动 or 右下 (stamped with iconId NULL) |
| cluster-definitions | Applied |
| long-definitions | Updated 22 |
| longdef-citations | Nothing to translate |
| example-sentences | 3 sentences × (audit + tagger) chain; final Updated 22, Failed 0 |
| classifier | Updated 22 |
| breakdown-senses | Updated 22, Skipped 3 (the trio) |
| breakdown-elaboration | 22 generated; 16 non-null notes went to the reviewer and 3 were rejected (below); all ended at Undecided 0 / Failed 0 |
| superposition-groups | 1 prompt (逃) answered: 辶 kept whole, 兆 cut into 儿 + a pair of ticks on each side; Updated 1 |

**Classifiers assigned:**
- 卡帕 [个]
- 右派 [个, 名]
- 单方宣告 [份, 项]
- 塔帕斯 [份, 道]
- 外搭程式 [个, 款]
- 严冬 [个]
- The rest got [].

**Answers I had to re-author:**
- A blanket reviewer answer overwrote the long-definition generator answers. Fixed by re-appending them.
- 反右运动's long definition was over 200 characters and was shortened.
- 外宣 and 名不符实 short glosses were first answered in the wrong shape and re-answered as `{"gloss":…}`.

**Elaboration notes the reviewer rejected (all re-answered `{"kind":null}`):**
| Word | Draft | Why rejected |
|---|---|---|
| 右首 | "head or top place on the right, an older way of naming a seat" | Invented: 首 here only marks a side |
| 右对齐 | "Right align even" | 对齐 is one word, and the note only restated the definition |
| 天门冬科 | — | Restated the definition and never explained the plant name |

## A1.5 pronunciation fixes
- Eight 右 rows had "yoù" corrected to "yòu": 19345, 19325, 19341, 19321, 18175, 18177, 19331, 19333.
- 埃尔帕索 (25445) was corrected to āi ěr pà suǒ / ai1 er3 pa4 suo3 / tone 1343.
- **Finding:** 2,281 zh rows corpus-wide contain "où". This is the same corruption the earlier runs saw ("doù").

## Cluster review flags
```
⚠ CLUSTER REVIEW 外宣 (id=26957): kept one-country PR and another nation's propaganda together as one idea (outward publicity); evaluation differs, could split
⚠ CLUSTER REVIEW 外逃 (id=27065): 'outflow' split from the flee senses (资金外逃 capital flight); could arguably merge
```
No `SENSE SPLIT` or `SENSE RENAMED` lines appeared.

## Guardrail evidence (§5)
| Check | Result |
|---|---|
| `discoverable_without_level` | 0 |
| Reviewed fields touched since run start | 0 rows |
| Orphaned breakdown senses | 0 (no rise) |
| All 22 promoted rows have POS, longDef, examples, frequencyScore, breakdown, classifier and difficulty | 0 incomplete |

## Content sample
**右派 long definition:**
> The conservative side in politics, or a person who belongs to it.
>
> In China it also recalls the 1957 campaign, when many intellectuals were labeled rightists and punished for criticizing the party.

**外逃 example sentences:**
- 那个贪官带着钱【外逃】了。
- 政府正在想办法减少资金【外逃】。
- 他为什么要【外逃】？

**Breakdown elaboration notes:**
- 千金难买: "“Thousand gold hard buy”: even a fortune in gold can't purchase it, so it is beyond any price."
- 外逃: "“Out flee”: escape outward, across the border, beyond the reach of the law."
- 博帕尔, 卡帕, 埃尔帕索 and 塔帕斯 got sound notes.
- 反右, 右下, 右玉, 右转, 单方宣告, 严冬, 右首, 右对齐 and 天门冬科 got no note.

## Uncertain — worth a human look
- **右派 as an adjective:** the example sentence "立场比较右派" was accepted, but this use is borderline.
- **一 in 一九五七:** a tagger answer marked it with the digit-reading sense (yao1). It is debatable.
- **Segmentation of 坐在你右首的那个人是谁:** the sentence was segmented 那 / 个人, and the audit did not catch it, so 个人 was tagged "individual". The 外宣 sentence-3 re-segmentation of "那个人" may have the same problem.
- **Transliterations:** breakdown-senses left review notes on phonetic characters (博, 尔, 卡, 塔, 索) that have no phonetic-use cluster.

## Content-policy drops
None.

## Oracle self-review disclosure
I authored and reviewed every answer in this round myself, as oracle mode requires.
