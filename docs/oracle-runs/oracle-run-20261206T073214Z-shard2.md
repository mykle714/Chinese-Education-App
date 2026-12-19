# Oracle run 20261206T073214Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 07:32Z → ~08:30Z | ~76% → 77% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T073217Z-20261206T073214Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared), so the validations count could not be diffed against it.
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (24/24, none rejected)
久等 (4062, L4); 久闻大名 (4066, L5); 久长 (4070, L6); 二简 (4802, L6); 伤残人员 (9846, L6); 先决问题 (10490, L6); 公审 (11782, L6); 公决 (11838, L6); 到此为止 (14090, L5); 助残 (15286, L6); 化整为零 (16050, L6); 半决赛 (16758, L4); 取决于 (18442, L5); 可决票 (19134, L6); 嘴炮 (23134, L5); 报审 (25954, L6); 多久 (27114, L2); 天长地久 (28786, L5); 如法炮制 (30038, ru2 fa3 pao2 zhi4, L6); 审干 (33326, L6); 审时度势 (33334, shen3 shi2 duo2 shi4, L6); 审理 (33338, L6); 审级制度 (33342, L6); 审美活动 (33346, L6)

Corpus after the round: 40,667 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
1 word: 分手炮 (explicit-sexual). Logged in `server/logs/oracle-concerns.md` and `oracle-excluded-words.json`.

## Per script
- These steps converged: definitions, parts of speech, word forms, HSK level, frequency score, clusters, long definitions and citations.
  - **二简 pinyin:** fixed at A1.5.
  - **二简 long definition:** the first draft was over 200 characters and was shortened.
  - **Long-def adjudicator:** it was answered `{"accept":true}`, but the format it expects is `{winner}`. The script defaulted to opus, which was the intended pick, so no harm was done.
- **example-sentences:** 72 sentences across 24 rows; the reviewer accepted all of them.
  - The segmentation audit fixed these bad merges:
    - 才能 (three times)
    - 没有什么 (in 有没有什么)
    - 以上 (in 可以上诉)
    - 总能
    - 不能不 (in 能不能不到此为止). It was re-split as 能/不能/不, which is still imperfect.
  - The tagger answers first carried a `sense` for 嘴炮 and 多久, which have no candidate list. `tagchk.py` caught this and it was fixed before apply.
- **classifier:** 24 updated.
  - With a classifier (9): 伤残人员 名/位, 先决问题 个, 公审 场/次, 公决 次, 半决赛 场, 可决票 张, 嘴炮 个, 审级制度 种/项, 审美活动 项/次.
  - The other 15 got none.
- **breakdown-senses:** 24/24. Low-confidence picks went to reviewNotes: 到此为止 为, 取决于 于, 审级制度 度, 审美活动 动/活.
- **breakdown-elaboration:** 24 written.
  - Null notes (7): 久等, 久长, 伤残人员, 公审, 助残, 多久, 审干.
  - Origin notes: 天长地久 (Daodejing ch. 7) and 如法炮制 (apothecary recipe).
  - The validator accepted all 17 notes.
  - 二简 was trimmed to fit the 100-character cap before apply.
- **superposition-groups:** 0 prompts; apply stamped 24/24.

## Cluster review flags
- CLUSTER REVIEW: 公决, 化整为零, 嘴炮.
- SHORT GLOSS: 嘴炮 "somebody who does that" was rewritten as "loudmouth".

## Guardrails / verification
- All 24 rows are discoverable.
- Validations on batch rows: 0, so no approved field was touched.
- Discoverable rows without a level: 0.
- Planner drift: none in the batch.

## Sample content
- 嘴炮 sentence: 别光【嘴炮】了，做给我们看看！ ("Stop just mouthing off, show us!")
- 嘴炮 elaboration: “Mouth cannon”: someone who fires off big talk but does nothing.
- 如法炮制 elaboration: “Prepare herbs by the method”: apothecaries roasted medicine by fixed recipes; now copying a set pattern.

## Needs a human look
- **Systemic pinyin issue:** 604 zh rows (109 of them discoverable) have a toneless leading vowel syllable, the same defect as 二简's A1.5 fix.
- 多久 "(not) a long time" has a frequency score of 2, which is arguably low.
- The 能/不能/不 segmentation in 到此为止's sentence is still imperfect.
