# Oracle run 20261207T1747Z — shard 3/4 (zh, NEW worker)

- **Scope:** zh `--new`, shard 3/4, one round. Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Guardrail that ended the run:** §6c convergence. The planner re-run over the batch returned **0 prompts across 0 scripts**.
- **Backup:** `det-20261207T174715Z-20261207T1747Z-shard3-new.sql.gz`. The copy in `server/backups/` was pruned by a later shard's backup (KEEP=1 is shared across shards). A surviving copy is at `/tmp/s34/det-20261207T174715Z-20261207T1747Z-shard3-new.sql.gz`.
- **Batch (25):** 一唱一和, 三毛猫, 上限, 下限, 中餐, 主唱, 假唱, 停下来, 停息, 停机, 停止, 停用, 停站, 停车位, 停车站, 停飞, 伤停补时, 出版商, 分餐, 原唱, 吸猫, 唱, 唱名, 唱曲, 唱盘
- **Content-policy drops:** none.
- **Result:** promoted **25 / 25** (0 not ready). Levels:
  - 2: 中餐, 唱
  - 3: 停下来
  - 4: 停止, 停车位, 停车站
  - 5: 上限, 下限, 主唱, 停机, 停用, 停站, 出版商, 唱曲
  - 6: the other 11
- **Verification (§5):** batch rows discoverable and complete = 25. Discoverable zh rows without a level 1–6 = 0. Validations touched since round start = 0. Breakdown-sense orphan drift = 0.
- **Corpus discoverable (zh):** 42,805 / 114,701 (was 42,730). This is a moving subset, because the backfill is still running.
- **Usage at close:** `weekly_all` 17%.

## Review lines (need a human look)
- **CLUSTER REVIEW:** 三毛猫, 中餐 ("lunch" sense), 唱.
- **SENSE SPLIT:** 唱, "to chant; to call out loudly". The suggested repair is `reconcile-sentence-senses.js --segments=唱`.
- **SHORT GLOSS REVIEW:** 原唱.
- **Long definition:** the reviewer rejected the 中餐 "lunch" draft. The retry won at the adjudicator.
- **Breakdown senses:** 24 updated. These got a best-guess sense plus a review note:
  - 一唱一和 和: "to join in singing"
  - 三毛猫 毛
  - 伤停补时 停
  - 吸猫 吸 (figurative)
  - 唱盘 盘: "plate / dish / tray" (the platter)

## Example sentences
- 3 per word, all 25 rows written.
- Seg-audit splits: 家的, 十分, 有的, 他人, 出了事, 才能, 一点, 得很, 有空, 我去.
- Tagger: 一家 in the 出版商 sentence had no fitting candidate, so its sense was omitted. 下 in 下大雨 was tagged "down / below / downward". Both are closest-fit choices.

## Other steps
- **Classifier:** 25 rows. 9 got a classifier:
  - 三毛猫 只
  - 中餐 顿
  - 主唱 位/个
  - 停站 个
  - 停车位 个
  - 停车站 个
  - 出版商 家
  - 唱曲 首/支
  - 唱盘 个/张
- **Breakdown elaboration:** 11 image notes, all accepted by the validator: 一唱一和, 三毛猫, 中餐, 假唱, 停飞, 伤停补时, 出版商, 分餐, 吸猫, 唱名, 唱盘. The other 13 have no note.
- **Superposition:** 0 prompts; apply stamped 24/24.
- **Drift:**
  - The planner's sentenceSenseOrphan count is now 17; the previous round read 66. That scope belongs to the refresh worker.
  - breakdownSenseOrphan is 0.
