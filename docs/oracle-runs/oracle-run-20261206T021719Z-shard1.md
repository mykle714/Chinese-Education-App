# Oracle run 20261206T021719Z (shard 1/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 1/4 (id % 4 = 1) |
| Batch (25) | 激进武装, 火舌, 牛舌, 独创, 球杆, 环境创设, 白喉杆菌, 白腰雪雀, 皮尔森, 知府, 空拍, 笔杆, 细腰, 结核杆菌, 县府, 总统府, 翻拍, 肉毒杆菌, 腰子, 腰板, 腰杆子, 腰部, 腰骨, 自创, 自拍 |
| Backup | `server/backups/det-20261206T021719Z-shard14-new.sql.gz` (taken at round start; since pruned by shard 3's `det-20261206T024717Z-…-shard3-new.sql.gz`, because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 72% (resets 2026-12-07T01:00Z); five_hour not reported |

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, HSK, frequency-score, cluster-definitions (25), long-definitions (25), longdef-citations (nothing to do), example-sentences (25/25, with the segmentation audit and sense tagger), breakdown-senses (24), breakdown-elaboration (25). The planner re-run then unblocked three more:
- process-definitions-array (17 words; short lead glosses generated for 独创 "to innovate", 笔杆 "pen shaft", 翻拍 "to remake")
- classifier (25: 12 got one, 13 got none)
- superposition-groups (0 prompts; applied to stamp)

## §5 verification
- Validations overwritten: **0**
- discoverable_without_level: **0**
- Orphaned breakdown senses (corpus-wide): **1 → 0**
- Null required fields in the batch: **0**
- frequencyScore drift in the batch: **0**
- Corpus: 40220 zh rows discoverable (a moving subset)
- Planner drift (corpus-wide): sentenceSenseOrphan 137. It needs a reconcile pass, which is outside the NEW role.

## Breakdown elaboration
- Drafts: 1 sound note (皮尔森), 17 image notes, 7 no-note (牛舌, 独创, 县府, 腰部, 腰骨, 自创, 自拍).
- The validator accepted 17 of 18. It rejected 火舌's note "Fire tongue" (restates_definition: it is exactly "tongue of flame"). The repair is no note.

## Items for human review
- **Breakdown-sense best guesses (a better character sense is missing):**
  - 装 in 武装 is tagged "to install / fit".
  - 核 in 结核 is tagged "fruit pit / stone".
  - 翻 in 翻拍 is tagged "to turn over" (here it means "re-").
  - 总统 is tagged "overall" + "unify".
  - 皮尔森 is a phonetic transliteration.
- **Cluster review:**
  - 球杆 has an "also written" gloss.
  - 白喉杆菌 has the cedict misspelling "Klebs-Loeddler".
  - 空拍 is missing the music "rest beat" sense.
  - 笔杆's metonym "pen" could be merged.
  - 细腰's coffin-joint sense is rare.
  - 翻拍's remake/adaptation senses could be merged.
  - 肉毒杆菌 is missing the "Botox" sense.
- **Segmentation audit:** 原/版 was left split in 这部翻拍比原版还好看. 翻拍 sentence 0 was regenerated as a noun use.
- **Classifier judgement calls:** 激进武装 → 支. 腰子 → 个/对. 腰骨 → 节/块. 自拍 → 张. 翻拍 → 部.
