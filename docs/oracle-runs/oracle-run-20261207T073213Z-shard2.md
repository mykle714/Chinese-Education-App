# Oracle run 2026-12-07T07:32:13Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only; `--discoverable` skipped (owned by another worker).
- **Backup:** `server/backups/det-20261207T073213Z-shard2-new.sql.gz`
- **Batch (25):** 鼻尖, 龙头蛇尾, 什菜, 代写, 作弄, 传写, 元末, 八拜之交, 典, 典雅, 再拜, 分肥, 利什曼病, 加宽, 参拜, 古典乐, 吊具, 吊塔, 吊带, 吊斗, 吊楼, 吊死鬼, 吊环, 吊车尾, 基肥
- **Convergence:** planner re-run over the batch → 0 prompts across 0 scripts.
- **Promotion:** `promote-discoverable.js --apply` → Promoted: 25 | Not ready: 0.

## Scripts run (planner order, export → author → apply)
Full zh manifest for new words, ending with: example-sentences (25 updated), classifier (25 stamped, 10 with a classifier), breakdown-senses (24), breakdown-elaboration (11 notes, 13 null), superposition-groups (24/24, 0-prompt export + apply).

## Review notes
- **CLUSTER REVIEW:** notes raised on 代写, 参拜, 吊带.
- **Long definition:** 古典乐 rejected at first review, retry accepted.
- **Example sentences:** seg-audit splits — 成了 (×2), 坏了, 常用, 不觉, 好用, 长得, 有一点, 得很, 地上, 在地, 人们, 家的. Sense-coverage retries for 典 (ceremony / to pawn) and 吊死鬼 (hanged person / inchworm).
- **Classifiers:** 什菜 盘 · 利什曼病 种 · 古典乐 首 · 吊具 套/个 · 吊塔 座/台 · 吊带 条/副 · 吊斗 个 · 吊楼 座 · 吊死鬼 个 · 吊环 副.
- **BREAKDOWN SENSE REVIEW** (component cluster gaps, candidates for a future cluster pass on the single char):
  - 利什曼病 — 利/什/曼 are phonetic transliteration.
  - 参拜 — 参 has no "pay respects" sense.
  - 古典乐 — 乐 lacks the yuè "music" cluster.
  - 吊斗 — 斗 lacks the dǒu "bucket" cluster.
  - 弄 and 拜 have no clusters at all.
- **Breakdown elaboration:** 八拜之交 rejected (`folk_etymology`); retry accepted: "“Eight bows' friendship”: a bond sealed with formal, repeated bows, making two friends as close as brothers."

## §5 verification
- All 25 rows: discoverable, non-null partsOfSpeech / longDefinition / exampleSentences / frequencyScore / classifier / difficulty; breakdown non-null on 24 (典 is single-char — not applicable).
- Validations overwritten this run: 0.
- `discoverable_without_level`: 0.
- `breakdownSenseOrphan` corpus-wide: 0.

## Incidents
- Blanket-answering the breakdown-elaboration reviewer link overwrote writer answers (Undecided 11); fixed by re-appending writer answers and answering only the review IDs. A harmless stray answer line with an empty key was appended.
- Tagger spec errors (LEN mismatch on a 矿石 sentence; sense index given to candidate-less 吊死鬼) fixed in the spec before apply.
