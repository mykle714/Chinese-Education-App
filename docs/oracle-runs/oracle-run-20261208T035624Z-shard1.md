# Oracle run 2026-12-08T03:56Z, shard 1/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T031712Z-shard1-r0317d8.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only. Skipped `--discoverable`, which the refresh worker owns.
- **Batch (25):** 龙钟, 干潮, 以太网络, 修习, 候, 候场, 候缺, 候车室, 原子序数, 受潮, 严, 严守, 严岛, 严控, 严明, 严禁, 回潮, 大气候, 天候, 失禁, 学习强国, 守候, 小气候, 小潮, 山清水秀
- **Result:** converged. The planner re-run over the batch returned 0 prompts across 0 scripts. `promote-discoverable.js --apply` promoted 25, with 0 not ready.

## Scripts run
numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences (25), classifier (1 with a classifier: 候车室 → 间/个), breakdown-senses (23), breakdown-elaboration (14 notes, 9 null), superposition-groups (0 prompts, 23 stamped).

## Review notes
- **Clusters:**
  - 候: "to watch" is kept separate from "to wait". Season/climate is a bound sense only.
  - 严: "father" is marked literary (家严).
  - 守候: "to nurse" is grouped with watching over.
- **SENSE RENAMED (候):**
  - "season; climate" → "season / climate"
  - "(old) a period of five days" → "five-day period"
  - The clusterer carried both renames forward: 1 sentence-tag row and 6 breakdown rows. There was no SENSE SPLIT.
- **Long-def rejections:** 候 was rejected for appears_in_filler and 严 for comments_on_register. Both retries passed, and the adjudicator picked opus.
- **Example sentences:**
  - 候's season sense is shown through 候鸟 (segmented 候 + 鸟). 严's father sense is shown through 家严 (家 + 严).
  - The 天候 and 龙钟 sentences were rejected and replaced.
  - Segmentation flags: 得很; 才能 ×2 (re-split); 桂林 (left split).
  - Tagger compromises:
    - 下 in 下雨 was tagged "down / below / downward".
    - 得了 in the 学习强国 sentence had no exact sense, so it was tagged "that's enough / all right".
    - 都会 was left as one segment.
- **Breakdown-senses review notes:** 以太 (a transliteration), 原子, 严岛 (a Japanese place name), 严明, 天候, 龙钟 (an opaque binome).
- **Elaboration:**
  - 回潮 was first rejected because it read 潮 as "tide"; the accepted retry reads it as "damp".
  - 以太网络 got kind=sound. 严岛 and 学习强国 got kind=origin; the 学习强国 note covers the Xi pun.
- **Pre-existing bug, not fixed:** `pronunciation` puts tone marks on the wrong vowel ("hoù", "shoù").
- **Content-policy drops:** none.

## §5 verification
- **Batch:** 25 rows, 25 discoverable, 0 with a missing enrichment column, 0 discoverable without a level.
- **Corpus-wide:** 0 discoverable rows have a NULL difficulty. This count covers a moving subset.
- **Validations:** none exist on batch rows, so nothing was overwritten.
- **Orphaned breakdown senses:** the planner reported no cross-row drift (0 at start, 0 at end).

## Budget
- Weekly usage was about 29% at the last check; it resets 2026-12-14T01:00Z.
- No park was needed.
