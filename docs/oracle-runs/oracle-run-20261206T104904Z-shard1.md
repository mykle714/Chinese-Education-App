# Oracle run 20261206T104904Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 10:17Z → 10:49Z | 79% → 80% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T101712Z-shard1-r1017.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
江湖艺人 (62301, L6); 池 (62337, L4); 池盐 (62349, L6); 沉静 (62609, L5); 河床 (62957, L5); 波普艺术 (63557, L6); 洗衣液 (63985, L4); 液化 (65201, L5); 液压传动 (65205, L6); 液态水 (65209, L6); 液流 (65217, L6); 液体 (65221, L4); 深棕 (65589, L4); 减刑 (66005, L6); 减员 (66009, L6); 减压病 (66013, L6); 减速器 (66053, L6); 减震 (66057, L5); 演艺圈 (67269, L5); 为德不终 (68789, L6); 终久 (84601, L6); 终南山 (84605, L6); 终天 (84609, L6); 终局 (84613, L5); 终期 (84621, L6)

Corpus after the round: 40,940 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Validator guard (approved/flagged rows touched since run start) | 0 |
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, breakdown or a level | 0 |
| Batch rows carrying the oracle mark in enrichmentLog | 25/25 |
| Rows with an orphaned breakdown sense (corpus-wide) | 0 |

## Per script
- **Before example-sentences:** the full manifest ran.
  - Definition-quality notes from that stage:
    - 减压病's definition carries a cedict cross-reference ("also 减压症").
    - 为德不终 lists "short attention span", which is a loose gloss.
    - 终期 has thin cedict glosses ("final; terminal").
    - 池 got a separate moat cluster.
  - **Questionable:** 减速器 lists "moderator (nuclear)", but Chinese normally calls that 慢化剂. Its example sentence uses the moderator sense anyway.
- **example-sentences:** 25 words done.
  - The reviewer accepted a rewrite of 池's moat sentence, and 池 got an extra pool sentence.
  - The segment audit flagged these, stored as exceptions:
    - 真是 (in 真是为德不终)
    - 下一个 (in 剩下一个车)
    - 目的 (in 项目的)
  - **Segmenter gap (recurring):** proper nouns are split into single characters: 安迪 (安迪·沃霍尔), 西安, 山西运城. The audit only catches segments wrongly glued together, so these splits are never flagged.
  - For the transliteration fragments (安, 西/安), and for 有了, 成了 and 山/西/运, I left the tagger's sense out because no candidate sense fitted.
- **breakdown-senses:** 24/24 multi-character words.
  - 艺 in 江湖艺人 was tagged "skill".
  - 波 in 波普 is a transliteration, but no transliteration sense was offered.
  - 压 has no "pressure" sense, so "to press down" was used.
  - 德 in 为德不终 was tagged "a kindness done to someone".
  - 局 in 终局 was tagged "situation".
- **breakdown-elaboration:** 24 rows; 8 notes, 16 null.
  - Notes were written for 江湖艺人, 沉静, 波普艺术 (kind sound, "pop"), 液压传动, 减压病, 演艺圈, 为德不终 and 终天.
  - I rejected 河床 as restates_definition, and it was repaired to null.
  - I rejected 终天 as wrong_literal_translation: the draft read 终 as "end of the day" when here it means "whole". It was repaired to "Whole day".
- **superposition-groups:** 0 prompts; all 45 characters were already current. Apply stamped 24/24.
- **classifier:** this only became applicable after the first convergence check, once POS existed. 25 rows updated.
  - With a classifier (9):
    - 江湖艺人 个/位/名
    - 池 个/方
    - 河床 条
    - 洗衣液 瓶/桶
    - 液压传动 套
    - 液流 股
    - 液体 种
    - 减速器 台/个
    - 终局 盘
  - The other 16 got none.

Usage at end: weekly_all 80% (resets 2026-12-07T01:00Z). No resume note written.
