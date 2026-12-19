# Oracle run 20261206T134941Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 13:17Z → 13:49Z | 83% → 83% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation. weekly_all sat at 83%, two points under the 85% cap; the next round may be refused by the cron gate.

## Backup
`server/backups/det-20261206T131716Z-shard1-r1317d6.sql.gz`. **Already pruned** by shard 3's 13:47Z backup (KEEP=1 is shared across shards), so no shard-1-specific dump survives for this round.
Restore (from whatever dump is current): `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
干透 (4489, L4); 交通规则 (5465, L4); 人蛇 (5897, L6); 倒挂 (8633, L5); 光磁 (10633, L6); 分掉 (13425, L4); 则 (14261, L5); 半规则 (16793, L6); 半透明 (16809, L5); 原则上 (17789, L5); 参透 (18057, L6); 同父异母 (20009, L5); 哈姆雷特 (21509, L5); 嘴尖 (23125, L6); 四脚蛇 (23689, L6); 因父之名 (23929, L6); 国防预算 (24305, L5); 基本原则 (25693, L5); 塞勒姆 (26213, L6); 外祖父 (27021, L4); 大数据 (27849, L4); 天气预报 (28641, L3); 天父 (28685, L6); 姆拉迪奇 (30245, L6); 尖子生 (34697, L5)

Corpus after the round: 41,215 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None. 人蛇 ("illegal immigrant", HK slang) and 姆拉迪奇 (a convicted war criminal's name) are factual vocabulary, not slurs or explicit content.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, classifier, difficulty or breakdown | 1 — 则 has NULL `breakdown`, expected: single-character words are outside dictionary-breakdown's `multiChar` applicability |
| Reviewed (approve/flag) rows whose sentences moved since run start | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 |
| Planner over the batch | 0 prompts / 0 scripts; `sentenceSenseOrphan` drift line still shows 5 rows (not batch words — they had no sentences before this round; repair belongs to the refresh worker's `--reconcile`) |

## ⚠ Recurring data issues (not fixed)
- **'ou' tone mark on the wrong vowel** in `pronunciation`: 干透 `gān toù`, 半透明 `bàn toù míng`, 参透 `cān toù`. Same systemic issue reported in r1217 (2,343 zh rows); needs a deterministic repair script.
- **Segmenter greedy re-splits** after seg-audit reports produced new bad cuts, tagged as they stood: 两天才能 → 天|才能 (天才 reported), 要不要 → 要不|要 (要不要提高, 想要不要报仇), 每一个人 → 一|个人. 要不 was tagged as a verb with no sense.

## Per script
- **numbered-pinyin / dictionary-breakdown / process-definitions / parts-of-speech / word-forms / hsk-level / frequency-score:** all applied (breakdown 24, single-char 则 excluded).
- **cluster-definitions:** 25/25. Three SHORT GLOSS REVIEW lines: 嘴尖 "picky about food"; 倒挂 "to be price-inverted"; 倒挂 "to be deep in debt". No SENSE SPLIT or SENSE RENAMED lines.
- **long-definitions (v16):** 25/25. 天气预报's definition was shortened (209 chars, over cap); several others re-authored to pass the reviewer.
- **longdef-citations:** 0 prompts; stamped via apply.
- **example-sentences:** 25/25. One sentence flagged and repaired. I rejected 半规则 sentence 3 (有点半规则, unnatural); replacement: 科学家在这些数据里发现了一种【半规则】的变化。 Segment exceptions: 9 tokens on 7 of 72 audited sentences (多年, 不好/吃的, 天才, 的话, 不要, 想要/不要, 一个人).
- **classifier:** 交通规则 条; 人蛇 名/个; 四脚蛇 条/只; 国防预算 笔/项; 基本原则 条/项; 外祖父 位/个; 尖子生 名/个. Every other word got `[]`.
- **breakdown-senses:** 24 rows (1 stamped at export with no prompt, 23 answered), 0 failed. Review notes raised:
  - Transliterations (哈姆雷特, 塞勒姆, 姆拉迪奇): phonetic characters, default labels used.
  - **Sense gaps:** 参 has no "ponder / look into" sense (参透 → "to take part in"); 据 has no "evidence / basis" sense (数据); 外 has no "maternal side (kinship)" sense; 因 has no "by / in (the name of)" sense; 原 in 原则 is "fundamental", nearest "original".
- **breakdown-elaboration:** 24 rows; 10 notes, 14 null.
  - Notes: 干透, 参透 ("Ponder through"), 嘴尖, 四脚蛇, 外祖父 ("Outside grandfather"), 尖子生 ("Tip student"); sound notes for 哈姆雷特 / 塞勒姆 / 姆拉迪奇; 人蛇 (origin).
  - I rejected the first 人蛇 note as folk_etymology (claimed it was named after "snakehead" gangs); the repair keeps both attested terms without a causal claim.
- **superposition-groups:** 3 prompts — 姆 (女 / 母 frame+dot / bar+dot), 磁 (石 / 八+一 / two 幺), 预 (マ / 丁 / 页 top / 贝). All applied.
