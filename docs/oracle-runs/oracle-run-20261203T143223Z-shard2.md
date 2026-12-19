# Oracle run 20261203T143223Z — shard 2/4 (zh, --new)

- **Scope:** zh `--new`, shard 2/4, one round. The worker role was NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T143223Z-shard2-4.sql.gz` was taken at round start. A parallel shard's `DET_BACKUP_KEEP=1` rotation has since pruned it (only `det-20261203T150213Z-shard0-refresh.sql.gz` remains).
- **Usage:** `weekly_all` was 8% at the start of the round and 9% at the end. The five-hour window was not open.
- **Batch (25):** 多孔动物, 子目录, 孔, 孔夫子, 孔武, 孔圣人, 孔门, 孔雀女, 安顿, 工读学校, 巴录, 平面设计, 建设性, 弹孔, 形同虚设, 后设资料, 德雷斯顿, 打孔器, 打顿, 招呼, 排气孔, 推销员, 断顿, 早就, 早教
- **§3c drops:** none. 孔雀女 is mildly derogatory internet slang. It is not a slur, so it was kept.
- **Pinyin fix:** 后设资料 had the diacritic hoù, which was corrected to hòu.
- **Scripts run (planner order):**
  - the early steps, through frequency-score;
  - cluster-definitions;
  - long-definitions (25 updated). 孔雀女, 德雷斯顿 and 早教 were over length and were regenerated shorter; the adjudicator picked the Opus version for all three. 孔武's draft cited a chengyu containing the headword, and that citation was removed.
  - longdef-citations (no embedded Chinese, stamped);
  - example-sentences (25 of 25 converged);
  - classifier (25 updated: 9 with a classifier, 16 without);
  - breakdown-senses (24 updated, every character assigned);
  - breakdown-elaboration (15 notes accepted by the validator, 9 null);
  - superposition-groups (0 prompts; apply stamped 24 of 24).
- **Convergence:** the planner re-run over the batch (`--full --shard=2/4`) returned 0 prompts across 0 scripts.
- **Result:** 25 of 25 promoted (dry run, then `--apply`).

## Promoted (id → difficulty)

| id | word | level | id | word | level |
|---|---|---|---|---|---|
| 27174 | 多孔动物 | 6 | 39194 | 弹孔 | 6 |
| 31050 | 子目录 | 5 | 39334 | 形同虚设 | 6 |
| 31086 | 孔 | 5 | 39794 | 后设资料 | 6 |
| 31090 | 孔夫子 | 5 | 40430 | 德雷斯顿 | 6 |
| 31106 | 孔武 | 6 | 44318 | 打孔器 | 5 |
| 31114 | 孔圣人 | 6 | 44546 | 打顿 | 6 |
| 31118 | 孔门 | 6 | 46098 | 招呼 | 4 |
| 31122 | 孔雀女 | 6 | 47218 | 排气孔 | 6 |
| 31950 | 安顿 | 5 | 47706 | 推销员 | 5 |
| 36218 | 工读学校 | 6 | 51758 | 断顿 | 6 |
| 36670 | 巴录 | 6 | 52310 | 早就 | 4 |
| 37622 | 平面设计 | 5 | 52318 | 早教 | 5 |
| 38634 | 建设性 | 5 | | | |

## §5 verification
- All 25 rows are discoverable, with POS, clusters, long definition, 3 example sentences and a difficulty between 1 and 6. Breakdown is present on all 24 multi-character rows (it is null by design for 孔).
- 0 validations exist on these rows.

## Review flags and uncertainties
- **Cluster flags:**
  - 孔雀女: internet slang, mildly derogatory.
  - 安顿: the "peaceful / undisturbed" adjective sense is rare or literary.
  - 巴录: the person and the book could be merged into one sense.
  - 招呼: its five senses could be merged.
- **Short-gloss reviews:**
  - 巴录 → "Book of Baruch"
  - 招呼 → "to watch out"
  - 早就 → "already long ago"
- **Example sentences:** segmentation audits split these mis-glued segments:
  - 知道了, 在读, 来自 (in 后来自己), and 的话 (twice) in sentences 1 and 2;
  - 的话 (twice), 还有, 有的 (in 所有的) and 好去 (in 只好去) in sentence 3.
- **Breakdown-senses notes:**
  - 孔 has only "hole" and "cave-dwelling classifier" as candidates. Its surname use (孔夫子, 孔圣人, 孔门), its peacock use (孔雀女) and its literary "very" use (孔武) were all assigned "hole". Review notes were left on each.
  - The transliteration characters in 巴录 and 德雷斯顿 were assigned their nearest candidates.
  - The script surfaced three review notes: 打 in 打孔器, 推 in 推销员 and 就 in 早就.
- **Breakdown notes, samples:**
  - 孔夫子 (origin): "Confucius" is the Latinized form of Kong Fuzi.
  - 孔武 (origin): 孔 = "greatly", from the Book of Songs.
  - 后设资料 (origin): a Taiwan calque of "meta-".
  - 巴录 and 德雷斯顿 (sound).
- **Classifier calls worth a glance:**
  - 多孔动物 → 种
  - 工读学校 → 所
  - 推销员 → 个, 位, 名
