# Oracle run 20261206T083213Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 08:32Z → ~09:07Z | ~78% → 78% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T083217Z-20261206T083213Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (24/24, none rejected)
审视 (33350, L5); 审议 (33358, L5); 平整 (37486, L5); 心如止水 (40498, L6); 打整 (44394, L6); 打炮 (44430, L6); 排炮 (47242, L6); 放大炮 (49942, L6); 整修 (50634, L5); 整合 (50638, L5); 整夜 (50642, L4); 整容 (50646, L5); 整形 (50650, L5); 整整 (50654, L4); 整数集合 (50658, L6); 整流 (50662, L6); 整环 (50666, L6); 整装 (50670, L6); 整除数 (50674, L6); 整风运动 (50678, L6); 时间简史 (53074, L6); 会审 (54234, L6); 果决 (56326, L6); 极简主义 (58146, L6)

Corpus after the round: 40,766 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
1 word: 打野炮 (explicit-sexual). Logged in `server/logs/oracle-concerns.md` and `oracle-excluded-words.json`.

## Per script
- These steps converged: definitions, parts of speech, word forms, HSK level, frequency score, clusters, long definitions and citations.
  - **Long-def retries (2):** 放大炮 and 打整, both adjudicated to opus.
  - **longdef-citations:** 0 prompts; apply ran with 0 errors.
- **example-sentences:** 24/24 rows.
  - **整合 "to conform":** the generated sentence (地方的做法必须跟国家的规定整合) was rejected for unnatural_phrasing. The repair (这两套制度差别太大，很难【整合】在一起。) uses the "to integrate" sense, so **the "to conform" sense has no example sentence**.
  - **整整:** a regenerated adjective sentence was added: 这是他【整整】一年的工资。
  - The segmentation audit reported these bad merges: 得很 (×2), 多事, 的话, 有的, 支队, 以上, 十四, 才能 (×2, the 才 + 能 construction), 出戏.
- **breakdown-senses:** 24/24. Low-confidence picks went to reviewNotes: 整流 整, 会审 审, 时间简史 间, 整风运动 运, 极简主义 义 (主义 "-ism" has no matching label).
- **breakdown-elaboration:** 24 written.
  - Notes (10): 心如止水, 排炮, 放大炮, 整容, 整流, 整环, 整装, 整除数, 时间简史, and 整风运动 (an origin note: the 1942 Yan'an campaign).
  - The other 14 are null.
  - The validator accepted all 10 notes.
- **superposition-groups:** 0 prompts; all 24 rows were already current.
- **classifier:** applicable only on the planner re-run. 24 updated. Two got a classifier: 整风运动 场/次 and 时间简史 本/部. The other 22 got none.

## Cluster review flags
- CLUSTER REVIEW: 会审, 整合, 平整.
- SHORT GLOSS: 时间简史.

## Guardrails / verification
- All 24 rows are discoverable and have non-null POS, long definition, sentences, frequency score, breakdown and classifier.
- Reviewed fields moved since run start: 0.
- Discoverable rows without a level: 0.
- Breakdown sense orphans corpus-wide: 0.

## Sample content
- 放大炮 elaboration: “Fire a big cannon”: a loud boom from your mouth, big talk with little behind it.
- 心如止水 elaboration: “Heart like still water”: a mind as calm and unrippled as a pond with no current.

## Needs a human look
- 整合's "to conform" sense has no example sentence.
- 打炮's vulgar slang sense is not in the det; the row ships with only its artillery and stage-debut senses.
- The 主义 "-ism" suffix has no matching 义 cluster label, so "meaning" was the nearest pick.
