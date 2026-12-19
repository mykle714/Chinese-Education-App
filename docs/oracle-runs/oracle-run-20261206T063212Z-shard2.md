# Oracle run 20261206T063212Z — shard 2/4, zh NEW

- **Scope:** zh `--new`, shard 2/4, one round. Batch r0632 (25): 阿松森岛, 阿森, 阴森, 集电杆, 雪亮, 零备件, 零和, 零工, 零数, 零星, 零用金, 零码, 零花钱, 零钱, 零点, 电杆, 非政府, 点亮, 点头哈腰, 鼓舌, 龙舌兰, 一炮而红, 下决心, 久别, 久留
- **Backup:** `server/backups/det-20261206T063215Z-20261206T063212Z-shard2-new.sql.gz`. Another shard's backup may prune it later (KEEP=1 is shared across shards).
- **Outcome:** CONVERGED. Planner re-run over the batch returned 0 prompts across 0 scripts. Promoted 25/25 (dry run first, then `--apply`).
- **Usage at end:** weekly_all 75.8% (cap 85%), resets 2026-12-07T01:00Z.

## Script notes
- **frequency-score:** 25 applied.
- **cluster-definitions:** 25/25.
  - Multi-sense words: 雪亮, 零钱, 零点, 龙舌兰.
  - For review: 零数 "remainder" is only approximate. 点亮 has "light a blaze" merged into its main sense.
  - 阿森's reading was corrected to a1 sen1.
  - Import defect: 阿松森岛's pinyin is missing the leading tone (`a sōng sēn dǎo`).
- **long-definitions:** 25/25 accepted. citations: 0 prompts, and the apply stamped the rows.
- **example-sentences:** 75/75 accepted by the reviewer.
  - Seg-audit splits: 线上 (×3), 十六, 在台, 都会, 完了, 才能, 得到, 美的, 顶上. In total, 11 segment exceptions were stored on 11 of 75 sentences.
  - Segmenter issue: longest-match split 三十六 as 三/十六, and after the audit split it became 三十/六. The audit can only split, never merge, so a numeral can't be fixed there.
- **classifier:** 7 of 25 have a classifier: 集电杆 根, 电杆 根, 零备件 个/件, 零工 份, 零用金 笔, 零花钱 笔, 龙舌兰 株/棵.
- **breakdown-senses:** 25 updated. Review notes:
  - Transliteration: 松/森 in 阿松森岛 and 森 in 阿森. None of these characters has a "transliteration" cluster.
  - 哈 in 点头哈腰 (meaning "to stoop") has no matching cluster. It was tagged with "ha! (laughter)" as a placeholder.
  - 鼓 in 鼓舌 was tagged "to rouse" as the closest match.
- **breakdown-elaboration:** 21 notes were drafted and the reviewer accepted 15.
  - Rejected and rewritten as null: 点亮, 电杆, 零工, 零码 (they restated the definition) and 阴森 (wrong reading of 森).
  - 点头哈腰 was rejected for commenting on the gloss. The repair dropped the aside and was accepted.
  - 久别, 久留, 零数 and 非政府 got no note on the first draft.
  - 阿松森岛 and 阿森 are "sound" notes.
- **superposition-groups:** 0 prompts. All 43 characters were already current, and the apply stamped 25/25.

## Checks
- **§5:** no validations were touched. discoverable_without_level = 0. Batch null check: 25 discoverable, 0 missing. Orphaned breakdown senses corpus-wide: 0.
- No content-policy drops.

## Data gaps to fix upstream
- Character clusters lack a transliteration sense for 松 and 森. 哈 lacks "to bend/stoop" (as in 哈腰).
