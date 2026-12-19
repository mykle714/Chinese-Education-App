# Oracle run 20261205T151713Z (shard 1/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 1/4 (id % 4 = 1) |
| Batch (24) | 气泡, 油泡, 泡, 泡子, 泡茶, 泡制, 洞口, 洞孔, 海盐, 清寒, 无机盐, 特鲁埃尔, 白洞, 众智, 石盐, 祖传, 祖宗, 祖鸟, 神智, 空洞洞, 空空洞洞, 细盐, 紧密, 紧实 (沉沉 excluded: known breakdown-senses all-unclustered stall) |
| Backup | `server/backups/det-20261205T151713Z-shard1-4-new.sql.gz` (taken at round start; since pruned by shard 3's `det-20261205T154720Z-…-shard3-new.sql.gz`, because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 24/24 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 61% (resets 2026-12-07T01:00Z) |

## Steps run
parts-of-speech, word-forms, HSK, frequency-score, cluster-definitions (v11), A1.5 reading fixes (泡, 海盐), process-definitions, long-definitions (reviewer + adjudicator chain), longdef-citations (0-prompt export, then apply), example-sentences (24/24, with the segmentation audit and sense tagger), classifier (10 words got one, 14 got none), breakdown-senses (23), breakdown-elaboration (23), superposition-groups (0 prompts; applied to stamp).

## §5 verification
- Validations overwritten: **0**
- discoverable_without_level: **0**
- Orphaned breakdown senses (corpus-wide): **0** (no rise)
- Null required fields in the batch: **0**
- Corpus: 39,207 zh rows discoverable (a moving subset of 114,701)

## Breakdown elaboration
- Drafts: 1 sound note (特鲁埃尔), 4 image notes (泡茶, 清寒, 空洞洞, 空空洞洞), 18 no-note.
- The validator accepted 4 of 5. It rejected 泡茶's image note ("not by boiling" contrast) as restates_definition; it was repaired to no note.

## Items for human review
- **Cluster review:** 泡, 泡子, 海盐. **Short gloss review:** 海盐 "Haiyan County".
- **Long-definition reviewer:** these rejections were fixed through the adjudicator: 油泡 (Cantonese note), 泡 (northern-China note), 泡子 (regional note), 海盐 (claim about the county's tidal bore).
- **Example sentences:** the reviewer rewrote 泡子's sentence 0. 泡's classifier and adjective sentences were accepted.
- **Segmentation audit splits:** 上去, 较大, 完了, 有人, 坏了, 才能 ×2, 西亚 (瓦伦西亚), 得很, 成了, 出头, 过得.
  - Residue: after the 过得 split, the resplit produced 过 + 得很, and 得很 was tagged as a particle. It is still a bad segment.
  - gsa gaps: 浙江, 杭州 and 瓦伦西亚 split into single characters. The transliteration characters got imperfect senses: 伦 "order / coherence", 西 "west", 亚 "Asia", 江 "river".
- **Breakdown-senses best guesses (with reviewNotes):**
  - 泡子 泡: tagged "bubble / foam" for the bulb sense; "small lake" also applies.
  - 清寒 清: tagged "pure / uncorrupted" (清贫 reading).
  - 特鲁埃尔 特/尔: no phonetic cluster exists for these characters.
