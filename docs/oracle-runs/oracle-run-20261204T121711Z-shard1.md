# Oracle run 20261204T121711Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T121713Z-20261204T121711Z-shard1-4-new.sql.gz`. It was taken before any write. By the end of the round it had already been rotated out by shard 3's `det-20261204T124712Z-shard3-new.sql.gz`, because `backup-det.sh` keeps `DET_BACKUP_KEEP=1`.
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 助教, 助理, 助记方法, 助选, 吃空额, 差额, 乐于助人, 济助, 营业额, 发行额, 空额, 自助游, 金额丝雀, 额外, 额定值, 额比河, 额叶, 黑额伯劳, 一脉相承, 不足齿数, 中控面板, 主显节, 包承组, 协和飞机, 协理
- **End condition (§6c):** planner re-run over the batch → 0 prompts across 0 scripts
- **Promoted:** 25 / 25 (`promote-discoverable.js --apply`)

## Scripts run
numbered-pinyin · dictionary-breakdown · process-definitions-array · parts-of-speech · hsk-level · word-forms · frequency-score · cluster-definitions · long-definitions · longdef-citations · example-sentences · classifier · breakdown-senses · breakdown-elaboration · superposition-groups (2 prompts, for 显 and 齿; 25/25 word rows complete)

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25 / 25 |
| Batch rows with a null enrichment field | 0 |
| Corpus discoverable rows without a 1–6 difficulty | 0 |
| Reviewed (`approve`/`flag`) rows touched by this round | 0 |
| Corpus-wide rows with an orphaned breakdown sense | 0 |
| Long definitions citing a phrase that contains the headword | 0 |

## Notes and flags
- **Readings / glosses:**
  - 协理's short gloss needed the object form `{"gloss": …}`.
  - 发行额's long definition went to the adjudicator, which picked the opus draft.
  - 额比河's reading was repaired.
- **Content to review:**
  - **Word-forms are out of date:** 差额's word form is "balance" but its first definition is "difference". 中控面板's word form is "center console" but its first definition is "central dashboard".
  - **Part-of-speech oddities:** 吃空额 has a noun-like gloss on a verb word, 自助游 is tagged noun + verb, and 一脉相承's example sentences tag it as a verb.
  - 包承组 is obscure and looks like a variant of 包乘组 (train/flight crew contracting).
  - CLUSTER REVIEW flags were raised on 差额 and 额比河.
- **Example sentences (25 updated):**
  - **Segmentation audit:** it split 头上 (金额丝雀), 线上 (黑额伯劳), 天车 (额比河), 就是 (乐于助人) and 什么的 (额叶).
  - **Segmentation gap:** 新疆 segments as 新 + 疆, which suggests it is not a headword. Both halves were tagged as nouns.
- **Breakdown senses:**
  - **承 has no matching cluster:** 一脉相承 and 包承组 show the legendary-emperor gloss ("Cheng (c. 2000 BC) …") instead of "to inherit / undertake". 承's clusters need an "inherit / carry on" sense.
  - **Phonetic or opaque characters:** 额比 in 额比河 is a transliteration, and 伯劳 in 黑额伯劳 is an opaque bird name.
  - 乐于助人's 于 is tagged "to; toward; regarding".
- **Breakdown elaboration:**
  - 10 notes: 9 images plus 1 sound note (额比河). The other 15 are null.
  - **Validator rejections:**
    - 不足齿数 was rejected for `folk_etymology` (the claim that the "rank" sense came from "teeth in a row"). Its repair, based on the classical sense "to rank among", was accepted.
    - 包承组 was rejected for `factual_error` (a train example guessed beyond the definition). The repair is null.
- **Superposition:**
  - 显: the 日 tile is kept whole, and 业 is split left (vertical + dot + base bar) / right (vertical + dot).
  - 齿: 止, 人 and 凵 form one tile each.
- **Classifiers:**

  | Word | Classifiers |
  |---|---|
  | 中控面板 | 块 |
  | 助教 | 位, 名, 个 |
  | 助理 | 位, 名, 个 |
  | 助记方法 | 种, 个 |
  | 包承组 | 个 |
  | 协和飞机 | 架 |
  | 协理 | 位, 名 |
  | 空额 | 个 |
  | 金额丝雀 | 只 |
  | 额比河 | 条 |
  | 黑额伯劳 | 只 |
  | all others | none |
- **§3c drops:** none.
- **Usage at end:** weekly_all 33% (resets 2026-12-07).
- **Oracle disclosure:** every answer, validator verdict included, was authored by the same model that wrote the drafts.
