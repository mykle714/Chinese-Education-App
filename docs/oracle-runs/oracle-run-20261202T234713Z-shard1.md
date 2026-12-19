# Oracle run 20261202T234713Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. Role NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261202T234713Z-20261202T234713Z-shard1-new.sql.gz`. It was written successfully. `DET_BACKUP_KEEP=1` means shard 0's 00:17 dump has since pruned it. The surviving pre-image is `det-20261203T001713Z-shard0-refresh.sql.gz`.
- **Usage:**

  | | Session | Weekly |
  |---|---|---|
  | Start | 8% | 75% |
  | End | 16% | 76% |

- **Batch (23):** 柳林县, 柳条边, 柳叶刀, 柳青, 柳莺, 极北柳莺, 横财, 步测, 气鼓鼓, 水珠, 洗衣店, 海南柳莺, 海珠区, 深不可测, 测, 测地线, 测报, 测心术, 测深, 测温枪, 测算, 测试器, 测量
- **§3c drops:** none.
- **Result:** 23 of 23 promoted (dry run, then apply). The planner convergence check over the batch returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Reviewed fields overwritten since run start | 0 |
  | Discoverable rows without a level | 0 |
  | Promoted batch rows missing a required column | 0 |
  | Orphan breakdown senses (corpus-wide) | 0 |

## Review flags
- **Example sentences:**
  - 中 in a 横财 sentence was tagged "middle / center". 中 has no "to win / hit (a prize)" cluster.
  - 一家 was left unsplit, and 广州 was segmented 广/州.
  - Number splits such as 三/十五 and 二/十四 were left as they are.
  - **Segmentation exceptions stored:** 上都, 个人, 才能, 总能, 坏了, 完了, 黄河/边, 分/清楚, 收入/会.
- **Lead gloss:** 深不可测 has a noun-phrase lead gloss ("unfathomable depths"), but its POS is adjective.
- **BREAKDOWN SENSE REVIEW:**
  - Review flags were raised on 极北柳莺 (极), 横财 (横) and 测报 (测).
  - 测心术's 测 was assigned "to conjecture". Every other 测 got "to measure".
- **Classifier:** 10 of 23 words got a measure word:
  - 把: 柳叶刀
  - 只: 柳莺, 极北柳莺, 海南柳莺
  - 笔: 横财
  - 滴/颗: 水珠
  - 家: 洗衣店
  - 条: 测地线
  - 把/个: 测温枪
  - 个/台: 测试器
- **Breakdown-elaboration:**
  - 12 notes were drafted. 11 were accepted.
  - 横财 was rejected for `invented_imagery`: the draft read 横 as a spatial "crosswise". It was repaired to "“Unexpected money”: wealth that lands out of the blue or by unfair means, not earned by work." (93 chars).
  - 海珠区 got an origin note (Haizhu Rock in the Pearl River).
  - 10 words have no note by design.
- **Superposition:** all 39 characters were already current, so there were 0 prompts. The apply run stamped the rows.
- **Carry-over blocks:** 皇恩 (id 76443) and 偏偏 (id 9041) are still not ready on breakdown-senses. Both have odd ids, but they wait on clusters for 皇 and 偏 from shard 0.
- **Process slip:** while building the verify SQL, `/tmp/oracle02_verify.sql` (another worker's scratch file) was briefly rewritten in place with `sed -i`. It was restored immediately to its original timestamp.
