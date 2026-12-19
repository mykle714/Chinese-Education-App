# Oracle run 20261206T145112Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 14:17Z → 14:51Z | 83.2% → 84% (last good reading) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation. The last good reading of weekly_all was 84%, one point under the 85% cap (resets 2026-12-07T01:00Z), so the cron gate will most likely refuse the next round. After the classifier step the usage endpoint returned **429** twice, even though the access token had about 280 minutes left, so this is not the stale-credential case. Treat the after reading as unconfirmed.

## Backup
`server/backups/det-20261206T141713Z-shard1-r1417.sql.gz`. **Already pruned** by shard 3's 14:47Z backup (KEEP=1 is shared across shards).
Restore (from whatever dump is current): `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
尖山区 (34701, L6); 尖牙 (34709, L5); 尖端 (34713, L5); 尼姆 (34885, L6); 年度预算 (37681, L5); 后父 (39753, L6); 拉姆安拉 (45665, L6); 掉价 (47105, L5); 掉换 (47109, L5); 掉粉 (47117, L5); 掉落 (47121, L4); 掉点儿 (47129, L6); 挂 (47301, L2); 挂彩 (47313, L6); 挂断 (47321, L4); 挂机 (47325, L5); 挂兰 (47337, L6); 挂载 (47345, L6); 据 (49193, L4); 据报 (49197, L5); 据实 (49201, L6); 据此 (49209, L5); 据称 (49213, L5); 据险 (49217, L6); 改掉 (49833, L4)

Corpus after the round: 41,290 discoverable out of 114,701 zh rows. That count covers every shard.

## Content-policy drops
None. 挂's slang senses ("to die", "to kill") are ordinary vocabulary.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, difficulty or breakdown | 2 (挂 and 据 have NULL `breakdown`). Expected: single-character words fall outside dictionary-breakdown's `multiChar` applicability. |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 |
| Planner over the batch | 0 prompts / 0 scripts. The `sentenceSenseOrphan` drift line still shows 1 row. It is not a batch word; the refresh worker's `--reconcile` owns it. |

## ⚠ Recurring data issues (not fixed)
- **'ou' tone mark on the wrong vowel**: 后父 is stored as `hoù fù`. This is the same systemic issue as r1217 and r1317d6.
- **Segmentation audit flags** during example-sentences: 成人, 完了, 才能 (×3), 有了, 个人, 多年. 不在, 一定要 and 调查结果 were judged fine.

## Per script
- **numbered-pinyin / dictionary-breakdown / process-definitions / parts-of-speech / word-forms / hsk-level / frequency-score:** all applied.
- **cluster-definitions:** 25/25. Judgement calls:
  - 尖牙: tusk kept with fang.
  - 尖端: the "peak" glosses go under the figurative sense.
  - 挂: "(of a line) dead" goes with "die", and the "kill" sense is split from "die".
  - 挂机: cluster order.
  - 据: "to depend on" is grouped with "according to".
- **long-definitions / longdef-citations / example-sentences:** 25/25.
- **classifier:** 25 prompts, 4 with a measure word:
  - 尖牙 颗
  - 年度预算 份
  - 后父 个/位
  - 挂兰 盆/株
- **breakdown-senses:** 23/23. Review notes:
  - 拉姆安拉: 安 and 拉 are transliteration characters with no phonetic sense, so the nearest literal sense was picked.
  - 年度预算: 度 got "limit / standard".
  - 掉点儿: 点 got "dot / point / spot".
  - 挂彩: 彩 got "color".
- **breakdown-elaboration:** 23 processed, notes written for 12. The validator rejected 尖牙 and 掉点儿 (restates_definition), and both were repaired to null.
  - Sound notes: 尼姆, 拉姆安拉.
  - Image notes: 尖端, 后父, 掉价, 挂彩, 挂机, 挂兰, 挂载, 据险.
- **superposition-groups:** 0 prompts; stamped via apply.
