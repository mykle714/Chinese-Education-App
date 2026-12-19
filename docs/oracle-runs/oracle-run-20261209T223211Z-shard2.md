# Oracle run 20261209T223211Z (shard 2/4, NEW, zh)

- **Scope:** `--new --shard=2/4`, zh only. The batch (25 words) is the 联邦/苗/访/厂/造 family:
  绝句, 联邦制, 联邦政府, 船厂, 苗族, 英联邦, 菌苗, 药苗, 补苗, 制药厂, 访古, 访问者, 访师求学, 访求,
  访华, 通往, 造句, 造船厂, 造访, 边境冲突, 邦德, 钢厂, 钢铁厂, 开往, 间苗
- **Backup:** `server/backups/det-20261209T223211Z-shard2-new.sql.gz`. It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Result:** converged (the planner re-run found 0 prompts across 0 scripts). **Promoted 25/25.**
- **Plan:** `backfill-classifier` became applicable only after parts-of-speech landed. It was picked up by the convergence re-run: 16 planned, the script exported 25.
- **Verification:**

  | Check | Result |
  |---|---|
  | `discoverable_without_level` | 0 |
  | Validated fields overwritten | 0 |
  | Rows with an orphaned breakdown sense (corpus-wide) | 0 |
  | Batch rows missing a required field | 0 |
  | zh discoverable rows (a moving subset) | 47,897 |

- **Usage:** weekly_all was 78.4% at the end of the round.
- **Content-policy drops:** none.

## Fixes and decisions
- **Clusters:** every word got one cluster.
- **Long definitions:** the reviewer rejected three:
  - 绝句: too long.
  - 菌苗: restated the gloss.
  - 邦德: restated the gloss.

  All three were retried, and the chooser picked "opus".
- **Example sentences:** the reviewer rejected two:
  - 造句 #2: 造一个句 is unnatural.
  - 造访 #0: 来我家造访 is redundant.

  Both replacements were accepted.
- **Seg-audit splits:**
  - First sentences: 假的, 多大, 多个.
  - Second sentences: 有人 (没有人受伤), 老师 (老师傅), 三次 (第三次).
  - Third sentences: 才能 ×2 (才 + 能), 不要 (要不要 A-not-A).
- **Classifiers (10 nouns):**

  | Word | Classifiers |
  |---|---|
  | 绝句 | 首 |
  | 船厂 | 家/座 |
  | 菌苗 | 种/支 |
  | 药苗 | 棵/株 |
  | 制药厂 | 家/座 |
  | 访问者 | 位/个 |
  | 造船厂 | 家/座 |
  | 边境冲突 | 次/场 |
  | 钢厂 | 家/座 |
  | 钢铁厂 | 家/座 |

  The other 15 rows got none.
- **Breakdown elaboration:** 3 notes were stored, and all were validator-accepted:
  - 菌苗: image, "germ sprout" (planted like 种痘).
  - 访华: image (华 as an old name for China).
  - 邦德: sound.

  The other 22 notes are NULL.

## Review items (for a human)
- **Segmenter defect:** it splits place names into single characters (西安 → 西/安, 贵州 → 贵/州) in first-round sentences. Single-character segments cannot be reported in the seg-audit, so they were tagged with the nearest character sense.
- **Breakdown senses picked as a best guess (each has a reviewNote):**
  - 华 in 访华: there is no "China" sense candidate.
  - 德 in 邦德: transliteration.
  - 苗 in 菌苗: there is no "vaccine" sense.
  - 突 in 冲突.
  - 绝 in 绝句: "to cut off".
- **Inconsistency:** 船厂's 厂 is "yard / depot", while 造船厂's 厂 is "factory / plant". Both are defensible.
