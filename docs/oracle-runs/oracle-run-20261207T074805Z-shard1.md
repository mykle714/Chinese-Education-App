# Oracle run 20261207T074805Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 07:17Z → 07:48Z | 6% → 7% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. No weekly override is set.

## Backup
`server/backups/det-20261207T071718Z-shard1-r0717.sql.gz`. **Already pruned** by shard 3's 07:47Z dump (KEEP=1 is shared across shards).

## Words promoted (24/24, none rejected)
拿不动 (46385, L4); 拿出 (46393, L3); 拿大顶 (46397, L6); 拿手菜 (46401, L5); 拿撒勒 (46405, L6); 卷发棒 (46981, L5); 明末 (52569, L6); 普什图语 (53209, L6); 月末 (54349, L4); 有机肥 (54577, L6); 朝拜 (54893, L5); 期末考 (54969, L4); 末了 (55181, L5); 末尾 (55189, L5); 末底改 (55193, L6); 末班车 (55205, L4); 末茶 (55209, L5); 末路 (55213, L6); 本末 (55293, L6); 棒子面 (57649, L6); 棒球 (57661, L3); 法典 (63269, L6); 法尔卡什 (63345, L6); 活字典 (64229, L5)

Corpus after the round: 41,961 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
- **棒国** was dropped before enrichment. Its only sense is "(derog.) Korea", a slur. It is logged in `server/logs/oracle-concerns.md` and added to `oracle-excluded-words.json`.

## Review flags
- ⚠ CLUSTER REVIEW: 棒子面.
- SHORT GLOSS REVIEW: 朝拜, 本末.
- No SENSE SPLIT or SENSE RENAMED lines.
- Example sentences: the reviewer rejected one sentence (拿大顶 #1, 你能拿大顶坚持一分钟吗？) and the rewrite was accepted. The segmentation audit flagged 11 merged segments, all re-split (for example 一个人, 里加, 一锅粥, 就是, 地上, 到手, 较好, 要看, 得很, 有人, 真是). 末底改's re-split (一 / 个人 / 物) is still awkward.
- Breakdown senses: the transliterations (拿撒勒, 普什图语's 什/图, 末底改, 法尔卡什) were given best-guess labels with review notes, because no semantic sense applies. **Missing sense:** 了 has no liǎo "to finish" cluster, so 末了 points at "to understand".
- Classifier: 拿手菜 道/个, 卷发棒 个/根, 有机肥 袋, 期末考 场/次, 末班车 趟/班, 棒球 个, 法典 部. The other 17 words got none.
- Breakdown elaboration: 10 notes kept, including sound notes for the four transliterations. The validator rejected 3 drafts (拿大顶 folk_etymology; 末路 and 活字典 restates_definition), and all three were repaired to no note.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 24/24 |
| Batch rows missing POS, long definition, sentences, frequency, clusters, breakdown, classifier or difficulty | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 (flat) |
| Frequency-score drift within the batch | 0 |
| Planner over the batch | 0 prompts / 0 scripts |
