# Oracle run 20261205T153220Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (id % 4 = 2) |
| Batch (24) | 载客量, 载货, 载运, 载重能力, 转载, 开裂, 除此之外, 电抗器, 首鼠两端, 骨裂, 麦纳玛, 鼠, 鼠年, 一把年纪, 下寒武, 二把刀, 个把, 伤寒症, 元太祖, 刑事局, 刑事犯, 刑名, 刑天, 刑房 |
| Backup | `server/backups/det-20261205T153220Z-20261205T153220Z-shard2-new.sql.gz` (taken at round start; since pruned by shard 3's `det-20261205T154720Z-20261205T154720Z-shard3-new.sql.gz`, because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 24/24 promoted; 0 not ready |
| Content-policy drops | **高贵鸡** (id 120790): dropped before export. It is a slur, and its only sense is derogatory. Logged in `server/logs/oracle-concerns.md` and added to `shared/oracle-excluded-words.json`. |
| Usage at end | weekly_all 62% (61.1%), resets 2026-12-07 01:00 UTC |

## Steps run
process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (reviewer chain), longdef-citations, example-sentences (24/24, with the generate → reviewer → seg-audit → tagger links), classifier (6 words got one, 18 got none), breakdown-senses (21/21), breakdown-elaboration (23), superposition-groups (0 prompts; applied to stamp; 48 characters were already current).

## §5 verification
- Validations overwritten since the run started: **0**
- discoverable_without_level: **0**
- Orphaned breakdown senses (corpus-wide): **0** (no rise)
- Null required fields in the batch: **0**. Empty senseDict/posDict in the batch's sentences: **0**
- Corpus: 39,231 zh rows discoverable (a moving subset of 114,701)

## Breakdown elaboration
- Drafts: 7 notes and 16 no-note.
  - Image: 一把年纪, 伤寒症, 元太祖, 电抗器.
  - Origin: 首鼠两端.
  - Sound: 麦纳玛, and 下寒武 (where 下 means "lower" and 寒武 spells out "Cambrian").
- The validator accepted all 7.
- 二把刀 and 刑天 were deliberately left with no note: their origins are disputed.

## Items for human review
- **Cluster review flags:** 刑房, 转载, 开裂, 电抗器, 鼠.
- **Short gloss review:** 刑名 is shown as "Xing-Ming school". It also carries the penalty-name sense.
- **Long definitions:** the 鼠 and 鼠年 long definitions were shortened to fit the 200-character cap.
- **Segmentation audit:** 10 tokens were split across 10 of the 72 audited sentences: 的话, 多大, 用法, 有了, 机会, 坏了, 你等, 得很, 得了, 才能.
- **Breakdown-senses review notes:**
  - 把 in 一把年纪, 个把 and 二把刀.
  - 刑 in 刑天, and 刑 in 刑房 (tagged with the torture sense).
  - 载 in 转载 (zai3; the shipment sense is zai4).
  - 抗 in 电抗器; 首 in 首鼠两端; 能 in 载重能力.
  - 麦纳玛 is a transliteration, so its character labels are best guesses.
- **Multi-sense example sentences:** 刑名, 刑房, 转载 and 开裂 carry the `sense` field.
