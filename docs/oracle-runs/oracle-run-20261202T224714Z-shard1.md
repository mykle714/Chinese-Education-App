# Oracle run 20261202T224714Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. The worker was role NEW, so the discoverable scope was skipped (no `--discoverable` planner call was made this round).
- **Backup:** `server/backups/det-20261202T224717Z-20261202T224714Z-shard1-new.sql.gz`. It was written successfully. `backup-det.sh` keeps only one dump (`DET_BACKUP_KEEP=1`), so shard 0's 23:17 dump has since pruned it. The surviving pre-image is `det-20261202T231712Z-shard0-r2317.sql.gz`.
- **Usage at end:** session 2% (a new window opened mid-round), weekly 75%.
- **Batch (23):** 性偏好, 爱财如命, 投店, 招财, 招财进宝, 推测, 新店, 旗鼓相当, 日本柳莺, 明珠, 春柳剧场, 暗绿柳莺, 书店, 月偏食, 有眼无珠, 板门店, 林柳莺, 柳丁, 柳公权, 柳北区, 柳南区, 柳城县, 柳州市
- **§3c drops:** none. 性偏好 ("sexual preference") is a neutral term, not explicit content.
- **Result:** 23 of 23 promoted (dry run and apply). The planner convergence check over the batch returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Validations created since the round started | 0 |
  | Discoverable rows without a level | 0 |
  | Promoted batch rows missing a required column | 0 |
  | Batch rows now discoverable | 23 |
  | Orphan breakdown senses (corpus-wide) | 0 |

## Review flags
- **SHORT GLOSS REVIEW:** 柳北区 (id 56681), 柳南区 (id 56683), 柳城县 (id 56687), 柳州市 (id 56691). These are place names, so the short gloss is just the romanized name.
- **CLUSTER REVIEW:** 有眼无珠 (id 54637), a note on its part of speech.
- **Example sentences:**
  - The 1953 sentence was first tagged with 一's digit-by-digit sense (yāo). A corrected answer was appended, giving "one (the number)", because years are read yī.
  - 招财 was run separately. Its repair sentence 听说在店门口摆一盆发财树可以【招财】… was accepted.
  - **Segmentation exceptions stored (7):** 个人, 分钱, 小的, 的话, 真是, 都会, 柳州市 (split out of 柳州市区).
- **BREAKDOWN SENSE REVIEW:**
  - 板门店 (id 56143): a place name (Panmunjom), so its character senses are etymological only.
  - 柳丁 (id 56677): 丁 has no clear semantic role.
  - 柳公权 (id 56679): 公 and 权 are given-name characters.
  - 推测 (id 47665): 推 means "to infer" here, but its closest available cluster is "to push". Its note was left without a review line. 推 has no inference sense cluster.
- **Breakdown-elaboration:**
  - 11 notes were drafted.
  - 9 were accepted as drafted.
  - 柳北区 and 柳南区 were rejected (`sense_correction`, because the draft said "柳 here is the Liu River"). They were repaired to "named for the Liu River … north/south bank".
  - 12 words have no note by design: bird names, place and person names, plain compounds.
- **Classifier:** 7 of 23 words got a measure word. 只 went on the three warblers, 颗 on 明珠, 家 on 书店, 次 on 月偏食, and 个/颗 on 柳丁.
- **Superposition:** all 49 characters were already current, so there were 0 prompts. The apply run stamped 23 of 23.
- **Carry-over blocks (not in this batch):** 皇恩 and 偏偏 remain blocked on breakdown-senses until shard 0 clusters 皇 and 偏.
