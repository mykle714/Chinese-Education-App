# Oracle run 2026-12-09T03:47:36Z — shard 3/4 (zh, NEW worker)

Single autonomous cron round. zh only. NEW role: §3 refresh was skipped, and this round ran `--new` only.

## Session budget

| Window | Start → end (UTC) | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| (five_hour not reported) | 03:47 → 04:17 | weekly_all 56% → 57% | 1 | none |

**What ended the run:** the §6c convergence gate. Re-running the planner over this batch's word list returned **0 prompts across 0 scripts**. The round stopped after one batch as instructed.

## Backup

`server/backups/det-20261209T034736Z-shard3-4-new-r0347.sql.gz`

Restore: `gunzip -c server/backups/det-20261209T034736Z-shard3-4-new-r0347.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Words (`--new`, batch of 24)

**Promoted (24 of 24):** 千依百顺 · 危境 · 危害性 · 危急 · 危楼 · 危言危行 · 危险品 · 可移植 · 君主制 · 君权 · 问责性 · 地三鲜 · 夫君 · 威玛拼法 · 字汇 · 守土有责 · 安贫乐道 · 家贫如洗 · 专责 · 小鲜肉 · 布拖县 · 平昌县 · 建昌 · 汇总表

**Not promoted:** none.

**Content drops:** none.

**Corpus:** 46,088 zh rows are now discoverable. This is a moving subset, because the backfill is still running.

## Per script

| Script | Rows updated | Notes |
|---|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | all applicable | — |
| cluster-definitions | 24 | There were 4 self-flagged reviews (below). |
| long-definitions | 24 | The 君权 draft was rejected and retried. The adjudicator answer used the wrong format: `{"accept":true}` instead of `{"winner":…}`. The script defaulted to the opus draft, which was the intended text. |
| longdef-citations | 0 prompts | The apply step was run. |
| example-sentences | 24 | The 危境 generator covered only "dangerous situation". The sense-retry added a "venerable old age" sentence: 老先生年过九十，已届危境…. The validator rejected two sentences, and both were rewritten: the 专责 sentence (it used 专责 adverbially) became 处理安全问题是他的专责。, and the 威玛拼法 sentence (it falsely said Wade-Giles spells Beijing "Peking") became a Mao Tse-tung example. Segment splits were reported for 连书, 一二, 完了, 地带 and 有的. |
| classifier | 24 | 危楼 栋/座 · 危险品 种/批 · 地三鲜 道/盘 · 字汇 本/部 · 小鲜肉 个 · 汇总表 张/份 · all others [] |
| breakdown-senses | 24 | Every character was assigned. Review notes cover: 危言危行 (危 = "lofty", which had no candidate), 君主制 主, 问责性 责 = "to reproach; to blame", 地三鲜 地, 守土有责 土, 安贫乐道 乐, 小鲜肉 肉, the transliteration 布拖 布, the place-name elements 平/建, and 汇总表 汇. |
| breakdown-elaboration | 24 | There are 14 notes, all accepted by the validator, and 10 nulls. 威玛拼法 and 布拖县 got "sound" notes. |
| superposition-groups | 4 chars | 危 拼 昌 植 were authored. 昌's middle bar of 曰 is a single-stroke tile, because the detected 口 tile was closed. |

## Uncertain / needs human review

- **平昌县:** the cedict gloss says it is "in Panzhihua". It is actually in **Bazhong**, northeast Sichuan. The wrong location remains in the definitions.
- **危境:** "venerable old age" is a rare literary sense, kept as its own cluster.
- **可移植:** there is no organ-transplant sense; the source only covers software portability.
- **字汇:** the computing sense "character repertoire" is kept separate from "glossary". It could arguably be merged.
- **Segmenter gaps:** proper nouns are split into single characters (四川凉山 → 四/川/凉/山, 沈阳 → 沈/阳, 成都 → 成/都). This forced approximate sense tags (川 "plain / level country", 阳 "sun", 成 "Chengdu (abbr.)"). These words look missing from the segmenter dictionary.
- **布拖县 elaboration:** the "sound" note asserts that 布拖 transliterates a Yi place name. I believe this is correct but have not verified it.

## Verification (§5)

- All 24 rows have non-null partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown and classifier, and a difficulty from 5 to 6.
- `discoverable_without_level` = 0
- validator-reviewed rows moved since run start: 0
- orphaned breakdown senses, corpus-wide: 0
