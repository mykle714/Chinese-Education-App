# Oracle run 20261205T143209Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (id % 4 = 2) |
| Batch (25) | 玛仁糖, 玛卡, 玛家, 玛纳斯河, 玛丽, 玛丽苏, 由此看来, 竹鼠, 米奇老鼠, 自沉, 裂化, 裂解, 裂谷热, 西格玛, 货载, 贵人, 贵南, 贵圈真乱, 贵州省, 贵德, 贵族, 贵格会, 贵港市, 身败名裂, 载人 |
| Backup | `server/backups/det-20261205T143210Z-20261205T143209Z-shard2-new.sql.gz` (taken at round start; since pruned by shard 0's `det-20261205T150215Z-shard0-refresh.sql.gz`, because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 61% |

## Steps run
frequency-score, cluster-definitions, long-definitions (reviewer + adjudicator chain), citations (0-prompt export, then apply), process-definitions, parts-of-speech, HSK, numbered-pinyin, dictionary-breakdown, example-sentences (25/25, with the segmentation audit and sense tagger), classifier (5 words got one, 20 got none), breakdown-senses (25), breakdown-elaboration, superposition-groups (0 prompts; applied to stamp).

## §5 verification
- Validations overwritten: **0**
- discoverable_without_level: **0**
- Orphaned breakdown senses (corpus-wide): **0**
- Null required fields in the batch: **0**; frequencyScore drift in the batch: **0**
- Corpus: 39,136 zh rows discoverable (a moving subset of 114,701)

## Breakdown elaboration
- Drafts: 9 sound notes, 8 image notes, 8 no-note.
- The validator accepted 16 of 17. It rejected 玛家's sound note ("spell out Machia", where Machia is only the romanization of 玛家). The note was repaired to "a sound-spelling of a local indigenous place name", and that version was accepted.

## Items for human review
- **Cluster review:**
  - 玛丽: the "Mali" gloss was kept in the name sense.
  - 贵人: the modern "benefactor / helpful patron" sense is missing from the source glosses.
  - 贵圈真乱: tagging it as an interjection is a judgement call.
- **Long-definition reviewer:** these rejections were repaired within the chain:
  - 玛丽: restates_gloss.
  - 贵族: covers_other_sense; the retry was also shortened.
  - 米奇老鼠: complex_language.
- **Segmentation audit:** flagged 都会 and 表里 (sentence 1), 河流 (sentence 2), and 里加, 起来 and 得了 (sentence 3).
  - The segmenter splits proper nouns into single characters: 新疆, 贵阳, 西宁, 广西, 公谊会, 宾夕法尼亚州, 轻油, 南宁.
- **Sentence-tagger quality:** the first sentence-tagging pass used a label-splitting helper that miscounted labels containing semicolons. It was fixed before sentences 2 and 3. Sentence-1 sense tags for keys with semicolon labels may be off by one label, so spot-check the sentence-1 senseDicts in this batch.
- **Breakdown-senses:** characters used as transliterations or in place names had no fitting cluster, so a best guess was stored with reviewNotes:
  - 卡 in 玛卡; 家 in 玛家; 纳 in 玛纳斯河
  - 丽 in 玛丽 and 玛丽苏
  - 米 and 奇 in 米奇老鼠
  - 格 in 西格玛 and 贵格会; 西 in 西格玛
  - 贵 in the place names
