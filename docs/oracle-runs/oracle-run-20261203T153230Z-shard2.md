# Oracle run 20261203T153230Z — shard 2/4 (zh, --new)

- **Scope:** zh `--new`, shard 2/4, one round. The worker role was NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T153230Z-shard2-4-new.sql.gz` was taken at round start. A parallel shard's `DET_BACKUP_KEEP=1` rotation has since pruned it (only `det-20261203T160212Z-shard0-refresh.sql.gz` remains).
- **Usage:** `weekly_all` was 9% at the start of the round and 9.1% at the end. The five-hour window was not open.
- **Batch (25):** 早早班, 早期, 早退, 早点儿, 普雷斯顿, 景观设计, 查尔斯顿, 消炎片, 清实录, 温布顿, 汉密尔顿, 炎性, 炎症, 异读词, 眼圈红了, 立顿, 经圈, 网孔, 线圈, 罗圈架, 罗氏线圈, 脱销, 莱顿, 装设, 西松建设
- **§3c drops:** none.
- **Scripts run (planner order):**
  - the early steps, through frequency-score;
  - cluster-definitions;
  - short-gloss;
  - long-definitions (25 updated; the adjudicator picked the Opus version for 早早班, 早点儿 and 罗圈架);
  - longdef-citations (25 stamped);
  - word-forms (眼圈红了 → `{}`);
  - example-sentences (25 updated; 75 sentences audited);
  - classifier (25 updated: 6 with a classifier, 19 without);
  - breakdown-senses (25 updated, every character assigned);
  - breakdown-elaboration (12 notes accepted by the validator; 13 null, including 脱销, whose note was rejected and repaired to null);
  - superposition-groups (0 prompts; apply stamped 25 of 25).
- **Convergence:** the planner re-run over the batch (`--full --shard=2/4`) returned 0 prompts across 0 scripts.
- **Result:** 25 of 25 promoted (dry run, then `--apply`).

## Promoted (id → difficulty)

| id | word | level | id | word | level |
|---|---|---|---|---|---|
| 52322 | 早早班 | 6 | 74690 | 异读词 | 6 |
| 52326 | 早期 | 4 | 77738 | 眼圈红了 | 5 |
| 52350 | 早退 | 5 | 81762 | 立顿 | 6 |
| 52358 | 早点儿 | 2 | 85146 | 经圈 | 6 |
| 53334 | 普雷斯顿 | 6 | 85474 | 网孔 | 6 |
| 53370 | 景观设计 | 5 | 85754 | 线圈 | 5 |
| 56606 | 查尔斯顿 | 6 | 86814 | 罗圈架 | 6 |
| 65074 | 消炎片 | 5 | 86878 | 罗氏线圈 | 6 |
| 65838 | 清实录 | 6 | 89854 | 脱销 | 6 |
| 66626 | 温布顿 | 6 | 93794 | 莱顿 | 6 |
| 67334 | 汉密尔顿 | 6 | 97934 | 装设 | 6 |
| 68626 | 炎性 | 6 | 98482 | 西松建设 | 6 |
| 68630 | 炎症 | 5 | | | |

## §5 verification
- All 25 rows are discoverable, with POS, long definition, example sentences, frequency score, breakdown and a difficulty between 1 and 6.
- 0 discoverable zh rows lack a level.
- 0 approved or flagged validations exist on rows whose example sentences were rewritten this round.
- Cross-row drift (orphaned breakdown senses) is 0 corpus-wide.

## Review flags and uncertainties
- **Cluster flags:** 消炎片, 汉密尔顿, 脱销.
- **Short-gloss reviews:** 早早班 → "dawn work shift". Short glosses were also flagged for 莱顿 ("Leiden") and 西松建设 ("Nishimatsu Co").
- **Example sentences:** segmentation audits split these mis-glued segments:
  - sentence 1: 天上 and 个人;
  - sentence 3: 都会, 有一套, 上装, 河边 and 地上.
  
  The segmenter broke the transliterations 南卡罗来纳 and 阿姆斯特丹 into single characters, so their labels use the nearest available senses.
- **Classifiers:**
  - 消炎片 → 片
  - 清实录 → 部
  - 经圈 → 条
  - 线圈 → 个
  - 罗圈架 → 场
  - 罗氏线圈 → 个
- **Breakdown-senses gaps:**
  - No character has a transliteration candidate except 斯, so every syllable of 普雷斯顿, 查尔斯顿, 温布顿, 汉密尔顿, 立顿 and 莱顿 was assigned a literal sense. 顿 in particular gets "classifier for meals, beatings". The 罗 of 罗氏线圈 (Rogowski) has the same problem.
  - 罗圈架: 架 has no "quarrel" (吵架/打架) sense, and 罗 has no "all around" sense.
  - 脱销: 脱 has no "come off / out of" sense, so it was assigned "to escape".
  - 炎性: 性 was given "quality, property" for the "-ness/-ity" suffix use.
- **Breakdown notes:**
  - sound: 普雷斯顿, 查尔斯顿, 温布顿, 汉密尔顿, 立顿, 莱顿.
  - image: 早早班, 眼圈红了, 经圈, 罗圈架, 罗氏线圈, 西松建设 (Japanese 西松 = Nishimatsu, "west pine").
