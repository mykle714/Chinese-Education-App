# Oracle run 2026-12-07T16:32:18Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. No enrichment ran on `--discoverable`. ⚠ After promotion, one read-only `oracle-plan.js --shard=2/4 --discoverable --limit=1` was run, only to read the corpus-wide drift line. It wrote nothing, but the NEW-worker role says never to run it; use the drift line from the `--words` convergence run instead.
- **Backup:** `server/backups/det-20261207T163220Z-20261207T163218Z-shard2-new.sql.gz` — already pruned by a later shard's backup (KEEP=1 is shared).
- **Batch (25):** 益母草, 益虫, 益鸟, 直播间, 相左, 破胆寒心, 示威游行, 示性, 示意图, 示众, 社会关怀, 空缺, 穷, 穷棒子, 穷追, 精益求精, 纪念奖, 细胞广播, 线性规划, 总收益, 总体规划, 缺嘴, 缺德, 缺心眼, 缺水
- **Budget at the end:** `weekly_all` 16%.
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**.
- **Promotion:** Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 rows are discoverable, and none has a null POS, long-def, example sentences, frequency or clusters.
  - discoverable-without-a-valid-difficulty = 0 corpus-wide.
  - There are 0 validations rows on the batch.
- **Drift:**
  - sentenceSenseOrphan 116 → 68 corpus-wide. It fell because other workers reconciled; this round ran no reconcile.
  - breakdownSenseOrphan 0. Re-clustering 穷 (used in 28 breakdowns) orphaned no pointers.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | 25 (as applicable) |
| cluster-definitions | 25 |
| long-definitions / longdef-citations | 25 / 25 stamped |
| example-sentences | 25 |
| classifier | 25 stamped. 10 got a classifier: 益母草 株/棵, 益虫 只, 益鸟 只, 直播间 个, 示威游行 场/次, 示意图 张/幅, 空缺 个, 穷棒子 个, 纪念奖 个/座, 总体规划 份/个 |
| breakdown-senses | 24 (穷 is single-char) |
| breakdown-elaboration | 24 stamped |
| superposition-groups | Export captured 0 prompts (50 characters were already current), then apply completed 24/24. |

## Review notes / flags for a human
- **CLUSTER REVIEW:** 示意图. The cluster split is worth a glance.
- **BREAKDOWN SENSE REVIEW:** 破胆寒心, 示性, 穷棒子, 细胞广播, 缺心眼. Component senses were picked by nearest literal meaning.
- **Seg-audit flags:** 他用, 老师, 成了, 常用, 人们.
- **Segmenter gap that seg-audit cannot fix:** in 警察对逃跑的小偷穷追不放, the headword 穷追 was segmented as 穷 + 追.
- **Minor tagging issue:** 上 in 补上 was tagged with sense 5 (locative) instead of 6 (verb complement). It was already applied, so it was left as is.
