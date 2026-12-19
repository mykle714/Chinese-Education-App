# Oracle run 20261203T133218Z — shard 2/4 (zh, --new)

- **Scope:** zh `--new`, shard 2/4, one round. The worker role was NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T133218Z-shard2-4.sql.gz` was taken at round start. A parallel shard's `DET_BACKUP_KEEP=1` rotation has since pruned it (only `det-20261203T140211Z-shard0-refresh.sql.gz` remains).
- **Usage:** `weekly_all` 7% at the start and end of the round. The five-hour window was not open.
- **Batch (25):** 代销店, 假设, 传销, 先期录音, 光圈, 克莱顿, 全录, 公设, 分销商, 可读性, 名人录, 周日圈, 呼, 呼呼, 呼拉圈, 呼格, 呼牛呼马, 呼声, 品读, 商圈, 圈, 圈内, 圈圈点点, 圈子, 圈粉
- **§3c drops:** none.
- **A1.5 (cedict reading check):** 圈 (id 24038) had its primary reading changed from juan1 to quan1, the most popular reading.
- **Scripts run (planner order):**
  - the early steps, through frequency-score;
  - cluster-definitions;
  - long-definitions (25 updated: all accepted by the reviewer, 0 errors);
  - longdef-citations (no embedded Chinese, stamped);
  - example-sentences (25 of 25 converged);
  - classifier (25 updated: 11 with a classifier, 14 without);
  - breakdown-senses (23 updated, every character assigned);
  - breakdown-elaboration (14 notes accepted by the validator, 9 null);
  - superposition-groups (0 prompts; apply stamped 23 of 23).
- **Convergence:** the planner re-run over the batch (`--full --shard=2/4`) returned 0 prompts across 0 scripts.
- **Result:** 25 of 25 promoted (dry run, then `--apply`).

## Promoted (id → difficulty)

| id | word | level | id | word | level |
|---|---|---|---|---|---|
| 6362 | 代销店 | 6 | 20954 | 呼 | 4 |
| 8990 | 假设 | 4 | 20978 | 呼呼 | 5 |
| 9798 | 传销 | 5 | 21002 | 呼拉圈 | 5 |
| 10486 | 先期录音 | 6 | 21006 | 呼格 | 6 |
| 10558 | 光圈 | 5 | 21010 | 呼牛呼马 | 6 |
| 10786 | 克莱顿 | 6 | 21014 | 呼声 | 5 |
| 11398 | 全录 | 6 | 21434 | 品读 | 6 |
| 11906 | 公设 | 6 | 22038 | 商圈 | 5 |
| 13558 | 分销商 | 5 | 24038 | 圈 | 3 |
| 19174 | 可读性 | 5 | 24042 | 圈内 | 5 |
| 20090 | 名人录 | 6 | 24046 | 圈圈点点 | 6 |
| 20834 | 周日圈 | 6 | 24050 | 圈子 | 4 |
| | | | 24054 | 圈粉 | 5 |

## §5 verification
- All 25 rows are discoverable, with POS, long definition, 3 example sentences, frequency score, classifier and difficulty. Breakdown is present on all 23 multi-character rows (it is null by design for 呼 and 圈).
- 0 approved or flagged validations were touched.
- 0 discoverable rows lack a level.
- 0 rows have an orphaned breakdown sense (corpus-wide).

## Review flags and uncertainties
- **Cluster flags:**
  - 假设: the "if / supposing that" conjunction is split out as its own sense.
  - 呼: call and shout are merged into one sense.
  - 圈: juan1/juan4 heteronyms (pen in / livestock pen) sit beside quan1.
- **Short-gloss reviews:** 圈 and 圈圈点点.
- **Example sentences:**
  - The reviewer rejected 3 sentences, which were then retried:
    - 先期录音 #1: a 先先期录音 stutter.
    - 呼 #2: the onomatopoeic 呼的一声 was tagged "to exhale".
    - 呼牛呼马 #1.
  - Segmentation audits split these mis-glued segments:
    - 空中 and 多个 (sentence 1);
    - 得很 and 他用 (sentence 2);
    - 多数 in 更多数据 (sentence 3).
  - In 全录's sentence, 一家 had to take the candidate "a school or group", because no "one (company)" sense exists. This is a candidate-list gap.
- **Breakdown-senses notes:**
  - The transliteration characters (克/顿 in 克莱顿, 呼/拉 in 呼拉圈) were assigned their nearest candidates.
  - 周 in 周日圈 was assigned "circuit", not "week".
  - For 圈 in 圈粉, the choice between "pen in" and "surround" was close.
- **Breakdown notes, samples:**
  - 呼牛呼马 (origin, Zhuangzi): call him an ox or a horse and he'd answer to it.
  - 全录 (sound): spells out "Xerox", with "all" and "copy" hinting at copying.
  - 圈粉 (image): "pen in fans".
- **Classifier calls worth a glance:**
  - 光圈 → 道, 个
  - 呼声 → 片, 阵
  - 名人录 → 本, 部
  - 周日圈 and 假设 → none (only the generic 个 applies).
