# Oracle run 20261207T013822Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 01:17Z → 01:38Z | 0% → 1% (resets 2026-12-14T01:00Z) | 1 (resumed) | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. `five_hour` read null. No weekly override is set.

This round resumed the batch parked at 20261206T152841Z on the 85% weekly cap. That run had stamped every script through cluster-definitions. This round finished the remaining 7 scripts and promoted the batch. The resume note is deleted.

## Backup
`server/backups/det-20261207T011727Z-shard1-rP.sql.gz`. **Already pruned** by shard 2's 01:32Z dump (KEEP=1 is shared across shards).

## Words promoted (25/25, none rejected)
日据时代 (52169, L6); 根据 (57013, L3); 欧姆龙 (59721, L6); 正则参数 (59889, L6); 武则天 (60149, L6); 水蛇腰 (61933, L6); 乌尔姆 (68913, L6); 父女 (70705, L4); 父权制 (70709, L6); 父亲 (70717, L2); 白花蛇 (76041, L6); 磁力 (79249, L5); 磁动势 (79253, L6); 磁吸效应 (79257, L6); 磁层 (79261, L6); 磁感应 (79265, L6); 磁控管 (79269, L6); 磁浮 (79273, L5); 磁通量 (79285, L6); 磁头 (79293, L6); 祖父 (79705, L4); 神父 (79833, L5); 笔走龙蛇 (82297, L6); 总则 (86129, L6); 罗姆人 (86821, L6)

Corpus after the round: 41,390 discoverable out of 114,701 zh rows. That count covers every shard.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, breakdown or difficulty | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 34, the same as at the start. The round added none. Repair belongs to the refresh worker's `--reconcile`. |
| Planner over the batch | 0 prompts / 0 scripts. Drift lines are out of batch: sentenceSenseOrphan 1, breakdownSenseOrphan 34. |

## ⚠ Data issues (not fixed)
- **Missing character senses** found while tagging example sentences. No candidate fit, so the closest label was forced:
  - 签 has no "to sign" sense; the forced label was "a label; a tag".
  - 有了 has no "have" sense; the forced label was "I've got it!".
  - 一家 has no classifier sense; the forced label was "a school or group".
  - 老 used for an old house; the forced label was "outdated".
- **Missing breakdown senses:**
  - 日 has no "Japan" sense (日据时代).
  - 参 has no "parameter" sense (正则参数).
  - 应 in 效应/感应 got "to answer / respond".
  - 势 has no "force" sense (磁动势).
- **Transliterations tagged with arbitrary senses:** 欧姆龙, 乌尔姆, 罗姆人.
- **父亲:** the "also pr. [fu4 qin5]" gloss may still be in `definitions`.
- **⚠ CLUSTER REVIEW (5):** 正则参数, 水蛇腰, 磁力, 磁层, 笔走龙蛇.
- **Segment exceptions stored** in example sentences: 放风, 什么样, 傅说, 多年, 明了.

## Per script (this window)
- **long-definitions:** 25/25.
  - The reviewer rejected the writer drafts for 日据时代, 父亲 and 祖父.
  - Retries were written, and the adjudicator picked opus.
- **longdef-citations:** nothing to translate.
- **example-sentences:** 25/25. 父亲 sentence 1 (父亲节) was rejected and repaired.
- **classifier:** 9 words got a classifier:
  - 父女: 对
  - 父亲: 位, 个
  - 白花蛇: 条
  - 磁控管: 个, 只
  - 磁头: 个
  - 祖父: 位
  - 神父: 位, 名
  - 总则: 条
  - 罗姆人: 个, 名

  The other 16 got none.
- **breakdown-senses:** 25/25. Six words carry a review note: 武则天, 乌尔姆, 磁动势, 磁吸效应, 磁感应, 罗姆人.
- **breakdown-elaboration:** 15 notes, 10 null.
  - 日据时代: the validator flagged a sense comment, and the note was repaired.
  - 武则天: rewritten to open with the literal translation.
  - 父亲, 磁浮, 磁头: rejected as restating the definition, then set to null.
- **superposition-groups:** 0 prompts (48 characters already current). The apply stamped 25/25.
