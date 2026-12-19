# Oracle run 20261207T1247Z — shard 3/4 (zh, NEW worker)

- **Scope:** zh `--new`, shard 3/4 (`id % 4 = 3`), one round. The discoverable refresh scope was owned by another worker and skipped.
- **Backup:** `server/backups/det-20261207T124712Z-20261207T1247Z-shard3-new.sql.gz`
- **Batch (25):** 心惊胆战, 恩斯赫德, 感染人数, 感染者, 怀有, 怀里, 怀表, 拉法赫, 指示剂, 撒播, 播, 播客, 播撒, 操之过急, 操作数, 操作者, 操刀, 操弄, 操盘手, 收益率, 改革, 改革开放, 效益, 文峰区, 新闻主播
- **Result:** promoted **25 / 25** (0 not ready). Convergence: planner re-run over the batch → **0 prompts across 0 scripts**.
- **Verification:** discoverable zh rows without difficulty 1–6 = 0; validations created this round = 0; breakdownSenseOrphan stayed at 1 (no new orphans).
- **Corpus discoverable (zh):** 42,432 (a moving subset; the backfill is still in progress).
- **Usage at close:** `weekly_all` 13% (12.2 precise, resets 2026-12-14T01:00Z); `five_hour` not open.

## Notes
- **A1.5 pinyin fix:** 恩斯赫德's reading was corrected before enrichment.
- **CLUSTER REVIEW flags (needs a human look):**
  - 播: the first cluster carries a "Taiwan pr. [bo4]" pronunciation note.
  - 播: "to spread (ideas)" could merge with "to broadcast".
  - 操之过急: POS is adjective, but the gloss reads as a verb.
  - 效益: "benefit" and "efficiency" could be one cluster.
  - No SENSE SPLIT / SENSE RENAMED lines.
- **Example sentences:**
  - Review rejected two 播 sentences for unnatural phrasing (把好消息播到全国各地, 播种子). They were regenerated as 这条新闻昨天晚上已经播过了 (to broadcast) and 春天到了，农民们把种子播在了地里 (to sow), and both were accepted.
  - Seg-audit splits: 路上, 里加, 得很, 要说, 有的, 都会, 种草, 得当.
- **Breakdown senses:** 5 review notes for transliteration characters that have no phonetic sense (恩 and 德 in 恩斯赫德; 拉 and 法 in 拉法赫; 文 in 文峰区).
- **Breakdown elaboration:**
  - 新闻主播 was rejected for restates_definition, so it now has no note.
  - 播客's sound note went through the judge's no-literal-translation retry and then the 80-char over-cap retry before it was accepted.
- **Drift:** sentenceSenseOrphan went from 316 to 266 during the round (another worker's reconcile, since this worker ran none); breakdownSenseOrphan stayed flat at 1. Neither is in this worker's scope.
- **Content-policy drops:** none.
