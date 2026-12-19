# Oracle run 20261207T1647Z — shard 3/4 (zh, NEW worker)

- **Scope:** zh `--new`, shard 3/4, one round. Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Guardrail that ended the run:** §6c convergence. The planner re-run over the batch returned **0 prompts across 0 scripts**.
- **Backup:** `det-20261207T164712Z-20261207T1647Z-shard3-new.sql.gz`. The copy in `server/backups/` was pruned by shard 0's 17:02 backup (KEEP=1 is shared across shards). A surviving copy is at `/tmp/s34/det-20261207T164712Z-20261207T1647Z-shard3-new.sql.gz`.
- **Batch (24 of 25 planned):** 赫罗图, 赫赫有名, 追怀, 遗缺, 金峰, 银奖, 锅台, 锅底, 长舌妇, 开怀, 开奖, 开革, 关怀备至, 离峰, 雷峰塔, 革出, 革吉县, 革命性, 革制品, 预示, 领奖, 高峰会议, 鱼峰区, 点染
- **Content-policy drop:** 双峰 (explicit-sexual sense). It was added to `server/scripts/backfill/shared/oracle-excluded-words.json` and logged in `server/logs/oracle-concerns.md`.
- **Result:** promoted **24 / 24** (0 not ready). Levels: 银奖, 锅底, 开奖, 领奖 4; 赫赫有名, 锅台, 长舌妇, 开怀, 关怀备至, 离峰, 革命性, 革制品, 预示, 高峰会议 5; the other 10 are 6.
- **Verification (§5):** batch rows discoverable = 24. Discoverable zh rows without a level 1–6 = 0. Validations created since round start = 0.
- **Corpus discoverable (zh):** 42,730 / 114,701 (was 42,656). This is a moving subset, because the backfill is still running.
- **Usage at close:** `weekly_all` 16%.

## Review lines (need a human look)
- **CLUSTER REVIEW:**
  - 开怀 (id 112483): a verb-object form whose glosses are adverbial, so it was tagged both.
  - 锅底: split into "hotpot broth" (frequency 4, leads) and "bottom of a pot" (frequency 3).
- **SHORT GLOSS REVIEW:** 鱼峰区, 点染.
- **Long definition:** the 开革 draft was rejected for register commentary and rewritten; the chooser picked `opus`.
- **Breakdown senses:** these characters are used for sound or as names, so each got a best-guess cluster plus a review note:
  - 赫罗图 罗
  - 革吉县 吉
  - 雷峰塔 雷
  - Also flagged: 革命性 命 ("order / command"; no "mandate" cluster), 点染 点.
- **Det gap:** 命 has no "mandate" sense.
- **Breakdown-elab repair:** the 雷峰塔 note was flagged `wrong_literal_translation` and `folk_etymology` (雷 is the hill's name, not "thunder"). It was repaired to no note ("Repaired by Opus: 1").

## Example sentences
- 3 per word, all 24 rows written.
- 银奖 sentence 1 was rejected and replaced with 这次比赛他得了【银奖】，离金奖只差一分。
- Seg-audit splits: 都会 (追怀), 有人 (遗缺), 湖边 (雷峰塔), 时代 (遗缺), 得了 (银奖). 4 tokens stored on 4 of 69 audited sentences.

## Other steps
- **Classifier:** unblocked once POS landed. 24 rows; 6 got a classifier: 赫罗图 张, 银奖 枚, 长舌妇 个, 雷峰塔 座, 革制品 件, 高峰会议 次/届. The other 18 have none.
- **Breakdown senses:** 24 updated. Breakdown elaboration produced 11 notes:
  - image: 赫赫有名, 遗缺, 锅台, 长舌妇, 开怀, 开革, 革出, 高峰会议, 点染
  - sound: 赫罗图, 革吉县
  - The other 13 have no note.
- **Superposition:** 0 prompts; apply stamped 24/24.
- **Longdef-citations:** 0 prompts; apply was run.
- **Drift:**
  - sentenceSenseOrphan went from 116 to 66 corpus-wide. That scope belongs to the other worker; no reconcile was run here.
  - breakdownSenseOrphan stayed at 0.
