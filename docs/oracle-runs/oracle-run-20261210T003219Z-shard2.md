# Oracle run 20261210T003219Z (shard 2/4, NEW, zh)

- **Scope:** `--new --shard=2/4`, zh only. The batch (25 words) is the 完/敬/附/避 family:
  完, 完人, 完好, 完完全全, 完成, 完整性, 完税, 完赛, 少管闲事, 后附, 拉各斯, 敬, 敬备, 敬爱, 敬业乐群,
  敬神, 敬若神明, 敬语, 未完成, 比附, 无业闲散, 理雅各, 相敬如宾, 规避, 回避
- **Backup:** taken at the start of the round (`server/backups/det-20261210T003219Z-20261210T003219Z-shard2.sql.gz`). It has since been pruned by shard 0's backup (KEEP=1 is shared across shards).
- **Result:** converged (the planner re-run found 0 prompts across 0 scripts). **Promoted 25/25** (difficulty 2–6; 0 already discoverable, 0 not ready).
- **Plan:** A1.5 pronunciation check → numbered-pinyin → dictionary-breakdown → process-definitions → short glosses → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions → longdef-citations → example-sentences → breakdown-senses → breakdown-elaboration → superposition-groups → classifier (convergence re-run).
  The planner listed 6 nounPos rows for classifier; the script exported 25.
- **Verification:**

  | Check | Result |
  |---|---|
  | `discoverable_without_level` | 0 |
  | Validated fields overwritten | 0 |
  | Rows with an orphaned breakdown sense (corpus-wide) | 0 |
  | Batch rows missing a required field | 0. 完 and 敬 have NULL `breakdown`, which is expected for single characters (the step does not apply). |
  | zh discoverable rows (a moving subset) | 48,090 |

- **Usage:** weekly_all was 81% (80.7% precise) at the end of the round (below the 85% cap; resets 2026-12-14).
- **Content-policy drops:** none.

## Fixes and decisions
- **Example sentences:** the reviewer rejected three sentences; all three rewrites were accepted.
  - 后附: "合同的后附…" became "签合同前，请仔细阅读【后附】的条款。"
  - 后附: "后附还没准备好" became "具体的时间安排，请看报告【后附】的日程表。"
  - 敬: the "恭敬" sentence became "他很【敬】他的老师，从来不迟到。" (sense "to respect").
- **Multi-sense clusters:**

  | Word | Clusters |
  |---|---|
  | 完 | to finish / be over; whole / complete |
  | 敬 | to respect; to offer politely |
  | 回避 | to avoid / evade; to recuse / withdraw |

- **Tagger:** in the sentence 签合同前, 签 had only noun candidate senses. It was answered `{"pos":"verb","tense":"future"}` with no sense, and the script accepted it.
- **Classifiers:** 完人 got 个; the other 24 rows got none.
- **Breakdown elaboration:** 8 notes were stored, all validator-accepted. The other 15 notes are NULL.
  - image: 少管闲事, 后附, 敬业乐群, 比附, 相敬如宾, 回避.
  - sound: 拉各斯 (Lagos), 理雅各 (Legge + 雅各 "Jacob").
- **Superposition:** 0 prompts; the apply stamped all 23 multi-character rows.
- **Earlier in the round:**
  - The 理雅各 long-def retry matcher picked up the wrong word. The next compression link fixed it.
  - A stray "to dodge" was removed from the 回避 ranker answer.

## Review items (for a human)
- **Pronunciation defect:** 后附 (id 39822) shows the pinyin `hoù`, a misplaced tone mark. The numbered reading is hou4, so it should be `hòu`. The cluster review flagged it, but nothing in the pipeline repairs the source pinyin. It shipped as is.
- **Cluster review flags:**
  - 后附 (id 39822): the misplaced tone mark above.
  - 未完成 (id 55134): "imperfect" may mean the grammatical imperfective aspect; it was kept alongside "incomplete".
- **Short gloss review:** 理雅各 (id 72898) was flagged; it is a proper name.
- **Sense coverage gap:** 签 (id 83038) has no verb ("to sign") cluster among its tagger candidates.
- **Breakdown senses picked as a best guess (each has a reviewNote):**
  - Transliterations with no phonetic cluster: 拉 in 拉各斯 and 理 in 理雅各.
  - 明 in 敬若神明 ("bright, light"; 神明 means deities).
  - 规 in 规避 ("to plan / scheme").
