# Oracle run 20261204T024710Z — shard 3/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable` scope worked), `--shard=3/4`.
- **Backup:** `server/backups/det-20261204T024710Z-shard3-new.sql.gz`. ⚠ It was **rotated out** by shard 1's 03:17Z dump (`DET_BACKUP_KEEP=1` is shared across shards). No /tmp copy survives for this round.
- **Batch (25):** 谈谈, 口才, 名将, 善待, 器具, 女将, 将伯, 将士, 将心比心, 将牌, 将军, 将近, 专业人才, 专题报导, 小道具, 少将, 工具, 工具机, 干才, 待命, 待会儿, 待见, 急不可待, 性质命题, 才分
- **§3c drops:** none.
- **Ended by:** §6c convergence, apart from one structural residual. The planner re-run over the batch reports only `backfill-breakdown-senses --words=谈谈`, which exports 0 prompts because 谈 has no `definitionClusters`. One round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | Structural residual only (谈谈 breakdown-senses, emits no prompt) |
| Promotion | 24/25 promoted; 谈谈 is not ready (backfill-breakdown-senses) |
| Batch incomplete (nulls / not discoverable) | 0 |
| validations rows touched since run start | 0 |
| discoverable_without_level | 0 |
| Breakdown-sense orphans | 0 |
| Corpus after | 35,644 / 114,701 discoverable zh (a moving subset; see CLAUDE.md) |
| Usage at end | seven_day 22% (resets 2026-12-07); five_hour not reported |

## Promoted (id · level)
口才 18639 L5 · 名将 20127 L6 · 善待 22315 L5 · 器具 23231 L5 · 女将 29695 L6 · 将伯 33683 L6 · 将士 33691 L6 · 将心比心 33695 L6 · 将牌 33703 L6 · 将军 33707 L5 · 将近 33711 L5 · 专业人才 33759 L5 · 专题报导 33803 L6 · 小道具 34539 L6 · 少将 34643 L6 · 工具 36139 L3 · 工具机 36143 L6 · 干才 37775 L6 · 待命 39627 L6 · 待会儿 39635 L3 · 待见 39643 L6 · 急不可待 41179 L6 · 性质命题 41327 L6 · 才分 44163 L6

## Steps
| Step | Outcome |
|---|---|
| example-sentences | Complete. 将伯 needed retries on all three sentences (将伯之助 / 将伯之呼). 将军's checkmate sentence was authored separately. |
| breakdown-senses | 22 rows tagged; 谈谈 skipped (谈 has no clusters). Review notes: 少将 少, 待见 见, 性质命题 命, 才分 分, 将伯 伯, 专题报导 导, 小道具 道 |
| breakdown-elaboration | All 24 elaborated. The validator rejected two, and both repairs were accepted: 将心比心 ("Take heart" was misleading) and 待会儿 (restated the definition; repaired to null) |
| superposition-groups | 待 (1 prompt, 1 updated) |
| classifier | 24 answered, 13 got a classifier |

## Flags for human review
- **将伯:** weak headword. It is an archaic bound form, and all three example sentences had to be rewritten.
- **干才:** thin glosses in the source.
- **将 / 待 unclustered:** their breakdown glosses resolve to the first raw cedict sense, "(Chinese chess) general" and "about to", which is wrong in most compounds.
- **小道具:** the breakdown note contains Chinese characters (道具).
- **Segmentation:** 一个人 was re-split as 一 + 个人 and tagged "individual".
- **将军:** the A1.5 popular-reading check was applied.
- **谈谈:** blocked until 谈 itself is clustered (4th round in a row).
- **DEFECT (shared backup rotation):** this run's det backup was rotated out by another shard. This is the 15th round in a row.
