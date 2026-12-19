# Oracle run 20261206T144720Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 14:47Z → ~16:00Z | 84% → 84% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

⚠ weekly_all is 84%, 1 point under the 85% gate. The next cron round will probably be refused at launch until the reset at 2026-12-07T01:00Z.

## Backup
`server/backups/det-20261206T144720Z-20261206T144720Z-shard3-new.sql.gz`. A later shard's backup has already pruned it from `server/backups/` (KEEP=1 is shared). A copy is at `/tmp/s34/det-20261206T144720Z-20261206T144720Z-shard3-new.sql.gz`.
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
挂在嘴上 (47307, L5); 挂好 (47311, L4); 挂历 (47323, L4); 挂水 (47327, L5); 挂职 (47335, L6); 挂号信 (47339, L4); 挂车 (47343, L5); 挂面 (47355, L4); 据信 (49195, L6); 据报道 (49199, L5); 据料 (49207, L6); 据理 (49211, L6); 据闻 (49215, L6); 改则 (49815, L6); 数据 (50795, L4); 数据库 (50799, L5); 数据接口 (50803, L6); 数据组 (50807, L6); 数据处理 (50811, L5); 木卡姆 (55003, L6); 格拉汉姆 (57063, L6); 乐透 (58559, L5); 欧姆 (59719, L6); 毒蛇 (60983, L5); 水蛇 (61931, L6)

Corpus after the round: 41,340 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## A1.5 pre-enrichment fixes (rows not yet discoverable)
- 乐透 (58559): pronunciation corrected from 'lè toù' to 'lè tòu'.

## Verification (§5)
| Check | Result |
|---|---|
| Validator guard (approved/flagged rows touched since run start) | 0 |
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency or a breakdown (multi-char) | 0 |
| Batch rows carrying the oracle mark in enrichmentLog | 25/25 |
| Breakdown-sense orphans (verify query, corpus-wide) | 0 |
| Cross-row drift (planner, in-batch) | none reported |

## Per script
- **Converged without incident:** numbered-pinyin, dictionary-breakdown, process-definitions-array (13 rows), parts-of-speech, word-forms, hsk-level, frequency-score (level 1: 2, level 2: 10, level 3: 9, level 4: 4) and longdef-citations (0 prompts).
- **cluster-definitions:** done for all 25 words. 挂在嘴上 was split into "keep mentioning" and "lip service", and that split is flagged in CLUSTER REVIEW. 挂职 is one cluster tagged [verb, noun]. 欧姆 is tagged [noun, classifier].
- **long-definitions:** 25 rows. Six drafts were rejected and the retry versions won:
  - 据信, 据报道, 据料 and 据闻: notes on register.
  - 据理: the draft cited 据理力争, which contains the headword.
  - 毒蛇: the draft included the figurative sense.
- **example-sentences:** sentences stored for all 25 words.
  - The reviewer flagged one 据理 sentence, and it was repaired to "对方说得不对，她马上据理反驳。"
  - The seg-audit split 5 tokens: 我去, 好用, 个人, 都会, 百年.
- **classifier:** 25 rows; 10 words got a classifier: 挂历 本/张, 挂号信 封, 挂车 辆, 挂面 把/包, 数据库 个, 数据接口 个, 数据组 组/个, 木卡姆 套, 毒蛇 条, 水蛇 条.
- **breakdown-senses:** 25 rows. These characters got the closest label, with a review note:
  - Transliterations: 改则, 木卡姆, 格拉汉姆, 乐透, 欧姆.
  - Characters whose sense in this word has no cluster of its own: 据 "evidence / basis" (in the 数据 family), 口 "port", 挂 "hitch" (挂车) and 挂 "register" (挂号信, where the label carries a hospital qualifier).
- **breakdown-elaboration:**
  - 13 notes, all accepted by the validator.
  - 12 words have no note. They are null where the literal reading is the definition, for example 据信, 数据库, 毒蛇.
  - 改则, 木卡姆, 格拉汉姆, 乐透 and 欧姆 got "sound" notes.
- **superposition-groups:** 0 prompts; all 37 characters were already current. Apply stamped all 25 rows.
- **promote-discoverable:** 25/25.

## Follow-ups
- 据 has no "evidence / basis" cluster. It affects 数据, 数据库, 数据接口, 数据组 and 数据处理, and the earlier 借据 and 单据.
- 挂 has no "hitch / hook on" or "register (generic)" cluster. Its "register" cluster label says "(at a hospital)", which reads wrongly for 挂号信.
- 口 has no "opening / port" cluster.
