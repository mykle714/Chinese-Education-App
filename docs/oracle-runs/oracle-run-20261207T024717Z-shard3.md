# Oracle run 20261207T024717Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 02:47Z → ~03:40Z | 3% (weekly reset 2026-12-07T01:00Z; next 2026-12-14T01:00Z) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--full --shard=3/4`) returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261207T024720Z-20261207T0247Z-shard3-new.sql.gz`. A later shard's backup will prune it from `server/backups/` (KEEP=1 is shared), so a copy is at `/tmp/s34/det-20261207T024720Z-20261207T0247Z-shard3-new.sql.gz`.
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
义父 (87363, L5); 老掉牙 (87803, L5); 圣父 (88395, L6); 胸透 (89611, L6); 脱掉 (89783, L3); 脚尖 (90127, L5); 临时保姆 (90647, L5); 舌尖后音 (91611, L6); 薄透镜 (95003, L6); 兰姆 (95691, L5); 兰姆酒 (95695, L4); 处事原则 (95835, L6); 蛇 (96115, L3); 蛇岛 (96119, L6); 蛇果 (96123, L5); 蛇皮果 (96127, L6); 蛇行 (96143, L6); 蛇麻 (96147, L6); 规则性 (98807, L6); 记挂 (99603, L5); 论据 (100731, L6); 证据 (101119, L4); 贝克汉姆 (101967, L6); 走掉 (103315, L4); 起磁 (103463, L6)

Corpus after the round: 41,515 discoverable zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## A1.5 pre-enrichment fixes (rows not yet discoverable)
- 胸透, 舌尖后音 and 薄透镜: malformed `toù`-style pinyin for 透 corrected to the cedict most-popular reading `tòu`.

## Verification (§5)
| Check | Result |
|---|---|
| Validator guard (approved/flagged rows touched since run start) | 0 |
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, level or a breakdown (multi-char) | 0 |
| Batch rows carrying the oracle mark in enrichmentLog | 25/25 |
| Breakdown-sense orphans (verify query, corpus-wide) | 0 |
| Cross-row drift (planner, in-batch) | none reported |

## Per script
- **process-definitions / gloss:** 蛇皮果 re-answered as "salak fruit".
- **cluster-definitions:** 蛇行 flagged for review (zigzag/meander vs creep may deserve separate clusters).
- **long-definitions:** four reviewer rejections, each resolved by a retry and the adjudicator (`{"winner":"opus"}`).
- **example-sentences:** sentences stored for all 25 words.
  - Self-rejection: 脱掉 sentence 1 (衬衫上的扣子脱掉了一个) was replaced by 这只鞋的鞋底快【脱掉】了。 (sense "to come off"); the reviewer accepted the retry.
  - Seg-audit splits (6 tokens on 5 sentences): 里加 (蛋糕里加了), 你好 (对你好吗), 家当 (邻居家当), 起小 (吸起小螺丝), 他用 and 多数 (他用很多数据).
- **classifier:** 25 rows; 12 words got a classifier: 义父 位/个, 临时保姆 个/位, 薄透镜 个/片, 兰姆 瓶/杯, 兰姆酒 瓶/杯, 处事原则 条, 蛇 条, 蛇果 个, 蛇皮果 个, 蛇麻 株, 论据 个/条, 证据 条/份/项.
- **breakdown-senses:** 24 rows (23 prompts; 1 row stamped without a prompt). Closest label chosen with a review note:
  - Phonetic characters: 兰 (兰姆, 兰姆酒) and 贝/克/汉 (贝克汉姆).
  - 据 in 论据 and 证据 (no "basis / grounds" cluster; "according to" used).
  - 麻 in 蛇麻 (hops → "hemp / flax"); 起 in 起磁 ("to appear / arise").
- **breakdown-elaboration:** 24 rows.
  - 10 notes, all accepted by the validator.
  - Image notes: 老掉牙, 胸透, 舌尖后音, 蛇皮果, 蛇行, 记挂. Origin: 蛇果 (Cantonese sound-spelling of "Delicious"). Sound: 兰姆, 兰姆酒, 贝克汉姆.
  - 临时保姆's draft was self-rejected as restates_definition; the retry is null.
  - The other 14 words have no note.
- **superposition-groups:** 0 prompts (45 characters already current); apply stamped all 24 word rows.
