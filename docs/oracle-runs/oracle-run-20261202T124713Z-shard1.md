# Oracle run: shard 1/2, zh, NEW (景/楼/东京 batch)

- **Budget at end:** session 2% (resets 2026-12-02T18:10Z), weekly_all 64%
- **Backup:** `server/backups/det-20261202T124713Z-shard1-new.sql.gz`
- **Convergence:** I re-ran the planner over this batch with `--shard=1/2`. It reported 0 prompts across 0 scripts, so the run is not parked.
- **§5:** all 25 rows are discoverable with the required fields non-null. Discoverable rows without a level: 0. Validations rows touched: 0. Orphan drift: 0.

## Promoted (25)
- 斯特恩 51345
- 星马泰 52797
- 景宁 53345
- 景宁县 53347
- 景德镇市 53351
- 景东 53353
- 景东县 53355
- 景泰县 53359
- 景深 53363
- 景观 53369
- 暴露无遗 53749
- 有害无利 54479
- 东京 55773
- 东京大学 55775
- 板楼 56121
- 楼下 58591
- 楼层 58595
- 楼座 58597
- 楼房 58599
- 楼台 58607
- 楼花 58609
- 楼道 58611
- 楼顶 58615
- 历史背景 60345
- 历史遗产 60347

## Per-script results
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions | Updated 25 each. 楼台 got 3 clusters (tower / terrace / old stage). Its short gloss had to be answered as JSON (`{"gloss":"theater stage"}`) after a plain-string answer failed. |
| long definitions | Updated 25. Four drafts went over the 200-char cap and the reviewer rejected them. Shorter retries were written and the adjudicator picked them (`{"winner":"opus"}`). |
| longdef-citations | Stamped through apply |
| example sentences | Updated 25, with 3 sentences each (75 total). 4 segment exceptions were stored. |
| classifier | 7 words got a classifier. The other 18 get none. |
| breakdown senses | Updated 24 |
| breakdown elaboration | 7 notes, all accepted by the validator: sound 1 (斯特恩), origin 2 (星马泰; 景德镇市, from the Jingde reign) and image 4 (东京, 暴露无遗, 板楼, 楼座). The other 18 are null. |
| superposition | 0 prompts. Apply was run and stamped 25/25. |

## Flags
- **§3c:** no drops.
- **Segmentation splits applied:**
  - 才能, in the 楼花 sentence
  - 族人, in 畲族人
  - 就要, in the 景深 sentence
  - 以上, in 可以上楼顶
- **Segmenter gap:** 昆明 was split into 昆 and 明.

## BREAKDOWN SENSE REVIEW
- 星马泰: none of the characters has a country-abbreviation sense label.
- 斯特恩: 特 has no phonetic or transliteration label.
- 东京大学: 学 had to take "field of study".
- 历史背景: 背 had to take "the back (body)".
- 楼花: 花 needs a figurative sense ("pre-sale / off-plan").
