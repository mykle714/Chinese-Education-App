# Oracle run 20261205T234719Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). The refresh scope (`--discoverable`) was skipped because another worker owns it.
- **Backup:** `/tmp/s34/det-20261205T234719Z-20261205T234719Z-shard3-new.sql.gz`. The `server/backups` copy is pruned by the next shard's backup (KEEP=1 is shared across shards).
- **Batch:** 亮菌, 亮点, 借一步, 借住, 借入方, 借势, 借单儿, 借字儿, 借方差额, 借条, 借记, 借钱, 假借字, 光杆司令, 冷森森, 初创, 刺激性, 创世纪, 创作, 创建, 创投基金, 创业, 创牌子, 创立人, 创见
- **Result:**
  - All 25 promoted to `discoverable`, with difficulty 5–6.
  - Converged: the planner over this batch reports 0 prompts across 0 scripts.
  - Corpus count: 40,020 zh discoverable. This is a moving subset, because the backfill keeps adding rows.
- **Content-policy drops:** none.

## Scripts run (manifest order)
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions (34 clusters, 3 tiebreaks), long-definitions, longdef-citations (0 to translate), example-sentences, breakdown-senses, breakdown-elaboration (13 notes, 12 null), superposition-groups (0 to author; all 43 characters were already current), classifier (unblocked on re-plan; 11 with a classifier, 14 without).

## Review notes
- **Short glosses:**
  - 借势: "to seize the moment" / "to borrow clout".
  - 创世纪: "Naxi creation epic", for the Naxi cluster.
- **Long-def revisions:** 借势, 冷森森, 借钱 and 光杆司令 were revised; the other 21 were accepted directly.
- **Adjudicator prompts:**
  - They were answered `{"accept":true}`, not `{"winner":…}`.
  - The parser defaulted to opus, which was the intended pick anyway.
  - Future runs should answer `{"winner":"opus"}`.
- **Example sentences:**
  - 刺激性 sentence 0 was rewritten, keeping the Chinese. The translation is now "This medicine is irritating, so it's best taken after meals."
  - Seg-audit splits:
    - 家小 (这家小工厂)
    - 真是 (真是个光杆司令)
    - 多年 (很多年)
    - 里人 (这里人太多)
    - 还有 (借条还有法律效力)
    - 的话 and 个人, in the extra 刺激性 sentence
  - Where no cluster fit, taggers left the sense out:
    - 一家 = "a (company)"
    - 成了 = "became"
    - 东 / 巴 in 东巴文
- **Breakdown senses:**
  - 刺 in 刺激 is "to stimulate", not "to stab"; a review note records this.
  - 方 in 借方差额 is the accounting "side"; a review note records this.
- **Breakdown elaboration:**
  - 亮菌 relies on the luminous mycelium of Armillariella. This is a real trait (it is also called 发光菌), not folk etymology.
  - 借记 and 借入方 explain the accounting term "borrow side".
- **SENSE SPLIT lines:** none. Orphaned breakdown senses, corpus-wide, after the round: 0.

## Anomalies / design flaws
1. **The 创 character gloss is the wrong sense.** On every 创- word the learner sees 创 = "(bound form) a wound" (chuāng), but in all nine of these words it is chuàng, "to create / initiate".
   - Cause: the single-character 创 row (id 14710) is not yet discoverable and has `definitionClusters` NULL, so breakdown-senses had no cluster to assign. The learner therefore sees the lead cedict definition, "(bound form) a wound", even though "to initiate / to create" is in its `definitions`.
   - The elaboration prompt was told to correct the sense silently. The six null notes (创作, 创建, 创业 …) hide the problem but do not fix it.
   - This resolves on its own once 创 is enriched: clustering it, followed by a breakdown-senses `--reconcile`, re-points the gloss. A component-first ordering (enriching single characters before the compounds built on them) would avoid this.
2. **The 森 gloss in 冷森森** is "(bound form) densely wooded". The reduplicated 森森 really means "gloomy / chilling". This is acceptable, but rough.

## Usage
weekly_all is at 70% at the end of the round (cap 85%). The five_hour reading is null.
