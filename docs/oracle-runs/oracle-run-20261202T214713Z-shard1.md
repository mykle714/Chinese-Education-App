# Oracle run 20261202T214713Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. The worker was role NEW, so the discoverable scope was skipped.
- **Backup:** `server/backups/det-20261202T214713Z-20261202T214713Z-shard1-new.sql.gz`. It was written successfully. `backup-det.sh` keeps only one dump (`DET_BACKUP_KEEP=1`), so shard 0's 22:17 refresh dump has since pruned it. The surviving pre-image is `det-20261202T221712Z-shard0-refresh.sql.gz`.
- **Usage:** session 60% → 64%, weekly 73% → 74%.
- **Batch (23):** 封条, 封杀, 封河期, 封港, 封网, 封装, 封里, 封路, 封开县, 封顶, 专营店, 专卖店, 小吃店, 小店区, 小发财, 小鼓, 店主, 店员, 店家, 店长, 张店区, 弹珠机, 快测
- **§3c drops:** none.
- **Result:** 23 of 23 promoted (dry run and apply). The planner convergence check over the batch returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Validations created since the round started | 0 |
  | Discoverable rows without a level | 0 |
  | Promoted batch rows missing a required column | 0 |
  | Batch rows now discoverable | 23 |
- **Orphan breakdown senses:** not measured this round. I ran `oracle-plan.js --shard=1/2 --discoverable --limit=1` once to get the count, which this worker's role forbids. It is read-only and its output was discarded. No `--discoverable` work was done.

## Review flags
- **CLUSTER REVIEW:**
  - 封杀 (id 33607): modern use is mostly "ban".
  - 封装 (id 33625): the technical noun use.
  - 小发财 (id 34405): Taiwan colloquial only.
- **SHORT GLOSS REVIEW:**
  - 封网 (id 33621): "to lock a network".
  - 封顶 (id 33639): "to cap" and "to peak".
- **Long definitions:** the reviewer rejected 封开县 ("old ancient sites") and 店家 (register commentary). The adjudicator picked the retry for both.
- **Example sentences:** 封路#0 (山上的路都封路了) was rejected as redundant and rewritten to 下大雪了，山上都【封路】了。
- **Segmentation exceptions stored:** 得很, 吃的, 奶奶的, 有的, 上都, 家的.
- **Segmenter limit:** the segmenter split two place names into single characters. An audit can only split segments, not merge them, so this could not be fixed.
  - 太原 → 太 + 原. Tagged 太 "highest / greatest" and 原 "level open ground (plain)".
  - 淄博 → 淄 + 博.
- **BREAKDOWN SENSE REVIEW:**
  - 小发财 发: a Taiwan nickname, from 发财 "get rich".
  - 店家 家: tagged with the business-unit sense.
  - 张店区 张: the place name is phonetic.
  - Senses picked with a note but no review line:
    - 封开县 and 小店区: place names.
    - 封里: 封 means book cover. 封 still has no "cover" cluster, as reported in the 204712Z run.
- **Breakdown-elaboration:**
  - 7 notes were drafted. 6 were accepted.
  - The 封杀 draft ("shut someone in") was rejected as a factual error and repaired to "seal off … killed off: banned or blocked".
  - 16 words have no note by design.
- **Classifier:** 11 of 23 words got a measure word.
- **Superposition:** all 33 characters were already current, so there were 0 prompts. The apply run stamped 23 of 23.
- **Carry-over blocks (not in this batch):** 皇恩 and 偏偏 remain blocked on breakdown-senses until shard 0 clusters 皇 and 偏.
