# Oracle run 20261209T235057Z — shard 1/4, zh, NEW

- **Scope:** zh `--new --shard=1/4` (the --discoverable scope is owned by another worker)
- **Backup:** `server/backups/det-20261209T231717Z-shard1-r2317d9.sql.gz`
- **Batch (23):** 避雷器, 闪避, 闲心, 闲职, 闲杂, 闲, 闲来无事, 闲书, 附件, 附加元件, 附和, 附属, 附带, 附会, 附耳, 附设, 附录, 雅各, 三更, 下死劲, 不来梅港, 丹布朗, 乘人之危
  - 监禁 and 霍霍 were excluded because they are known breakdown-senses all-unclustered stalls.
- **Usage:** weekly_all was 79% at the start and 80% at the end (cap 85%).

## Steps run (each was exported, answered and applied)
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (0 prompts; apply was run), example-sentences (23), classifier, breakdown-senses (20 prompts), breakdown-elaboration (13 notes, 9 NULL), superposition-groups (1 prompt, for the new component 朗; tiles 良-top / 良-bottom / 月).

- **Classifiers:** 附件 → 个/份; 附录 → 个/篇; 闲书 → 本; 避雷器, 闲职 and 附加元件 → 个. The other 17 got none.
- **Convergence:** the final planner run over the batch printed "0 prompt(s) total across 0 script(s)".

## Promotion
`promote-discoverable.js --apply`: Considered 23, Promoted 23, Not ready 0.

## §5 verification
- Batch: 23 rows discoverable, 0 enrichment columns NULL.
- 0 validations rows on the batch.
- Discoverable rows without a difficulty: 0.
- The planner reported no cross-row drift.

## Review flags
- **Short glosses to review:** 三更 ("third night watch"), 附会 ("to embellish"), 不来梅港, 丹布朗, 乘人之危, 闲杂, 附耳.
- **Example sentences for 避雷器:**
  - Sentence 1 was replaced because "屋顶上装…" kept segmenting as 屋顶/上装. The new sentence is 这座楼的楼顶装了避雷器。
  - Sentence 3 was flagged at 电/线上, and the resplit gave 电线/上.
  - Tagger prompt 61a27fee1424054a, left over from the replaced sentence, was left unanswered on purpose.
- **Segments flagged by the seg-audit:** 别看, 得很, 要有, 家小, 没人住, 线上.
- **Breakdown-sense approximations (each has a reviewNote):**
  - 下 in 下死劲
  - 来 in 不来梅港 and 闲来无事
  - 丹 and 布 in 丹布朗 (transliteration)
  - 雷 ("thunder" for lightning)
  - 和 in 附和
  - 会 in 附会
- **Breakdown-elaboration:** the validator accepted all 13 notes. Sound notes were written for 不来梅港, 丹布朗 and 雅各.
- **Content drops:** none.
