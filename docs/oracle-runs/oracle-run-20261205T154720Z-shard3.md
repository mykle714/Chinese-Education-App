# Oracle run 20261205T154720Z (shard 3/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 3/4 (id % 4 = 3) |
| Batch (25) | 初探, 皮埃尔, 直系祖先, 石刑, 石洞, 祖国, 祖母绿, 祖系, 祖鲁, 私盐, 第一把手, 紧密织物, 紧巴巴, 紧急, 紧接, 紧追, 肉刑, 脑子有泡, 自由刑, 花把势, 着紧, 藏经洞, 苏维埃, 见仁见智, 软磨硬泡 |
| Backup | `server/backups/det-20261205T154720Z-20261205T154720Z-shard3-new.sql.gz` (taken at round start; since pruned by shard 1's `det-20261205T161711Z-shard1-4-new.sql.gz` because KEEP=1 is shared; no surviving copy) |
| Convergence | planner re-run over the 24 enriched words: **0 prompts across 0 scripts** |
| Promotion | 24/25 promoted. 初探 is not ready (breakdown-senses): the known structural residual, because its characters are unclustered |
| Content-policy drops | none |
| Usage at end | weekly_all 62% (61.4%), resets 2026-12-07 01:00 UTC |

## Steps run
process-definitions-array, parts-of-speech, word-forms, numbered-pinyin, dictionary-breakdown, hsk-level, frequency-score, cluster-definitions, long-definitions (reviewer chain), longdef-citations, example-sentences (24/24, with the generate → reviewer → seg-audit → tagger links), breakdown-senses (23), breakdown-elaboration, superposition-groups (0 prompts; applied to stamp; 48 characters were already current), classifier (5 words got one, 19 got none; it became pending on the first re-plan).

## Data edits before enrichment
- §A1.5 most-popular-reading check: 肉刑 (id 88935) pronunciation set to `ròu xíng`.

## §5 verification
- discoverable_without_level: **0**
- Validations created since the run started: **0**
- Cross-row drift in the batch: none reported by the planner
- Corpus: 39,255 zh rows discoverable (a moving subset of 114,701)

## Breakdown elaboration
- Drafts: 14 notes and 10 no-note.
  - Image: 祖国, 私盐, 第一把手, 肉刑, 脑子有泡, 自由刑, 花把势, 藏经洞, 软磨硬泡.
  - Origin: 见仁见智.
  - Sound: 皮埃尔, 祖母绿 (Persian/Arabic zumurrud), 祖鲁, 苏维埃.
- The validator accepted all 14.
- 着紧 was deliberately left with no note: 着 is dialectal here, and the origin is unclear.

## Items for human review
- **Example sentences:**
  - Rewritten: 祖系, 紧急, 见仁见智.
  - Sense tags added: 紧接 (immediately adjacent); 着紧 (urgent / in a hurry); 着紧 (intimate with someone).
  - Sentence 7504877b, 直系祖先, "他是孔子的直系祖先，还是只是同姓？", reads oddly: it says ancestor where descendant is meant. It passed review and was left in place.
- **Segmentation audit:** flagged 花都, 得了, 除了, 好不好 (×2), 人才, 人们, 要得, 须发. The single-character mis-splits 瑞/金 and 敦/煌 can't be flagged.
- **Breakdown-senses review notes:**
  - Transliteration characters got the nearest label: 皮/尔 (皮埃尔), 维 (苏维埃), 鲁 (祖鲁, phonetic).
  - Lexicalized pieces got the nearest available sense: 把势 (花把势), 把手 (第一把手).
  - 着 in 着紧 is dialectal, so its sense is uncertain.
- **POS / clusters:** 着紧 (dialectal second sense), 见仁见智 (approximate POS), 紧接 (time vs space split).
- **Blocked:** 初探 is never stamped by breakdown-senses because its characters are unclustered. It needs the components clustered first.
