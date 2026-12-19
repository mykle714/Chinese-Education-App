# Oracle run 20261207T1947Z — shard 3/4 (zh, NEW worker)

- **Scope:** zh `--new`, shard 3/4, one round. Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Guardrail that ended the run:** §6c convergence. The planner re-run over the batch returned **0 prompts across 0 scripts**.
- **Backup:** `det-20261207T194713Z-20261207T1947Z-shard3-new.sql.gz`. KEEP=1 is shared across shards, so a later shard's backup may prune the copy in `server/backups/`. A surviving copy is at `/tmp/s34/`.
- **Batch (25):** 无限小, 版图, 版权, 独唱, 环球唱片, 绝版, 胶州湾, 台湾土狗, 莫塔马湾, 藏猫猫, 象限, 猫本, 猫声鸟, 猫门, 猫鼠游戏, 进餐, 野猫, 野餐, 长沙湾, 关停, 阿猫阿狗, 限于, 限流, 限速, 电唱盘
- **Content-policy drops:** none.
- **Result:** promoted **25 / 25** (0 not ready). Levels:
  - 3: 野餐
  - 4: 藏猫猫, 野猫, 限速
  - 5: 版权, 独唱, 猫门, 猫鼠游戏, 电唱盘, 绝版, 进餐, 限于, 限流
  - 6: the other 12
- **Verification (§5):** batch rows discoverable and complete = 25. Discoverable zh rows without a level 1–6 = 0. Validations touched since round start = 0. Breakdown-sense orphan drift = 0.
- **Corpus discoverable (zh):** 42,955 / 114,701 (was 42,855). This is a moving subset, because the backfill is still running and parallel workers also promote.
- **Usage at close:** `weekly_all` 19%.

## Review lines (need a human look)
- **CLUSTER REVIEW:** 藏猫猫, 野猫, 限流 were flagged by the clusterer.
- **SENSE SPLIT / SENSE RENAMED:** none.
- **Breakdown senses:** 25 updated. Transliteration and place-name characters got a best-guess sense plus a review note: 胶州湾 胶, 台湾土狗 台/湾, 莫塔马湾 莫/塔/马, 长沙湾 长/沙, 猫本 本, 象限 象, 猫鼠游戏 游/戏, 环球唱片 环, and 藏猫猫 猫 (the dialect "to hide" sense).
- **Det gap:** 签 has only the 籤 senses (label, bamboo stick, sliver) and no "to sign". Its sense was left out for 签 in "这位歌手刚和环球唱片签了约".

## Example sentences
- 3 per word, all 25 rows written (75 sentences).
- Seg-audit splits: 家养, 上装, 成了, 要看, 家的, 把门.
- Tagger senses left out where no candidate fit: 签 (det gap above) and 有了 ("having"; its candidates are "I've got it!" and "to be pregnant").

## Other steps
- **Long definitions:** all 25 written. The reviewer rejected 进餐 and 猫本 for register commentary; both retries were accepted.
- **Citations:** converged.
- **Classifier:** 25 rows. 9 got a classifier:
  - 独唱 首
  - 台湾土狗 只/条
  - 象限 个
  - 猫声鸟 只
  - 猫门 个/扇
  - 猫鼠游戏 场
  - 野猫 只
  - 野餐 次/顿
  - 电唱盘 台/个
- **Breakdown elaboration:** 13 notes; the other 12 words got no note. The validator accepted 12 of the notes. It rejected 藏猫猫 for an unsupported "cat pun" claim, and the repair removed that claim.
- **Superposition groups:** 0 prompts; apply stamped all 25.
