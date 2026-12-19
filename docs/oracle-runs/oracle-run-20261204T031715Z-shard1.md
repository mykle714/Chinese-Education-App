# Oracle run 20261204T031715Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable` scope worked), `--shard=1/4`.
- **Backup:** `server/backups/det-20261204T031717Z-20261204T031715Z-shard1-4-new.sql.gz`. ⚠ It was **rotated out** by shard 3's 03:47Z dump (`DET_BACKUP_KEEP=1` is shared across shards).
- **Batch (25):** 鼻孔朝天, 鼻息肉, 鼻毛, 鼻酸, 上将军, 中将, 主题乐园, 五虎将, 人才, 人尽其才, 偏将, 全才, 具名, 具结, 具体化, 具体说明, 准将, 出题, 博学多才, 吉莫, 命题, 大将, 大道具, 天才, 奇才
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch reports 0 prompts across 0 scripts. One round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted |
| Batch incomplete (nulls / not discoverable) | 0 |
| validations rows touched since run start | 0 |
| discoverable_without_level | 0 |
| Breakdown-sense orphans | 0 |
| Corpus after | 35,694 / 114,701 discoverable zh (a moving subset; see CLAUDE.md) |
| Usage at end | weekly_all 23% (resets 2026-12-07); five_hour not reported |

## Promoted (id · level)
上将军 1637 L6 · 中将 3477 L6 · 主题乐园 4021 L4 · 五虎将 5081 L6 · 人才 5765 L5 · 人尽其才 5865 L6 · 偏将 9057 L6 · 全才 11281 L6 · 具名 12189 L6 · 具结 12193 L6 · 具体化 12197 L5 · 具体说明 12201 L5 · 准将 12769 L6 · 出题 13257 L5 · 博学多才 17177 L6 · 吉莫 19821 L6 · 命题 21053 L6 · 大将 27741 L6 · 大道具 28305 L6 · 天才 28597 L5 · 奇才 29253 L6 · 鼻孔朝天 123561 L6 · 鼻息肉 123565 L6 · 鼻毛 123569 L5 · 鼻酸 123589 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … longdef-citations | Complete. 鼻息肉 (123565) display pronunciation fixed to `bí xī ròu`. |
| long-definitions | The reviewer rejected 五虎将 (too_long) and 吉莫 (comments_on_register). The adjudicator picked the opus retry for both. |
| example-sentences | Complete, 25/25. 偏将 sentence 3 was rewritten to 这位偏将带着一千名士兵出发了。 because splitting 从小 had left a garbage segment 人从. Segmentation audits re-split 十五, 真是, 人们, 才能 ×3, 都会, 较好, 有了, 得了. One labeling fix: 开 was first labeled with another segment's sense. |
| classifier | 25 answered, 15 got a classifier |
| breakdown-senses | 22 rows tagged. Review notes: 吉莫 吉, 大道具 道, 鼻息肉 息 (none of their candidate senses fit). |
| breakdown-elaboration | 14 notes, 11 null. The validator rejected 准将 ("below the general ranks" was a factual error); the repair "the lowest general rank" was accepted. 吉莫 was given no note because its origin is unclear. |
| superposition-groups | 莫 (1 prompt, 1 updated) |

## Flags for human review
- **CLUSTER REVIEW:** 中将 (3477), 全才 (11281), 具结 (12193), 出题 (13257), 天才 (28597), 鼻酸 (123589).
- **SHORT GLOSS REVIEW:** 五虎将, 出题, 吉莫, 大道具, 人尽其才, 具结, 博学多才, 命题.
- **吉莫:** weak headword. It is an obscure leather name of unclear origin.
- **鼻息肉:** 息 has no "growth" sense in its clusters, so the breakdown gloss shows "breath".
- **将 unclustered:** the breakdown gloss "(Chinese chess) general" shows on 上将军, 中将, 五虎将, 偏将, 准将 and 大将 (the same issue as in shard 3's batch).
