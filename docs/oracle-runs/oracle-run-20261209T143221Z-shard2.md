# Oracle run 20261209T143221Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh is owned by another worker and was skipped.
- **Backup:** `server/backups/det-20261209T143221Z-shard2-4-r1432.sql.gz`. KEEP=1 is shared across shards, so a later shard's backup may prune it.
- **Batch (25):** 一次总付, 不免, 仁厚, 他人, 他日, 他者化, 付出, 付清, 以免, 伊普西隆, 假手他人, 克隆氏病, 免, 免冠, 免单, 免掉, 免票, 免职, 免责声明, 免除, 儿童乐园, 分期付款, 别无他用, 利他能, 到付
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
9. long-definitions (他人 and 他日 were rejected as restating the gloss, then rewritten)
10. longdef-citations (0 prompts; applied to stamp)
11. example-sentences
12. classifier (7 of 25 got a measure word: 伊普西隆 个, 克隆氏病 种, 免票 张, 免责声明 份/条, 儿童乐园 个/座/家, 分期付款 笔, 利他能 片/粒)
13. breakdown-senses
14. breakdown-elaboration (17 notes went to review)
    - 15 were accepted.
    - 免职 was rejected as restating its definition and repaired to "no note".
    - 利他能 was rejected for an invented "benefit" hint and repaired to a plain sound note.
15. superposition-groups (0 prompts; applied to stamp)

## Verification (§5)

| Check | Result |
|---|---|
| Discoverable rows without a level | **0** |
| Validator-reviewed fields in the batch / validated rows overwritten since run start | **0 / 0** |
| Batch rows incomplete | **0** (the query lists 免 as "breakdown NULL", but 免 is a single character, so that step does not apply to it) |
| Orphaned breakdown senses, corpus-wide | **0** |
| zh discoverable rows | **47,116** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 70% |

## Review items

### Data defects
- **仁厚:** the stored pronunciation is malformed as "rén hoù" (the tone mark is on the wrong vowel; it should be hòu). This is the same pattern as 临危受命's "shoù" from an earlier round.

### Cluster review
Flagged: 仁厚, 他日, 付出, 免票, 免职, 免除, 利他能 and 免.
- **免:** the "to be prohibited" sense (闲人免进) and the tie order between senses are worth a look.
- **免:** the short gloss for the dismiss sense was set to "to dismiss".

### Breakdown senses
- **Transliterations:** in 伊普西隆 (伊, 西) and 克隆氏病 (克) the characters are phonetic, so each got a placeholder literal sense. 氏 in 克隆氏病 marks the eponym; "family name / clan" is the nearest sense.
- **利他能:** a brand transliteration of Ritalin. The tagged senses follow the literal reading (benefit-others-ability).
- **免掉:** the "to eliminate" sense of 免 has no candidate; "to exempt" is the nearest.

### Example sentences
- **免 (sentence 2):** first generated around 免得. That is a compound, so the reviewer rewrote it to the dismiss-from-office sense (被免去了经理的职务). The third sentence uses the prohibited sense (闲人免进).
- **伊普西隆:** the segmenter split 希腊字母 (Greek letter) at audit.
- **第一百位:** the segmenter produced 第一 / 百位. The audit reported 百位; the re-segmentation is still 第一 / 百 / 位, and 第一 was tagged with no sense.
- **得了 in 他得了克隆氏病:** tagged with no sense, because no candidate sense ("to get / contract an illness") fits.
