# Oracle run 20261207T0647Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 06:47Z → 07:15Z | 6% → 7% (6.4) | 1 | none |

**Ended by:** the known breakdown-senses stall, not 0/0. The planner re-run over the batch (`--shard=3/4 --words=<batch>`) leaves **1 prompt across 1 script**: `backfill-breakdown-senses --words=拜拜`. The script skips 拜拜 because its only component, 拜 (id 46178, shard 2), has no `definitionClusters`. Looping on it cannot converge. The other 24 words were promoted and the round was ended. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T064720Z-20261207T0647Z-shard3-new.sql.gz`. A later shard's dump has already pruned the server copy (KEEP=1 is shared). A local copy is at `/tmp/s34/det-20261207T064720Z-20261207T0647Z-shard3-new.sql.gz`.

## Words promoted (24/25)
恩典 (41571, L6); 手写体 (44023, L5); 拜人为师 (46179, L6); 拜伦 (46183, L6); 拜城县 (46187, L6); 拜师 (46191, L6); 拜登 (46203, L6); 拜金 (46215, L6); 拿不准 (46383, L5); 拿人 (46387, L6); 拿来主义 (46391, L6); 拿手 (46399, L5); 拿权 (46407, L6); 拿起 (46415, L3); 拿顶 (46419, L6); 接棒人 (47531, L6); 控制棒 (47587, L6); 推拿 (47647, L5); 改写 (49827, L5); 放宽 (49947, L5); 故典 (50155, L6); 书写语言 (53987, L6); 末 (55179, L5); 末代皇帝 (55183, L6)

**Not promoted:** 拜拜 (46195, L2). Its only blocker is `backfill-breakdown-senses`, which cannot stamp it until 拜 (46178) is clustered (see Data issues).

Corpus after the round: 41,912 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
None.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (0 prompts, applied), example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts, applied; all 39 characters already current).

- **Classifier:** 接棒人 got 位/个 and 控制棒 got 根. Every other row got [].
- **Example sentences:** the reviewer accepted every sentence. 3 segment exceptions were stored: 地上 (草地上), 就是 (对他来说就是), 什么的 (做什么的).

## Reviewer rejections (rewritten through the pipeline)
| Step | Word | Reason | Outcome |
|---|---|---|---|
| Breakdown note | 放宽 | invented_imagery (a belt simile) | Opus repair → no note |
| Breakdown note | 拿起 | restates_definition | Opus repair → no note |
| Breakdown note | 拿顶 | invented_imagery (misdescribed a handstand) | Opus repair → no note |

Breakdown notes: 13 accepted on first review and 11 written as no note (8 drafted that way, 3 after repair). Sound notes went to the transliterations 拜伦, 拜登 and 拜城县, and to 拜拜's "bye-bye". 拜拜 is still unstamped, so its note is not stored yet.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 24/25 (拜拜 blocked) |
| Batch rows missing POS, long definition, sentences, frequency or breakdown | 2, both expected: 拜拜 is not yet discoverable, and 末 is a single character with no breakdown. |
| Multi-character batch rows with no breakdown | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 (flat) |
| Planner over the batch | 1 prompt / 1 script (the 拜拜 stall) |

## ⚠ Data issues (not fixed)
- **拜 (id 46178) has no `definitionClusters`.** That leaves 拜拜 permanently unstampable by breakdown-senses. 沉沉 hit the same stall on 2026-12-05. The fix is a design call: either stamp the all-unclustered case in the script, or cluster 拜 (which is in shard 2's scope).
- **⚠ CLUSTER REVIEW:**
  - 故典: the "cause" gloss is cryptic.
  - 拜拜: needs a reading check.
  - 拿人: the clusterer split it.
- **SHORT GLOSS REVIEW:** 末's "opera role of old man" became "old-man opera role".
- **SENSE RENAMED 末:** four labels were renamed and carried forward: 1 sentence tag and 8 breakdown rows. No SENSE SPLIT.
- **Breakdown-senses review notes:**
  - 伦 and 登 are phonetic only, in 拜伦 and 拜登.
  - 主义 is the -ism suffix.
  - 顶 means the handstand.
  - 故典's "cause" sense.
