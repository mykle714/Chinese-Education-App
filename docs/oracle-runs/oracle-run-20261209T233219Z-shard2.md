# Oracle run 20261209T233219Z (shard 2/4, NEW, zh)

- **Scope:** `--new --shard=2/4`, zh only. The batch (25 words) is the 霍/各/附/闲 family:
  随访, 鸡霍乱, 霍乱, 霍克松, 霍城, 霍巴特, 霍英东, 霍顿, 露苗, 依附, 功完行满, 可敬, 各不相同, 各个,
  各地, 各得其所, 各有千秋, 各界人士, 各种各样, 各色, 各行各业, 吸附性, 唐敬宗, 多管闲事, 安闲自在
- **Backup:** taken at the start of the round (`server/backups/det-20261209T233219Z-shard2-*.sql.gz`). It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Result:** converged (the planner re-run found 0 prompts across 0 scripts). **Promoted 25/25** (all difficulty 6; 0 already discoverable, 0 not ready).
- **Plan:** word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions → longdef-citations → example-sentences → classifier → breakdown-senses → breakdown-elaboration → superposition-groups.
  The planner listed 12 nounPos rows for classifier; the script exported 25.
- **Verification:**

  | Check | Result |
  |---|---|
  | `discoverable_without_level` | 0 |
  | Validated fields overwritten | 0 |
  | Rows with an orphaned breakdown sense (corpus-wide) | 0 |
  | Batch rows missing a required field | 0 (25/25 discoverable) |
  | zh discoverable rows (a moving subset) | 47,994 |

- **Usage:** weekly_all was 79.5% at the end of the round (below the 85% cap; resets 2026-12-14).
- **Content-policy drops:** none.

## Fixes and decisions
- **Long definitions:** the 各个 adjudicator prompt was answered `{"accept": true}` instead of `{"winner": ...}`. The stored long definition is fine (the script accepted it), but the answer shape was wrong; see the lesson below.
- **Example sentences:** the reviewer rejected three; all three retries were accepted.
- **Seg-audit splits:**
  - First sentences: 要有, 得了, 过得, 萨克斯.
  - Second sentences: 种植, 真是 ×2, 得很.
  - Third sentences: 只当 (唐敬宗只当了…), 上来 (会上来了 → 会/上来).
  - Retry sentences: none.
- **Classifiers:** all 25 rows got none (proper names, diseases, collectives, non-nouns).
- **Breakdown elaboration:** 10 notes were stored, all validator-accepted:
  - image: 各有千秋 ("each has a thousand autumns"), 各色, 多管闲事, 随访, 霍乱 ("sudden chaos").
  - origin: 各得其所 (Book of Changes market traders), 唐敬宗 (temple name).
  - sound: 霍克松, 霍巴特, 霍顿.

  The reviewer rejected the 功完行满 note for invented imagery ("like a devotee"); its retry was answered null. The other 15 notes are NULL.
- **Superposition:** the export found 0 prompts (and removed the prompts file); the apply still stamped all 25 rows.

## Review items (for a human)
- **Segmentation:** 霍城's sentence re-segmented 哈萨克斯坦 as 哈萨克 / 斯 / 坦 after the 萨克斯 split. Imperfect.
- **Cluster review flags:**
  - 依附 (id 7858): "to append" is a weak fit.
  - 吸附性 (id 20610): technically "adsorption", not "absorption".
  - 安闲自在 (id 31934): 在 is neutral tone in speech; stored as zi4 zai4.
  - 随访 (id 114494): "follow-up (visit)" is the dominant modern sense; consider making it the first cluster.
- **Breakdown senses picked as a best guess (each has a reviewNote):**
  - 行 in 功完行满; 秋 in 各有千秋 (no "year" sense); 士 in 各界人士 (honorific suffix); 色 in 各色 (look, appearance).
  - 宗 in 唐敬宗 (clan / ancestor); 在 in 安闲自在 (to exist); 乱 in 鸡霍乱 / 霍乱.
  - Transliterations: 克/松 in 霍克松, 巴/特 in 霍巴特, 顿 in 霍顿; given name 英/东 in 霍英东.
- Lesson: answer the long-def adjudicator with `{"winner": ...}`, never `{"accept": ...}`.
