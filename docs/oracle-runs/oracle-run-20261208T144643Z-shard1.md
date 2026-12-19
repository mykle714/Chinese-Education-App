# Oracle run 20261208T144643Z — shard 1/4, zh, NEW worker

- **Scope:** `--new --shard=1/4`, zh only (no `--discoverable` this round).
- **Backup:** `server/backups/det-20261208T141713Z-shard1-r1417d8.sql.gz`
- **Batch (24):** 百眼巨人, 皮箱, 眼成穿, 穿回, 穿山甲, 穿着, 穿衣, 穿越剧, 穿过, 穿针走线, 箱鼓, 红巨星, 红眉朱雀, 结构主义, 结构理论, 缺席, 自动装箱, 自己, 虚构小说, 补休, 试穿, 酒红朱雀, 开箱, 双休日
- **Excluded:** 监禁 (all-unclustered-component stall; see memory note `oracle-breakdown-senses-unclustered`).
- **Result:** 24/24 promoted. Planner re-run over the batch: **0 prompts across 0 scripts** (converged).
- **§5 verification:** 0 rows missing required fields; 0 discoverable rows without a 1–6 level; 0 validator-reviewed rows touched.
- **Budget:** weekly_all 42% at start → 43% at end.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions-array (2 passes), parts-of-speech, word-forms,
hsk-level, frequency-score, cluster-definitions (24), long-definitions (24), longdef-citations,
example-sentences (24 words / 72 sentences, 0 flagged), classifier (10 with / 14 without),
breakdown-senses (24), breakdown-elaboration (9 notes all validator-accepted, 15 null),
superposition-groups (0 to author; apply stamped).

## Notes for review
- **Seg-audit splits** applied: 完了, 不合, 简单地说, 天冷, 坏了, 有了, 一个人, 还有.
  一个人 re-segmented as 一 + 个人 (not 一个 + 人); 个人 was tagged "individual / personal".
  Worth a look in the est for that sentence.
- **"Java"** in an example sentence was segmented into single letters.
- **⚠ CLUSTER REVIEW (自己):** "one's own" (自己的) kept in the same cluster as the reflexive pronoun.
- **Pronunciation typo:** 构 rendered "goù" in 结构主义, 结构理论, 虚构小说 (should be gòu). Upstream data, not touched.
- **Breakdown-senses review notes:** 穿越剧 越, 穿针走线 走, 结构主义 义/结, 结构理论 结, 虚构小说 说/虚.
- **Gloss:** 穿 is still glossed "to wear" across 穿山甲/穿越剧/穿过/穿针走线 (the right in-word sense is "to pierce / pass through"); 穿 has no cluster matching that sense.
