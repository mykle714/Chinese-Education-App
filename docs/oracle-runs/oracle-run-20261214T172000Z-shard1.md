# Oracle run — 2026-12-14 16:47Z → 17:20Z (shard 1/2, role NEW, zh only)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-14 16:47Z–17:20Z | ~10% → 9.7% (resets 2026-12-21T01:00Z) | 1 | none |

`five_hour` returned null (no session cap on Ultra). The weekly reading stayed flat. This is expected on Ultra: one 25-word round reads about 0.0% (§6b). Every answer went through `oracle-answers.shard-1-2.jsonl` and none came from the API.
**How the round ended (§6c):** the planner re-run over the batch printed `3 prompt(s) total across 1 script(s)`. All three are `backfill-breakdown-senses` for the known stall trio 扣扣/融融/霍霍 (all-unclustered, never stamped). That counts as converged.

## Backup
`server/backups/det-20261214T164711Z-shard1-2-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (21)
永续 62085 (L5) · 沙袋 62893 (L5) · 油桃 63049 (L5) · 法令纹 63265 (L6) · 法庭 63317 (L5) · 浪迹 64567 (L6) · 浪迹江湖 64569 (L6) · 混迹 65737 (L6) · 汤块 66429 (L5) · 滑块 66831 (L5) · 热水袋 70135 (L4) · 王母娘娘 72371 (L6) · 现今 72695 (L5) · 现如今 72727 (L5) · 生态足迹 73693 (L6) · 略迹原情 74523 (L6) · 当今 74733 (L5) · 痛批 75167 (L6) · 发迹 75711 (L6) · 皮袋 76573 (L6) · 目今 76979 (L6)

**Not promoted:** 扣扣, 融融 and 霍霍 are blocked on `backfill-breakdown-senses`. This is the known all-unclustered stall and will not clear on a re-run.
**Corpus after:** 48,831 discoverable of 114,701 zh.

## Per script
All steps had 0 validator rejections except where a retry is listed under "Uncertain / double-check".
- **dictionary-breakdown (21), process-definitions-array, parts-of-speech (24), word-forms (21), hsk-level (21), frequency-score (21), cluster-definitions (24), long-definitions (24), classifier (21):** all applied.
- **longdef-citations:** 0 prompts; apply ran.
- **backfill-icons:** 法令纹, 热水袋 and 皮袋 were stamped with `iconId` NULL (icons8 had nothing acceptable).
- **example-sentences:** generation → audit (all accepted) → three seg-audit/tagger links (s0, s1, s2). The final apply printed Updated 21, Failed 0.
- **breakdown-senses:** 20 prompts; Updated 20.
- **breakdown-elaboration:** 21 drafts. 10 got notes and 11 got no note. The validator link accepted all 10.
- **superposition-groups:** 0 prompts (38 characters already current); apply ran, 21 of 21 complete.

## A1.5
Every word has a single reading, so no readings changed.

## Review lines (verbatim)
- ⚠ CLUSTER REVIEW 永续 (id=62085): 'sustainable' (modern ESG usage) and 'perpetual' kept together as one idea of lasting continuity; could arguably split
- ⚠ CLUSTER REVIEW 现今 (id=72695): 'modern' kept with 'nowadays' as the same time idea
- ⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept together (其乐融融 = happy and harmonious); could be split.
- ⚠ SHORT GLOSS REVIEW 混迹 (id=65737) [to hold an undeserved post]: 'occupying a position while not deserving it' → 'to coast in office'
- Breakdown sense notes:
  - 混迹 混 = 'mingle among' (could be 'muddle along').
  - 王母娘娘 娘 = honorific, with 'mother' as the closest available label.
  - 现如今 如 = literary 'as of', with no exact candidate.
  - 略迹原情 原 = 'excuse by motive', with 'cause / source' as the closest label.
  - 当今 当 = 'at (the present time)'.
  - 目今 目 = 'eye'.

## Guardrails
- discoverable_without_level = 0.
- The validated-field overwrite query returned no rows.
- Orphaned breakdown senses: 0 at the start, 0 at the end.
- All 21 promoted rows have POS, longDefinition, exampleSentences, frequencyScore and breakdown.

## Content samples
- Sentence, 沙袋: 我不是你的沙袋，别把气都撒在我身上！
- Sentence, 当今 (the archaic His Majesty sense): 这件事要是让当今知道了，我们都得受罚。
- Sentence, 王母娘娘: 在牛郎织女的故事里，是谁把他们分开的？是王母娘娘。
- Breakdown notes:
  - 略迹原情: “Skip the traces, trace the motive”: overlook what someone did and judge them by why they did it.
  - 法令纹: “Law-order lines”: in Chinese face-reading these folds were said to show a person's authority to command.
  - 目今: “Eye now”: whatever is before your eyes at this moment, i.e. the present.

## Uncertain / double-check
- 法庭 classifier [个,家]: 座 or 个 might be better than 家.
- 混迹: the first short gloss went over the 20-character cap and was re-answered as "to coast in office".
- 法令纹: the face-reading origin note is real physiognomy lore and is labelled "said to".

## Content-policy drops
1 drop: 潮吹 (explicit-sexual). It was logged in `server/logs/oracle-concerns.md` and added to `oracle-excluded-words.json`.
