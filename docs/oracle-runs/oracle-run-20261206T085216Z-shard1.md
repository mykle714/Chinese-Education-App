# Oracle run 20261206T085216Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 08:17Z → 08:52Z | 77.1% → 78% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T081718Z-shard1-r0817.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
再保险 (12277, zài bǎo xiǎn, L6); 再好不过 (12281, zài hǎo bù guò, L4); 再就是 (12285, zài jiù shì, L4); 再改 (12293, zài gǎi, L3); 再犯 (12297, zài fàn, L6); 再生制动 (12301, zài shēng zhì dòng, L6); 再生产 (12305, zài shēng chǎn, L6); 再生医学 (12309, zài shēng yī xué, L6); 再临 (12313, zài lín, L6); 再制 (12317, zài zhì, L6); 再起 (12325, zài qǐ, L5); 动静 (15561, dòng jìng, L5); 口服液 (18645, kǒu fú yè, L5); 和静县 (21173, hé jìng xiàn, L6); 唐扬 (21837, táng yáng, L5); 善终 (22333, shàn zhōng, L6); 单人床 (22629, dān rén chuáng, L3); 四号电池 (23693, sì hào diàn chí, L5); 天池 (28645, tiān chí, L6); 太液池 (28909, tài yè chí, L6); 学艺 (31549, xué yì, L5); 守一而终 (31621, shǒu yī ér zhōng, L6); 安静 (31945, ān jìng, L2); 宁静致远 (33309, níng jìng zhì yuǎn, L6); 岩床 (36025, yán chuáng, L6)

Corpus after the round: 40,742 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Validator-approved or flagged fields touched since the run started | 0 |
| Discoverable rows without a usable level | 0 |
| Rows with an orphaned breakdown sense | 0 (flat from the start of the round) |
| Batch rows missing POS, long definition, sentences, frequency, breakdown or level | 0 |

## Per script
- **Before example-sentences:** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions and longdef-citations all applied.
- **Cluster review:** 再犯, 再生产, 四号电池, 宁静致远 and 天池 (×2) were flagged in reviewNotes.
- **Short glosses worth checking:** 动静 "motion and stillness", 善终 "to end well", 天池 "Lake Tianchi".
- **example-sentences:** 25 written.
  - The reviewer rejected one sentence each for 再犯 and 再生产; Opus repaired both.
  - 8 segment exceptions across 69 sentences. The audit flagged 家园, 顶上, 得很, 要有, 还有, 吃药, 在台 and 不要.
  - Segmenter problems were tagged as best possible: 新疆 splits into 新+疆, 巴音郭楞 splits into single characters (和静县 sentences), and re-splitting 要不要点 produces 要不 + 要点, which is wrong.
- **breakdown-senses:** 25/25.
  - The worst pick is 宁静致远: no 致 cluster means "to attain", so it got "to send; to convey".
  - Low-confidence picks: 过 in 再好不过, 生 in the 再生 words, 守 in 守一而终, and 唐 in 唐扬 (唐 = China).
- **breakdown-elaboration:** 25 rows; 12 notes, 13 null. The validator accepted all 12.
  - 唐扬's first note was 102 chars, over the 2-char cap of 100. It was rewritten to 71 chars on retry.
- **superposition-groups:** 扬 [[0,1,2],[3,4,5]], 终 [[0,1,2],[3,4,5],[6,7]].
- **classifier:** 25 updated.
  - With a classifier (5): 再犯 名/个, 口服液 瓶/支, 唐扬 份/块, 单人床 张, 四号电池 节.
  - The other 20 got none.

Usage at end: weekly_all 78% (resets 2026-12-07T01:00Z). No resume note written.
