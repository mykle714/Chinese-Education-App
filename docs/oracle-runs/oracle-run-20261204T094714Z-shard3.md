# Oracle run 20261204T094714Z — shard 3/4, zh `--new`

- **Scope:** shard 3/4, zh only, worker role NEW (no `--discoverable` scope).
- **Backup:** `server/backups/det-20261204T094714Z-20261204T094714Z-shard3-4-new.sql.gz`. The `server/backups` copy has since been rotated out by another shard's dump (shared `DET_BACKUP_KEEP=1`). **A copy survives at `/tmp/s34/det-20261204T094714Z-20261204T094714Z-shard3-4-new.sql.gz`.**
- **Batch (25):** 行宫,话中有刺,身轻如燕,金汤力,金丝燕,针刺,银燕,阿房宫,随信,随员,随大流,随带,随意,随时,随机存取,随机应变,随机变数,随笔,随着,随行,随身,随风倒柳,离宫,青马大桥,骨刺
- **Promoted:** 25 of 25.
- **Convergence:** the planner re-run over the batch (`--shard=3/4`) returns 0 prompts across 0 scripts.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin … frequency-score | applied |
| cluster-definitions | 25 updated. 4 CLUSTER REVIEW flags, 1 tiebreak (针刺). No SENSE RENAMED / SENSE SPLIT lines. Multi-sense: 针刺, 银燕, 随意, 随时 |
| long-definitions, longdef-citations | 25/25. The chooser picked the opus draft for 金丝燕, 金汤力 and 随时. Citations stamped (0 prompts) |
| example-sentences | 25/25. The reviewer rejected 3 sentences and all 3 were repaired: 随带 ×2 (随带在身上 / 随带在包装盒里 → 旅客可以随带两瓶酒, 总是随带一本小词典), 随身 (随身听 is a separate compound → 随身物品). Segmentation audits split these mis-glued segments: 发情 (突发情况), 不要 (要不要), 总要, 要人 (需要人), 要有, 脚下 (山脚下), 得很 ×2 |
| classifier | 25 processed. 11 have a classifier |
| breakdown-senses | 25 updated. REVIEW notes: 金/汤/力 in 金汤力 (phonetic loan), 阿/房 in 阿房宫 (place name), 机 in 随机存取 / 随机变数 (“an opportunity” is the closest label for 随机 “random”), 青/马 in 青马大桥 (from the island names Tsing Yi and Ma Wan) |
| breakdown-elaboration | 19 notes and 6 null. 金汤力 is `sound` and 青马大桥 is `origin`. 随信 was rejected as restates_definition and repaired to null |
| superposition-groups | 0 characters to author (all 42 were already current). 25/25 complete |

## §5 checks
- 25/25 of the batch are discoverable, and every column is populated.
- `discoverable_without_level` = 0.
- The reviewed-field guard query returns 0 rows.
- Orphaned breakdown senses corpus-wide: 0.
- Corpus: 36,338/114,701 zh discoverable. This is a moving subset.
- Usage: weekly_all 29.6%, resets 2026-12-07T01:00Z.

## Flags for human review
- **CLUSTER REVIEW:** 4 flags.
- **阿房宫 reading:** corrected to `e1 pang2 gong1`, following the cedict most-popular-reading check.
- **Wrong breakdown gloss on an unclustered character** (recurring): 燕 = “Yan, a vassal state” on 身轻如燕, 金丝燕 and 银燕. It should be swallow; 燕 needs re-clustering.
- **Segmenter:** 要不要 re-segmented to 要不 + 要, which is still wrong. 要不 was tagged “how about (suggestion)”, the closest available sense. 承德 and 西安 split into single characters. It also glues 得很, 要有, 要人, 总要 and similar pairs into single segments; the audits repaired those in this batch.
- No content-policy drops.
