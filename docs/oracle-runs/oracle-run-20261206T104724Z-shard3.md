# Oracle run 20261206T104724Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T104732Z-20261206T104724Z-shard3-new.sql.gz` (copied out of `server/backups/`, because the shared KEEP=1 prune deletes it there).
- **Batch (25):** 海床, 液冷, 液态, 液胞, 清静, 减, 减半, 减压, 减少, 减排, 减数分裂, 减计, 减退, 减重, 温静, 演艺, 病床, 发扬, 神池县, 私定终身, 移液器, 米高扬, 终场, 终审, 终年积雪
- **Result:** all 25 promoted to `discoverable` (dry run 25 ready, `--apply` 25 promoted, 0 not ready). Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,990 zh discoverable (a moving subset; includes other shards' promotions).
- **Content-policy drops:** none.
- **§5 checks:**
  - validations_touched = 0, discoverable_without_level = 0, orphan_drift = 0.
  - batch_incomplete = 1: it is 减, whose `breakdown` is NULL because it is single-character (`dictionary-breakdown` applies to multi-char words only). Not a defect.
  - weekly_all was 81% (80.3 precise) at the last check, resetting 2026-12-07T00:59Z. The session window was not reported.

## Scripts run (manifest order)
- The full zh manifest, from numbered-pinyin through superposition-groups.
- **word-forms / short-gloss:** 终场's short gloss was tightened.
- **cluster-definitions:** 米高扬 got a CLUSTER REVIEW flag (transliteration).
- **long-definitions:** I answered one adjudicator prompt with `{accept:true}` instead of `{winner}`. The outcome was harmless (the row still validated and stored).
- **Example sentences:** 24 + 1 updated. Seg flags: 有的, and 里加 in 她用移液器往试管里加了两毫升水. 液冷 needed an Opus repair. 2 segment exceptions are stored.
- **classifier:** 液胞 个, 病床 张, 移液器 支/个. Every other word got [].
- **breakdown-senses:** 23 updated. Review notes: 胞, 压, 重, 神池县, 米高扬 (transliteration), 场.
- **breakdown-elaboration:** 14 accepted + 1 repaired. The 液冷 note was rejected by the validator as `restates_definition` and repaired to `{kind:null}` (it prints "⚠ BREAKDOWN ELABORATION REVIEW 液冷").
- **superposition-groups:** 24/24 complete, 0 prompts.
