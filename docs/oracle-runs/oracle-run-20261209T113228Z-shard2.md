# Oracle run 20261209T113228Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh is owned by another worker and was skipped.
- **Backup:** `server/backups/det-20261209T113230Z-shard2-r1132.sql.gz`
- **Batch (25):** 潜水夫病, 潜没, 潜移, 潜台词, 潜藏, 潜进, 济贫, 炸弹, 炸死, 爆炸, 爆炸头, 特别感谢, 瓦加杜古, 百汇, 盛事, 盛名, 盛大舞会, 盛年, 盛景, 盛气, 盛产, 盛行, 盛饭, 尽责, 移植
- **§3c drops:** none.
- **Result:** 25/25 promoted. The planner re-run over the batch reports **0 prompts across 0 scripts**.

## Steps run (planner order)
1. numbered-pinyin
2. dictionary-breakdown
3. process-definitions-array
4. parts-of-speech
5. word-forms
6. hsk-level
7. frequency-score
8. cluster-definitions
9. long-definitions
10. longdef-citations
11. example-sentences
12. classifier
13. breakdown-senses
14. breakdown-elaboration
15. superposition-groups (0 prompts; all 42 characters were already current)

## Verification (§5)

| Check | Result |
|---|---|
| Discoverable rows without a level | **0** |
| Validator-reviewed fields in the batch | **0** (nothing to overwrite) |
| Batch rows incomplete | **0** |
| Orphaned breakdown senses, corpus-wide | **0** |
| zh discoverable rows | **46,847** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 67% |

## Review items

### Short-gloss review
Flagged: 炸死, 瓦加杜古, 盛年, 盛饭, 潜移, 潜藏, 盛景.

### Cluster review
- 潜台词: the figurative sense was merged into another cluster.
- 特别感谢: the part of speech is "verb".
- 盛气: the adjectival gloss was merged into another cluster.
- 盛饭: the cluster carries the chéng reading.

### Long definitions
The draft quoted a chengyu containing the headword in three words, so all three were rewritten (the adjudicator picked the opus draft):
- 潜移 (潜移默化)
- 济贫 (劫富济贫)
- 盛气 (盛气凌人)

炸弹's draft also gained a figurative sense.

### Example sentences
- 潜移 sentence 2 (几十年来，人们的消费观念发生了明显的潜移。) was kept even though the reviewer rejected it, because the retry cap was reached. The reviewer's objection is that 明显 ("obvious") contradicts 潜移 ("unnoticed"). **This needs a validator flag or a regeneration.**
- Seg-audit splits: 家老, 我去, 得出, 成了 (×2), 小树, 民用, 都会, 得很.
- 布基纳法索 was segmented into single characters, and each character was tagged with an arbitrary sense.
- 新疆 was segmented as 新 / 疆, which the seg-audit cannot merge.

### Breakdown senses
Review notes on low-confidence assignments:
- 潜进 (潜)
- 爆炸头 (头)
- 特别感谢 (别)
- 瓦加杜古 (加, 杜: transliteration)
- 百汇 (partly a phonetic loan)
- 盛名 (名)
- 盛气 (气)

### Breakdown elaboration
- **No note:** 15 words.
- **Rejected by the validator:**
  - 潜移 and 盛年 (restates_definition): repaired to no note.
  - 百汇 (wrong_literal_translation): repaired to a sound-only note citing Cantonese baak-wui.

### Classifiers

| Word | Classifiers |
|---|---|
| 炸弹 | 颗, 枚 |
| 潜台词 | 句 |
| 爆炸 | 次, 场 |
| 百汇 | 份, 杯 |
| 盛事 | 件, 场 |
| 盛大舞会 | 场 |
