# Oracle run 2026-12-05T14:47:37Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`, and it reports `0 prompt(s) total across 0 script(s)`. Not parked.
- **Budget:** weekly_all was 61% at the end. No five_hour/session window was returned. I completed one round.
- **Backup:** `server/backups/det-20261205T144738Z-shard3-new.sql.gz`. Another shard's KEEP=1 prune has already deleted it. The surviving copy is `/tmp/s34/det-20261205T144738Z-shard3-new.sql.gz`.
- **§5:**
  - All 23 rows were promoted (dry run 23/23 ready, then apply 23/23).
  - Discoverable zh rows without a valid level (difficulty outside 1–6), corpus-wide: 0.
  - Validations created since the run started: 0. The guard query found no approved or flagged validation on a row whose example sentences ran this round.
  - Rows with an orphaned breakdown sense, corpus-wide: 0.
  - Corpus count is 39,159 zh discoverable out of 114,701. This is a moving subset.
- **§3c:** 泡菜国 was dropped from the batch as a slur ("kimchi country", derogatory for Korea).

## Promoted (23): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 智神星 | 53435 | 6 | 颗 | 泡面 | 63499 | 3 | 包/碗/桶 |
| 智能 | 53439 | 5 | — | 洞天 | 64055 | 6 | 处 |
| 智能设计 | 53443 | 6 | — | 洞察一切 | 64059 | 6 | — |
| 智识 | 53447 | 6 | — | 流刑 | 64339 | 6 | — |
| 树洞 | 58823 | 5 | 个 | 海盐县 | 64979 | 6 | — |
| 水泡 | 61819 | 5 | 个 | 汤显祖 | 66459 | 6 | — |
| 沙祖康 | 62883 | 6 | — | 火刑 | 68307 | 6 | 种 |
| 泡影 | 63463 | 6 | — | 火把节 | 68347 | 5 | — |
| 泡汤 | 63479 | 5 | — | 无底洞 | 69247 | 5 | 个 |
| 泡病号 | 63483 | 6 | — | 狗洞 | 71595 | 5 | 个 |
| 泡饭 | 63495 | 5 | 碗 | 理智 | 72867 | 5 | — |
| | | | | 发泡剂 | 75615 | 6 | 种 |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … hsk-level | Converged |
| frequency-score | Converged. My mapping script wrote 发泡剂's rank answer onto its frequency prompt; I corrected the answer and re-ran with `--force` |
| cluster-definitions | Converged, with review notes (below). 泡汤's "bathe in a spring" gloss first came in over the length cap and was shortened |
| long-definitions | Converged. Four drafts were over 200 chars and were shortened. The reviewer rejected 3, and the adjudicator chose the retry for all 3: 智能 (its contrast clauses alluded to other senses), 洞天 (it cited 别有洞天, which contains the headword) and 泡面 (it speculated about where the name came from) |
| longdef-citations | All 23 stamped as having no embedded Chinese |
| example-sentences | 23/23 (69 sentences). Seg-audit splits: 好吃 (只好吃), 家的 (我家的狗), 里加 and 成了 (塑料里加了…做成了), 有人 (没有人), 个人 (这个人). 6 exception tokens stored |
| breakdown senses | 22 updated plus 1 on the first pass. Every character was assigned |
| breakdown elaboration | 10 notes (9 image, 1 origin) and 13 null. The reviewer rejected 3: 泡汤 (invented imagery and a disputed origin), 泡饭 (it only restated the definition) and 洞察一切 (an invented simile). All 3 repairs are null |
| superposition | 0 prompts. 39 characters were already current |
| classifier | 23 updated, 10 with a classifier |

## Flags for a human
- **CLUSTER REVIEW:**
  - 智能: "able" is a thin gloss.
  - 树洞: the confidant sense is grouped together with the platform sense.
  - 泡饭: the noun and verb clusters could be merged.
- **SHORT GLOSS REVIEW:** 树洞 "secret confidant", 泡汤 "to bathe in a spring", and the 泡饭 glosses.
- **泡汤 example sentence:** it uses the cedict "to dawdle" sense (他上班总是泡汤). That sense is real but rare; check it.
- **Segmenter splits the audit can't fix** (proper nouns broken into single characters): 杭州 → 杭/州, 赌债 → 赌/债, 云南 → 云/南 (云 was tagged as "cloud").
- **Breakdown senses (best guesses):**
  - The surname characters in 沙祖康 and 汤显祖 have no surname sense.
  - 发 in 发泡剂 was set to "to develop / prosper".
  - 切 in 洞察一切 was set to "definitely / absolutely", because there is no "all" label.
- **Classifiers:** 火刑 and 发泡剂 got 种, which sits on the edge of the "no catch-all" rule.
