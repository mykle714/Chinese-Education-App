# Oracle run 20261203T224741Z — shard 3/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=3/4`.
- **Backup:** `server/backups/det-20261203T224741Z-20261203T224741Z-shard3-new.sql.gz`. ⚠ This file is **no longer on disk**: shard 1's 23:17Z dump rotated it out (`DET_BACKUP_KEEP=1` is shared across shards). The only det dump left is `det-20261203T231712Z-20261203T231710Z-shard1-4-new.sql.gz`, which was taken mid-round.
- **Batch (25):** 念念有词, 念书, 念旧, 意念, 成仙, 打谷, 排错, 旋, 旋流, 旋转台, 旋转极, 旋里, 旋风, 景谷, 曼, 曼哈顿区, 曼德拉, 曼波鱼, 曼谷, 李先念, 歌迷, 正念, 武仙座, 水彩画, 油旋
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
| Breakdown-sense drift | 0 corpus-wide |
| Corpus after | 35,248 discoverable of 114,701 zh (a moving subset; see CLAUDE.md) |
| Usage at end | weekly_all 18% (resets 2026-12-07T01:00Z); five_hour no window open |

## Promoted (id · level)
念书 40987 L3 · 念念有词 40983 L6 · 念旧 40991 L5 · 意念 42303 L5 · 成仙 43395 L6 · 打谷 44459 L6 · 排错 47267 L5 · 旋 51995 L5 · 旋流 52007 L6 · 旋转台 52023 L5 · 旋转极 52027 L6 · 旋里 52035 L6 · 旋风 52039 L5 · 景谷 53371 L6 · 曼 54071 L6 · 曼哈顿区 54075 L6 · 曼德拉 54083 L6 · 曼波鱼 54087 L6 · 曼谷 54095 L5 · 李先念 55451 L6 · 歌迷 59695 L4 · 正念 59943 L5 · 武仙座 60143 L6 · 水彩画 61775 L4 · 油旋 63047 L6

## Steps
| Step | Outcome |
|---|---|
| Manifest pre-steps, POS, process-definitions-array, word-forms, HSK, frequency-score, cluster-definitions | 25/25 |
| short-gloss | Done for the over-20-char leads. 排错 → "to misarrange" and 念旧 → "loyal to old friends" are worth a look; the rest are proper nouns (成仙, 景谷, 曼哈顿区, 曼德拉, 曼波鱼, 曼谷, 李先念, 正念, 武仙座, 油旋) |
| long-definitions + citations | 25/25 |
| example-sentences | 25/25. The reviewer rejected 念旧 s1 and 旋里 s2, and both retries were accepted. 排错 s3 was regenerated to carry the "erratum" sense. Segmentation splits flagged: 现在 in 出现在, 帝都 in 皇帝都, 空中 in 天空中, 成了 in 形成了, 在教 in 在教员工, 要有 in 只要有, 吃的 in 好吃的, 过人 in 见过人, 下流 in 往下流, 后附 in 最后附 |
| classifier | 旋流 股, 旋转台 个, 旋风 阵/股, 曼波鱼 条, 歌迷 个/位, 水彩画 幅/张, 油旋 个. The rest have none |
| breakdown-senses | 25/25. No character was omitted. Review notes: the transliterated characters in 曼哈顿区, 曼德拉, 曼波鱼, 曼谷, 景谷 and 李先念; 旋 in 旋里 and 油旋 |
| breakdown-elaboration | 12 notes, 11 null. Origin: 念念有词, 正念. Sound: 曼哈顿区, 曼德拉, 曼波鱼, 曼谷. Image: 打谷, 排错, 旋里, 歌迷, 武仙座, 油旋 |
| superposition-groups | Answered; the batch converged |

## Flags for human review
- **⚠ Cluster review:**
  - 旋转台: carousel and platform were split.
  - 正念: the modern sense (mindfulness) and the Buddhist sense were kept together.
  - 旋: the noun sense (circle/loop) is bound.
  - 曼 and 排错 got reviewNotes.
- **Breakdown gap, 谷:** its only gloss is "corn" (the 穀 merge), so 曼谷, 景谷 and 打谷 have no fitting sense. "Valley" or a phonetic sense is missing.
- **Breakdown gap, 旋里:** 旋 has no literary "to return" cluster, so "to revolve / spin" was picked with a reviewNote.
- **Segmenter gaps:** 云南, 济南 and 曼妙 come out split into single characters in example sentences.
- **DEFECT (shared backup rotation):** this run's det backup was rotated out by another shard (see the top of this report).
