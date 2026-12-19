# Oracle run 20261206T134712Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 13:47Z → ~15:00Z | 82.7% → 84% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

⚠ weekly_all is now 84%, 1 point under the 85% gate. The next cron round will probably be refused at launch until the reset at 2026-12-07T01:00Z.

## Backup
`server/backups/det-20261206T134716Z-20261206T134712Z-shard3-new.sql.gz`. It has already been pruned from `server/backups/` by a later shard's backup (KEEP=1 is shared). A copy is at `/tmp/s34/det-20261206T134716Z-20261206T134712Z-shard3-new.sql.gz`.
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
借据 (8791, L6); 先父 (10495, L6); 克林姆 (10755, L6); 再则 (12279, L6); 剧透 (14839, L4); 去掉 (17967, L4); 单据 (22687, L5); 四则运算 (23579, L6); 地磁场 (24983, L6); 外挂程式 (26975, L6); 失掉 (29071, L5); 家父 (32643, L6); 尖刀 (34687, L6); 尖塔 (34695, L6); 尖石乡 (34711, L6); 尖细 (34715, L6); 尖酸 (34719, L6); 尖头 (34727, L6); 库姆 (38115, L6); 打草惊蛇 (44479, L6); 掉下 (47103, L4); 掉球 (47115, L6); 掉过 (47123, L6); 掉头 (47127, L5); 挂住 (47303, L5)

Corpus after the round: 41,265 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## A1.5 pre-enrichment fixes (rows not yet discoverable)
- 剧透 (14839): pronunciation corrected.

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
- **Converged without incident:** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, long-definitions (18 on the first pass, 7 on the Opus retry) and longdef-citations.
- **cluster-definitions:** done for all 25 words; 5 have more than one cluster. CLUSTER REVIEW flags were raised for 去掉, 失掉 and 打草惊蛇.
- **example-sentences:** sentences stored for all 25 words.
  - The native reviewer rejected two sentences, both for their translation: 尖刀 and 尖头. Both were rewritten. One rewrite was flagged again and repaired; the final sentences are "小心点，这把尖刀非常锋利！" and "铅笔的尖头断了，你有削笔刀吗？".
  - Before apply, the sentences for 挂住 and 掉过 were corrected.
  - Seg-audit exceptions: 坏了, 的话, 除了, 阵风, 都会.
- **classifier:** 25 rows; 6 words got a classifier: 借据 张, 先父 位, 单据 张/份, 外挂程式 个, 尖刀 把, 尖塔 座.
- **breakdown-senses:** 25 rows. Several characters are transliterations (克林姆, 库姆), or the sense they carry in this word has no cluster of its own (据 "document", 场 "field" in physics). These got the closest label, with a review note.
- **breakdown-elaboration:** 24 notes, all accepted by the validator. 尖石乡 (a place name) has no note.
- **superposition-groups:** 0 prompts; all 43 characters were already current. Apply stamped all 25 rows.
- **promote-discoverable:** 25/25.

## Follow-ups
- 据 (in 借据 and 单据) has no "proof / document" cluster, and 场 has no physics "field" cluster.
- 掉 has no "to turn" cluster (used in 掉头 and 掉过).
