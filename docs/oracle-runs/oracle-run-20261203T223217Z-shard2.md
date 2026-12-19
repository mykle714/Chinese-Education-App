# Oracle run 20261203T223217Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so no `--discoverable` run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261203T223217Z-20261203T223217Z-shard2-4.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 岛盖部, 工业园区, 布展, 后花园, 后送, 战犯, 拉盖尔, 招展, 数九天, 新园, 李绿园, 校园, 树冠, 树状细胞, 沙展, 派送, 滑盖手机, 火冠雀, 犯得着, 犯意, 犯法, 犯罪行为, 犯规, 犯难, 王冠
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 (unchanged) |
| Corpus after | 35,198 discoverable of 114,701 zh. This is a moving subset; see CLAUDE.md |
| Usage | weekly_all 17% (16.8); weekly_scoped 0%; no five_hour window reported |

## Promoted (id · pinyin · level · classifier)
岛盖部 35730 L6 · 工业园区 36186 L5 个 · 布展 36806 L6 · 后花园 39782 L5 个/座 · 后送 39810 L6 · 战犯 43714 L6 名/个 · 拉盖尔 45750 L6 · 招展 46106 L6 · 数九天 50742 L6 · 新园 51422 L6 · 李绿园 55546 L6 · 校园 56830 L3 个 · 树冠 58802 L6 个 · 树状细胞 58826 L6 个/种 · 沙展 62818 L6 名/位/个 · 派送 64322 L5 · 滑盖手机 66862 L5 部/台/个 · 火冠雀 68306 L6 只 · 犯得着 71442 fan4 de zhao2 L6 · 犯意 71446 L6 · 犯法 71450 L5 · 犯罪行为 71462 L5 种/起 · 犯规 71466 L5 · 犯难 71470 L6 · 王冠 72322 L5 顶

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin (A1.5) | 25/25 |
| pre-cluster steps, cluster-definitions | 25/25 |
| long-definitions + citations | 25/25. 沙展 needed a retry and then the adjudicator |
| example-sentences | 25/25. The segmentation audit flagged 多大, 家的, 人们 and 顶上; each was re-segmented and re-tagged. The 枝/头 split was accepted |
| classifier | 25 updated: 11 with a classifier, 14 `[]` |
| breakdown-senses | 25 updated, 0 failed |
| breakdown-elaboration | 9 notes, all accepted by the validator: 岛盖部 (calque of *pars opercularis*), 后送, 拉盖尔 (sound), 招展, 数九天, 树状细胞 (calque of "dendritic"), 沙展 (Cantonese sound loan), 滑盖手机, 火冠雀. The other 16 are null |
| superposition-groups | 0 prompts; applied to stamp all 25 |

## Flags for human review
- ⚠ BREAKDOWN SENSE REVIEW notes on 布展 (布), 拉盖尔 (phonetic), 新园 (toponym), 李绿园 (name), 树状细胞 (细), 沙展 (Cantonese phonetic loan), 火冠雀 (火), 犯得着 (犯, 得), and 犯难 (犯 = "recurrence (of trouble)").
- 犯得着: the source reading is `de5` and is stored neutral (`fan4 de zhao2`).
- 犯规: its clusters could probably be merged.
- 火冠雀: the short gloss needs a review.
- 岛盖部: cedict has the typo "pars perculairs" (should be *pars opercularis*). The definition still shows it.
- Data issue: the misplaced tone mark `hoù` (should be `hòu`) appears in the pronunciation shown in prompts. It affects 2,359 zh rows, 373 of them discoverable. This needs a separate repair of the pinyin column.
