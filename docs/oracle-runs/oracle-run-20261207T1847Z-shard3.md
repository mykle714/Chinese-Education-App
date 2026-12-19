# Oracle run 20261207T1847Z — shard 3/4 (zh, NEW worker)

- **Scope:** zh `--new`, shard 3/4, one round. Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Guardrail that ended the run:** §6c convergence. The planner re-run over the batch returned **0 prompts across 0 scripts**.
- **Backup:** `det-20261207T184715Z-20261207T1847Z-shard3-new.sql.gz`. The copy in `server/backups/` was pruned by a later shard's backup (KEEP=1 is shared across shards). A surviving copy is at `/tmp/s34/det-20261207T184715Z-20261207T1847Z-shard3-new.sql.gz`.
- **Batch (25):** 唱红脸, 唱词, 唱头, 夜猫子, 大湾区, 大限到来, 宽限期, 小猫, 局限, 底限, 待用餐, 快餐店, 有限元法, 有限集, 木版画, 极限运动, 权限, 歌唱家, 沙湾, 波斯湾, 海湾国家, 消消停停, 港湾, 演唱会, 激光唱片
- **Content-policy drops:** none.
- **Result:** promoted **25 / 25** (0 not ready). Levels:
  - 2: 小猫
  - 3: 快餐店, 演唱会
  - 4: 夜猫子, 极限运动, 歌唱家
  - 5: 唱词, 大湾区, 宽限期, 局限, 底限, 权限, 波斯湾, 港湾, 激光唱片
  - 6: the other 10
- **Verification (§5):** batch rows discoverable and complete = 25. Discoverable zh rows without a level 1–6 = 0. Validations touched since round start = 0. Breakdown-sense orphan drift = 0.
- **Corpus discoverable (zh):** 42,855 / 114,701 (was 42,805). This is a moving subset, because the backfill is still running and parallel workers also promote.
- **Usage at close:** `weekly_all` 18%.

## Review lines (need a human look)
- **CLUSTER REVIEW:**
  - 唱红脸: the theatrical "hero role" gloss is merged into the "good cop" sense.
  - 权限: the computing sense ("permissions") and the general one ("scope of authority") are kept together.
  - 夜猫子: split into "night owl (person)" (score 4) and the literal "owl (bird)" (score 2).
  - 沙湾: split into the Sichuan district and the Xinjiang county, both score 2.
- **SENSE SPLIT / SENSE RENAMED:** none.
- **Breakdown senses:** 25 updated. These got a best-guess sense plus a review note:
  - 唱头 头: "head"
  - 大限到来 大: "big / large"
  - 待用餐 待: "to wait"
  - 有限元法 元: "constituent part"
  - 有限集 集: "collected works". This is a det gap: 集 has no mathematical "set" sense.
  - 极限运动 运: "to transport / move"
  - 波斯湾 波: "wave / surge". This is a det gap: 波 has no phonetic sense.
  - 海湾国家 家: "home / family"

## Example sentences
- 3 per word, all 25 rows written.
- Seg-audit splits: 天才, 一家, 要有, 都会, 完了, 真是, 中用, 地下.
- 快餐店's 一家 was re-split through its seg-audit rather than given an invented sense.
- 沙湾's place-name splits (四|川, 乐|山, 新|疆, 深|圳) were left as they are; they are harmless.

## Other steps
- **Long definitions:** all 25 written. The 夜猫子 retry was adjudicated.
- **Citations:** all 25 were "nothing to translate".
- **Classifier:** 25 rows. 13 got a classifier:
  - 唱词 段/句
  - 唱头 个
  - 夜猫子 个/只
  - 小猫 只
  - 待用餐 份
  - 快餐店 家
  - 木版画 幅/张
  - 极限运动 项/种
  - 歌唱家 位/名
  - 海湾国家 个
  - 港湾 个
  - 演唱会 场
  - 激光唱片 张
- **Breakdown elaboration:** 12 notes, all accepted by the validator.
  - 唱红脸 is an origin note.
  - 波斯湾 is a sound note.
  - The rest are image notes: 唱头, 夜猫子, 大限到来, 宽限期, 待用餐, 有限元法, 木版画, 权限, 消消停停, 激光唱片.
  - The other 13 have no note.
- **Superposition:** 0 prompts; apply stamped 25/25.
- **Drift:** breakdownSenseOrphan is 0. sentenceSenseOrphan was not re-read this round; the previous round read 17. That scope belongs to the refresh worker.
