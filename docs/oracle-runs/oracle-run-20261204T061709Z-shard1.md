# Oracle run 20261204T061709Z — shard 1/4, zh `--new`

- **Scope:** zh only. Worker role NEW, so no `--discoverable` scope was run. `--shard=1/4`.
- **Backup:** `server/backups/det-20261204T061718Z-20261204T061709Z-shard1-4-new.sql.gz`. ⚠ This file has already been **rotated out** by shard 3's 06:47Z dump, because all shards share `DET_BACKUP_KEEP=1`.
- **Batch (25):** 将才, 真才实学, 管待, 约莫, 考古题, 莫不是, 莫内, 莫斯科, 莫耳, 莫言, 藏器待时, 解题, 话题, 通才教育, 道具服, 酒具, 量具, 阳具, 离题, 面具, 题名, 题花, 鬼才信, 不及, 不随意
- **§3c drops:** none. 阳具 is a clinical term and was written clinically.
- **Ended by:** convergence over the 24 promotable rows. The planner re-run still lists one prompt, for 将才, but the script cannot produce that prompt (see "Blocked" below). One round, as instructed.

## Result
| Check | Result |
|---|---|
| Planner re-run over the batch | 1 prompt / 1 script: `backfill-breakdown-senses --words=将才`. The script skips the row without making a prompt, so this does not count as real work. |
| Promotion | 24/25 promoted. **将才 is blocked for the third round in a row.** |
| Promoted rows with null enrichment | 0 |
| Reviewed fields moved (validations) | 0 |
| discoverable_without_level (corpus-wide) | 0 |
| Orphaned breakdown senses (corpus-wide) | 0, unchanged |
| Corpus after | 35,989 / 114,701 discoverable zh. This is a moving subset; see CLAUDE.md. |
| Usage at end | weekly_all 26% (resets 2026-12-07) |

## Promoted (id · level)
不及 2249 L5 · 不随意 2933 L6 · 真才实学 77609 L6 · 管待 82569 L6 · 约莫 83725 L6 · 考古题 87961 L6 · 莫不是 93377 L6 · 莫内 93385 L6 · 莫斯科 93405 L4 · 莫耳 93417 L6 · 莫言 93421 L6 · 藏器待时 95317 L6 · 解题 99265 L5 · 话题 100073 L4 · 通才教育 106721 L6 · 道具服 107657 L6 · 酒具 109129 L6 · 量具 109969 L6 · 阳具 114217 L6 · 离题 115393 L5 · 面具 116869 L5 · 题名 117993 L6 · 题花 118005 L6 · 鬼才信 121117 L6

## Blocked: 将才 (pipeline gap, recurring: rounds 041710Z, 051710Z and 061709Z)
将 and 才 still have no `definitionClusters` because neither has been shipped.

- **The script.** `backfill-breakdown-senses.js` → `tagEntryBreakdown` returns null when no component character has clusters. The row is then `Skipped` and is **not stamped**.
- **The planner and promoter.** They still treat the step as pending.

As a result, shard 1's `--new` planner re-selects 将才 every round, which spends one of its 25 slots each time.

Suggested fix, not applied: pick one of these.
- Stamp the row on the "no clustered component chars" skip.
- Have the manifest's `when` clause for breakdown-senses require at least one clustered component character.

Alternatively, let 将 and 才 rank ahead of their compounds in the `--new` order.

## Steps
| Step | Outcome |
|---|---|
| example-sentences | Done; the last apply reported 0 failed. Segmentation audits re-split these wrongly-glued segments: 小的 (量具), 个人 (约莫), 一二 (莫言), 头上 (题名), 得很 (题花). |
| classifier | 7 updated: 考古题 道 · 道具服 件/套 · 酒具 套/件 · 量具 件/把 · 阳具 根 · 面具 副/个 · 题花 个. The other 17 got none. |
| breakdown-senses | 22 updated, 1 skipped (将才). 科 in 莫斯科 and 耳 in 莫耳 are phonetic, but neither character has a phonetic cluster, so the nearest sense was tagged. 道 in 道具服 has no exact "prop" sense. |
| breakdown-elaboration | 24 drafted; the validator accepted all 13 non-null notes. Sound: 莫内, 莫斯科, 莫耳. Origin: 莫言, 藏器待时. Image: 不及, 不随意, 考古题, 莫不是, 道具服, 阳具, 题花, 鬼才信. The other 11 are null. |
| superposition-groups | 1 prompt (随): 阝 / 𠂇 cross / 月 / 辶. 1 updated. |

## Flags for review
- **CLUSTER REVIEW** 不及: "too late" is its own cluster. 解题: the bookish "explicate" sense is split from "solve".
- **SENSE SPLIT / SENSE RENAMED:** none. **SHORT GLOSS:** none.
- **Missing clusters:** 科 has no transliteration cluster and 耳 has no phonetic "-ol/-r" cluster, so breakdowns of foreign loanwords fall back to a semantic sense.
