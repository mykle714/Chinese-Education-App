# Oracle run 20261203T204715Z — shard 3/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=3/4`.
- **Backup:** `server/backups/det-20261203T204715Z-shard3-new.sql.gz`. ⚠ This file is **no longer on disk**: a parallel shard's later dump rotated it out (`DET_BACKUP_KEEP=1` is shared across shards). The newest det dump left is `det-20261203T211711Z-…-shard1-4-new.sql.gz`, which was taken mid-round, before this batch's promotion.
- **Batch (25):** 下鼻甲, 中彩, 仙人, 仙人球, 仙台, 仙女座, 仙女星系, 仙子, 仙居县, 仙方, 仙界, 送死, 送礼, 送行, 送养, 进展, 游园会, 运送, 选送, 鸡冠, 养生送死, 香山公园, 马英九, 麦盖提县, 龙生九子
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) since run start | 0 |
| discoverable_without_level | 0 |
| Breakdown-sense drift (corpus-wide) | 0 |
| Corpus after | 35,048 discoverable of 114,701 zh (a moving subset; see CLAUDE.md) |
| Usage at end | weekly_all 15% (resets 2026-12-07T01:00Z) |

## Promoted (id · level)
下鼻甲 2079 L6 · 中彩 3515 L5 · 仙人 6215 L5 · 仙人球 6219 L6 · 仙台 6223 L6 · 仙女座 6227 L6 · 仙女星系 6231 L6 · 仙子 6235 L5 · 仙居县 6239 L6 · 仙方 6243 L6 · 仙界 6251 L6 · 送死 106383 L5 · 送礼 106387 L4 · 送行 106395 L5 · 送养 106403 L6 · 进展 107163 L5 · 游园会 107327 L5 · 运送 107455 L5 · 选送 108175 L6 · 鸡冠 115263 L6 · 养生送死 118859 L6 · 香山公园 119235 L6 · 马英九 119595 L6 · 麦盖提县 122403 L6 · 龙生九子 123843 L6

## Steps
| Step | Outcome |
|---|---|
| Manifest pre-steps (pinyin, breakdown, definitions, POS, word-forms) | 25/25 |
| hsk-level, frequency-score | 25/25 |
| cluster-definitions | 25/25. 龙生九子's short gloss was over 20 chars and was rejected; "nine dragon sons" was accepted on retry. 龙生九子's cluster prompt was wiped once by an `ex.sh` re-export and recovered by re-running apply |
| long-definitions + citations | 25/25. Citations had 0 prompts; applied to stamp |
| example-sentences | 25/25, 75 sentences. The reviewer rejected 送养 s1; the retry ("…只好把小狗送养给朋友") was accepted. Audit splits: 不通, 我去, 得很, 台北市, 真是, 千年, 小女, 和好, 吃的, 半小时, 想见, 什么的 |
| classifier | 25 answered. Five have a classifier: 仙人 位, 仙子 位, 仙人球 盆·棵, 仙方 剂, 游园会 场·次. The generic 个 was deliberately not given to 下鼻甲 or 鸡冠 |
| breakdown-senses | 24 prompted, 24 updated (仙人 needed no prompt). No character was omitted. Review notes: 中 (zhòng "hit" is not among its candidates), the transliterated characters in 仙台/马英九/麦盖提县, and 送 in 送死/养生送死 |
| breakdown-elaboration | 11 notes, 14 null. The validator rejected 中彩 (sense_correction); it was repaired and the repair accepted. It also rejected 仙人球 (folk_etymology), which was repaired to null. Origin: 仙居县, 龙生九子. Sound: 麦盖提县 |
| superposition-groups | 2 characters authored (仙 = 亻+山; 彩 = 爫+木+彡) |

## Flags for human review
- 中彩 / 中: the cluster candidates for 中 have no zhòng "to hit" sense, so the breakdown points at "middle / center". The character's clusters are missing that sense.
- 仙居县 origin note: the Song-dynasty renaming (1007, 宋真宗) is stated as fact. It is from my own knowledge and the validator accepted it, but it is worth a human check.
