# Oracle run 20261206T114959Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 11:17Z → 11:50Z | 80.5% → 81% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T111716Z-shard1-r1117.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
终生 (84625, L5); 终端 (84629, L5); 终老 (84633, L6); 终点 (84641, L4); 维扬 (85417, L6); 临床 (90641, L5); 临终 (90721, L5); 茶艺 (93033, L5); 华池县 (93633, L6); 艺能 (95389, L6); 艺术品 (95393, L4); 艺术节 (95397, L4); 血液 (96981, L4); 血液病 (96985, L6); 行动艺术 (97101, L6); 冲床 (97365, L6); 谋 (100885, L6); 谋刺 (100889, L6); 谋士 (100893, L6); 谋智 (100897, L6); 谋杀罪 (100901, L6); 谋职 (100905, L6); 谋食 (100913, L6); 游艺团 (107361, L6); 镇静 (111445, L5)

Corpus after the round: 41,040 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Validator guard (approved/flagged rows touched since run start) | 0 |
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, clusters, frequency, breakdown or classifier | 0 |
| Batch rows carrying the oracle mark in enrichmentLog | 25/25 |

## Cross-row drift (planner, not in this batch)
- `sentenceSenseOrphan`: 1 row. `breakdownSenseOrphan`: 12 rows. Neither is in this batch; both belong to the discoverable/refresh worker's `--reconcile` scope.
- ⚠ **SENSE SPLIT 谋 (id 100885):** the clusterer split off a "to seek" cluster. Run `backfill-example-sentences.js --reconcile --segments=谋` (refresh worker's scope). The new breakdown-sense orphans may come from this split.
- **SENSE RENAMED 谋:** "a scheme; a plot" → "to plan / scheme" (carried forward automatically).

## Per script
- **A1.5 reading check:** 谋智 kept `Mou2 zhi4`.
- **cluster-definitions:**
  - 血液 split off "lifeblood"; 谋 split off "to seek".
  - 终端 keeps terminal/end in one cluster; 谋士 keeps "skilled manipulator" in its single cluster.
  - 镇静 tagged as a verb.
- **long-definitions:** I rewrote 茶艺 to get it under 200 chars. The validator rejected 维扬 and 血液; both were regenerated, and the opus draft won.
- **example-sentences:** 25 words.
  - The reviewer rejected three 谋/谋食 sentences, and all three retries were accepted. 谋出路 used the seek sense, 谋好 was unnatural, and the 谋食 sentence was about birds (觅食).
  - The segment audit flagged these splits, stored as exceptions: 想见, 的话, 早就, 别的, 还有.
  - No candidate sense fitted 得了, 一面, 一家 or 成了, so I left their tagger sense out. In the 暗中 sentence, 着 and 大事 also have no sense.
- **classifier:** 终端 台; 艺术品 件; 艺术节 届; 冲床 台; 谋士 位/名; 血液病 种. Every other word got `[]`.
- **breakdown-senses:** 23/23 multi-character words. These review notes were raised:
  - 维 in 维扬 is a literary particle (淮海惟扬州); I picked the closest candidate, "to maintain / preserve".
  - 华 in 华池县 is part of a place name, so the literal "splendid" was used.
  - 能 in 艺能 means ability; "can / to be able to" was the closest candidate.
  - In 冲床 (stamping press), 冲 was tagged "to clash / collide" because there is no punch sense, and 床 was tagged "frame / chassis" (machine bed).
  - 士 in 谋士 was tagged "scholar (old)".
  - 游 in 游艺团 means play/recreation; "to travel / roam" was the closest candidate.
  - **Gap:** 冲 has no "to punch / stamp" sense, and 维 has no particle sense.
- **breakdown-elaboration:** 24 rows; 10 notes, 14 null.
  - Notes: 终老, 维扬 (origin, the 禹贡 line), 临床, 行动艺术, 冲床 (translation read as "Punch bed"), 谋士, 谋智 (kind sound, "Mozilla"), 谋杀罪, 谋食 and 游艺团.
  - I rejected 临终 as restates_definition, and it was repaired to null.
- **superposition-groups:** 0 prompts; all 36 characters were already current. Apply stamped 24/24.
