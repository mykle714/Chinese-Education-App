# Oracle run 2026-12-09T10:32Z (shard 2/4, NEW, zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T103216Z-shard2-4-new.sql.gz`. It is no longer on disk at the end of the round: a later shard's backup pruned it (KEEP=1 is shared across shards).
- **Batch (25):** 杜康, 杜本内, 杜瓦利埃, 杜宾犬, 植入, 植根于, 植物学家, 植物界, 乐昌市, 次贫, 武昌起义, 杀富济贫, 比拼, 永昌县, 求全责备, 油炸圈饼, 浮潜, 清贫, 源汇区, 汉拼, 汉语拼音, 潜, 潜力, 潜影, 潜水
- **Result:** Converged: the planner re-run over the batch returned 0 prompts across 0 scripts. Promoted 25 of 25 (0 not ready). Difficulty 3–6.

## Verification (§5)
| Check | Result |
|---|---|
| Validator-approved/flagged fields overwritten | 0 (no batch row has a `validations` row) |
| Discoverable rows without a level (difficulty 1–6) | 0 |
| Batch rows missing an enrichment column | 0 (潜's `breakdown` is NULL; breakdown applies only to multi-char words) |
| Orphaned breakdown senses (corpus-wide) | 0, unchanged from the start of the round |
| zh discoverable rows (moving subset) | 46,749 |
| Weekly usage at end of round | 66% (resets 2026-12-14T01:00Z) |

## Content policy (§3c)
- No slurs or explicit content. Nothing was dropped.

## Scripts
- **hsk-level, frequency-score:** 25/25.
- **cluster-definitions:** 25/25, with five `⚠ CLUSTER REVIEW` flags:
  - 杜康: the poetic "wine" use is not covered.
  - 杜本内: the name sense is merged with the drink.
  - 清贫: "destitute" overstates the word.
  - 潜: the adjective/verb split is arguable.
  - 潜影: "to hide" is a low-confidence sense.
- **long-definitions (v16):** 25/25. Two validator rejections (杜康 and 潜水) were retried and adjudicated in favour of the opus draft. 武昌起义's draft ran over length and was overridden by prompt id.
- **longdef-citations:** updated 1 (潜水's 冒泡).
- **example-sentences:** 25 × 3.
  - Reviewer rejections, regenerated: 潜 ×2 (now "他半夜偷偷潜回了老家" and "夜里，几个士兵悄悄潜过了河") and 清贫 (now "虽然家境清贫，她还是坚持读完了大学").
  - Seg-audit flagged these segments: 说中, 家养, 一一, 起来, 种花, 多年, 完了 (读完了). 6 exception tokens were stored.
  - The segmenter split the place names 广东, 河南 and 海南 into single characters. These splits cannot be reported, so they were tagged with the literal senses.
- **classifier:** 5 of 25 words got a classifier: 杜本内 瓶/杯, 杜宾犬 只/条, 植物学家 位/名, 武昌起义 次/场, 油炸圈饼 个.
- **breakdown-senses:** 23 prompts for 24 applicable rows; the planner reported no residue afterwards. Review notes were raised for:
  - 杜 (no surname or transliteration sense), and the transliteration characters 本, 利 and 宾.
  - 康 in 杜康.
  - 乐 in 乐昌, 汇 in 源汇, and 杀 in 杀富济贫.
- **breakdown-elaboration:** 24 prompts.
  - 15 words got no note.
  - 6 got an "image" note: 次贫, 杀富济贫, 求全责备, 浮潜, 清贫, 汉语拼音.
  - 3 got a "sound" note: 杜本内, 杜瓦利埃, 杜宾犬.
  - The validator accepted all 9.
- **superposition:** 0 prompts. 52 characters were already current. Apply ran for 24/24.

## Review items
- **杜康:** the gloss "inventor of wine" is weak. The word's common use as a literary byword for wine is missing.
- **潜影:** it carries verb word-forms and a literary verb sentence (潜影山林), which hang on the low-confidence "to hide" sense.
- **杜:** it still has no surname or transliteration cluster. Every 杜- transliteration falls back to "birchleaf pear".
- **Segmenter:** it splits 广东, 河南 and 海南 into single characters.
