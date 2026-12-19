# Oracle run 20261209T183221Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh belongs to another worker and was skipped.
- **Backup:** `server/backups/det-20261209T183221Z-20261209T183221Z-shard2.sql.gz`. KEEP=1 is shared across shards, so a later shard's backup may prune this file.
- **Batch (25):** 自闭症, 兴隆台区, 艾普西隆, 万隆, 衣扣, 触, 触感, 触技曲, 触控板, 触击, 触毛, 触发器, 触目伤心, 触线, 触电, 认死扣儿, 变厚, 丰厚, 负累, 货到付款, 赤字累累, 跑腿, 采矿场, 扣子, 闭元音
- **§3c drops:** none.
- **Result:** 25/25 promoted. The planner re-run over the batch reports **0 prompts across 0 scripts**.

## Steps run (planner order)
1. numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms
2. hsk-level, then frequency-score
3. cluster-definitions. ⚠ CLUSTER REVIEW lines were printed for 触击 (ordering), 触发器 (missing the modern "trigger" sense), 触目伤心 (POS), 触线 ("commit a crime" split off) and 触电 (missing the figurative "fall for someone" sense).
4. long-definitions. The adjudicator picked the retry for 触, 货到付款 and 闭元音.
5. longdef-citations ("Nothing to translate"; the rows are stamped)
6. example-sentences (review → retry → seg-audit → tagger links)
   - The reviewer rejected 6 sentences, and each was retried: 触 ×2 (a compound 触摸/触动 used in place of the headword), 触感, 变厚, 触击 and 触目伤心.
   - Seg-audit glued 小的 (艾普西隆 sentence) and 的话 (触线 sentence, where 的 is possessive and 话 means "words"). Both were re-split correctly.
   - 印度尼西亚 ended up split into single characters after a seg audit, and 一家 stayed glued with no fitting sense (tagged as sense 3).
7. classifier. 9 rows got a measure word: 衣扣/扣子 颗/粒/个, 触感 种, 触技曲 首/支, 触控板 个/块, 触毛 根, 触发器 个, 采矿场 个/座/处, 闭元音 个.
8. breakdown-senses. 24/24 written.
9. breakdown-elaboration. 14 notes and 10 nulls.
   - **Sound notes:** 艾普西隆, 万隆.
   - **Image notes:** 自闭症, 触技曲 (a calque of Italian toccare), 触击, 触毛, 触发器, 触目伤心, 触线, 认死扣儿, 负累, 赤字累累, 跑腿, 闭元音.
   - **Review:** 丰厚's draft was rejected (invented_imagery, restates_definition). The retry wrote a null.
10. superposition-groups (0 prompts; applied to stamp)

## Verification (§5)

| Check | Result |
|---|---|
| Batch rows incomplete / discoverable | **0 / 25** (触 has no breakdown, which is expected for a single-character word) |
| Validated rows overwritten since run start | **0** |
| Discoverable rows without a level | **0** |
| Orphaned breakdown senses (corpus-wide) | **0** |
| zh discoverable rows | **47,508** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 75%, resets 2026-12-14T01:00Z |

## Review items

### Data defects
- **Malformed -ou tone marks** ("koù"/"hoù") on 衣扣, 认死扣儿, 变厚, 丰厚 and 扣子. This is the same recurring defect seen in earlier rounds.
- **负累** has two readings: fù lěi ("to implicate") and fù lèi ("burden"). The row carries only lèi.

### Cluster review
⚠ CLUSTER REVIEW lines were printed for 触击, 触发器, 触目伤心, 触线 and 触电 (see step 3).

### Breakdown senses
Review notes were left on characters that are only there for sound or as part of a name. Their nearest labels stand in:
- 兴 and 台 in 兴隆台区
- 西 in 艾普西隆
- 万 in 万隆

Notes were also left on 认 (认死扣儿), 字 (赤字), 发 (触发) and 触 (触目).
