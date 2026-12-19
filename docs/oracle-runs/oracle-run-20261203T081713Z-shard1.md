# Oracle run 20261203T081713Z — shard 1/4 (zh, --new)

- **Scope:** zh `--new`, shard 1/4, one round. The worker role was NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T081713Z-shard1-4-new.sql.gz` was taken at the start of the round. It has since been rotated out by `backup-det.sh` (`DET_BACKUP_KEEP=1`) when shard 3/4's backup at 08:47 was taken.
- **Usage at end:** `weekly_all` 2%, and `weekly_scoped` 0%.
- **Batch (25):** 滑落, 滑行道, 滑雪场, 滑雪运动, 红利股票, 纸婚, 翻作, 翻斗卡车, 翻然, 翻看, 翻红, 翻脸, 翻身, 翻造, 翻开, 股, 股利, 股息, 股本, 股东大会, 股票指数, 股骨, 花式滑冰, 重婚, 隐婚
- **§3c drops:** none.
- **Scripts run (planner order):**
  - Early steps:
    - the early manifest steps
    - parts-of-speech
    - word-forms
    - hsk
    - process-definitions
    - frequency-score
    - cluster-definitions
  - long-definitions (25): the adjudicator chose opus on 2 retries.
  - longdef-citations: 0 prompts; apply stamped the rows.
  - example-sentences (25)
  - classifier (25): 8 got a classifier, 17 none.
  - breakdown-senses (24)
  - breakdown-elaboration (24)
  - superposition-groups: 0 prompts; apply stamped 24 of 24.
- **Result:** 25 of 25 promoted (dry run, then apply).
- **Convergence:** the planner re-run over the batch (`--shard=1/4`) returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Batch rows missing POS, long definition, example sentences, frequency score, difficulty, or breakdown (multi-char) | 0 of 25 |
  | Validations touching batch rows since run start | 0 |
  | Discoverable rows without a level (corpus-wide) | 0 |
  | Em dashes in batch long definitions | 0 |
  | Cross-row drift lines from the planner | none printed |

## Review flags
- **Example sentences:**
  - The reviewer rejected two sentences, and both rewrites were accepted:
    - 翻作 s1 became 能不能给这个曲子【翻作】一段中文歌词？
    - 翻身 s2 became 宝宝几个月大会自己【翻身】？
  - Segment audits split these segments: 一周, 的话, 年前, 都会 (×2), 地上, 一打, 开门, 本相 and 大会.
  - The segmenter fused 成了 in the 滑雪运动 sentence ("later became a coach"), and neither 成了 candidate sense ("that will do!" / "to be done") fits. I tagged it "to be done". The audit should have split it.
- ⚠ **Breakdown sense review:**
  - 翻斗卡车 斗: the in-word sense is dou3 "hopper/bucket". There is no such candidate, so "to fight / struggle" is stored.
  - 翻作 翻: the in-word sense is "to adapt"; "to translate" is the closest candidate.
- **Breakdown elaboration:** 14 notes were drafted.
  - The validator rejected 股东大会 because the "hosts sat on the east" story is disputed, and the repair is null.
  - 13 notes stand: 滑行道, 红利股票, 纸婚 (origin), 翻作, 翻斗卡车, 翻然, 翻看, 翻红, 翻脸, 翻身, 翻开, 花式滑冰, 重婚.
- **股 now has clusters.** This round's 股 row was enriched, so later 股-compounds should get "stock / share" in place of the "thigh" fallback that the previous shard report flagged for 港股 and 招股书. Those two rows were not re-run.
