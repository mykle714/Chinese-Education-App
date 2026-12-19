# Oracle run 20261203T171710Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T171710Z-20261203T171710Z-shard1-4-new.sql.gz` (since rotated out by KEEP=1 when the shard 2/4 backup was taken at 17:32).
- **Batch (25):** 七喜, 七声, 七叶树, 七里香, 下九流, 九三学社, 九二共识, 九十, 九州, 九归, 九华山, 九面体, 九龙城, 人工呼吸, 以下犯上, 传送带, 光发送器, 入园, 冠以, 冠子, 冠海雀, 冠县, 冠军, 动物园, 北海公园
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts (the first re-run surfaced classifier, 21 rows; answered) |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 11% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| frequency-score, cluster-definitions, long-definitions + citations | 25/25 |
| example-sentences | 25/25. The segment audit flagged three tokens to split: 家的 (七喜 #2), 坏了 (光发送器), 二十多 (九龙城) |
| breakdown-senses | 24 updated, plus 1 with no prompt. No character was omitted |
| breakdown-elaboration | 17 notes, 8 null (九十, 九面体, 人工呼吸, 传送带, 光发送器, 冠子, 冠县, 动物园). The reviewer rejected one note: 九三学社 said 3 Sep 1945 was the day the surrender was signed (it was 2 Sep). It was repaired to “named for 3 September 1945, the day China celebrates victory over Japan”, and the repair was accepted |
| superposition-groups | 50 characters, all already current. 0 prompts; apply was run anyway to stamp the rows |
| classifier | 10 with a classifier (七喜 瓶/罐, 七叶树 棵/株, 七里香 棵/株, 九面体 个, 传送带 条, 光发送器 个/台, 冠子 个, 冠海雀 只, 冠军 个/位/名, 动物园 个/座/家), 15 none |

## Flags for human review
- **Segmenter gaps.** These words are missing from the det, so the segmenter split them. An audit can only split segments, never merge them, so these splits remain in the stored sentences:

  | Missing word | Stored split | Sentence |
  |---|---|---|
  | 安徽 | 安 + 徽 (安 forced to “safe / peaceful”) | 九华山 #2 |
  | 果子 | 果 + 子 | 七叶树 #3 |
  | 聊城 | 聊 + 城 | 冠县 #3 |
  | 工人们 | 工 + 人们 | 传送带 #3 |

  Fix: make these words discoverable, or merge them in the segmenter.
- **Breakdown-senses picks with no fitting candidate:**
  - 以下犯上: none of 以's candidates fits;
  - 入园: 园 has no “kindergarten” sense;
  - 冠县: place name;
  - 七声: 声 here means a musical tone.
- **CLUSTER REVIEW:** 冠以, 冠子.
- **Reading:** 九二共识 has toneless pinyin “jiǔ er” (cedict Er4 → should be èr).
- No SENSE SPLIT or SENSE RENAMED lines.
- **Still open from earlier rounds:** the 销 “to melt” `--force` (12:17 batch) and the 大宗 #2 / 宗主国 #2 regenerate path.
