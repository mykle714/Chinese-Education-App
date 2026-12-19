# Oracle run 2026-12-08T12:17Z → 12:49Z (shard 1/4, zh, NEW worker)

**Scope:** zh only. This was the NEW worker, so it ran `oracle-plan.js --new --shard=1/4`. The `--discoverable` scope was skipped as instructed. The round covered one batch of 23 words. 监禁 stays out of every batch because of the breakdown-senses all-unclustered stall.

**Ended by:** §6c convergence. Re-running the planner on the batch's own word list returned 0 prompts across 0 scripts. This was a single round, as instructed.

**Backup:** `server/backups/det-20261208T121716Z-shard1-r1217d8.sql.gz`

**Budget at end:** weekly_all 41% (resets 2026-12-14T01:00Z). The five-hour window was not open.

## Words promoted (23 of 23)

| id | word | pronunciation | level |
|---|---|---|---|
| 6857 | 休伊特 | xiū yī tè | 6 |
| 6861 | 休兵 | xiū bīng | 6 |
| 6869 | 休怪 | xiū guài | 5 |
| 6873 | 休想 | xiū xiǎng | 5 |
| 6877 | 休整 | xiū zhěng | 5 |
| 6881 | 休会 | xiū huì | 5 |
| 6885 | 休氏树莺 | xiū shì shù yīng | 6 |
| 6897 | 休养生息 | xiū yǎng shēng xī | 6 |
| 10733 | 克己 | kè jǐ | 5 |
| 11681 | 公休日 | gōng xiū rì | 5 |
| 13981 | 利己主义 | lì jǐ zhǔ yì | 6 |
| 14189 | 刺穿 | cì chuān | 5 |
| 14317 | 前备箱 | qián bèi xiāng | 5 |
| 15281 | 助手席 | zhù shǒu xí | 5 |
| 19457 | 吃席 | chī xí | 5 |
| 27893 | 大朱雀 | dà zhū què | 6 |
| 30505 | 威福自己 | wēi fú zì jǐ | 6 |
| 36145 | 工具箱 | gōng jù xiāng | 4 |
| 36333 | 巨嘴鸟 | jù zuǐ niǎo | 5 |
| 36341 | 巨峰 | jù fēng | 6 |
| 36345 | 巨款 | jù kuǎn | 5 |
| 36373 | 巨野 | jù yě | 6 |
| 36377 | 巨集 | jù jí | 6 |

**Corpus after the round:** 44,589 of 114,701 zh rows are discoverable. This subset is still moving: the backfill is ongoing.

## Exclusions
- **巨乳** was dropped as explicit-sexual. It was added to `oracle-excluded-words.json` and `oracle-concerns.md`.

## Per script
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations: all clean.
- **long-definitions:** 克己's first draft cited a chengyu that contains the headword. The reviewer path caught it and the replacement was applied (the adjudicator returned `{"winner":"opus"}`).
- **example-sentences:** 23 updated. One was flagged and repaired: 休兵 sentence 1 ("将军派出休兵") was rejected as unnatural and rewritten as a "rested troops" sentence.
- **classifier:** 10 rows got a classifier and 13 got none. 只 went to the birds. 个 went to 公休日, 前备箱, 助手席, 工具箱 and 巨集; these are borderline under the prompt's rule. 巨峰 got 颗/串 and 巨款 got 笔.
- **breakdown-senses:** 23 of 23 updated.
- **breakdown-elaboration:** 11 notes were kept and 12 rows got no note. 休氏树莺's note was rejected because it claimed 氏 is phonetic; it was repaired to "休 = sound for Hume, 氏 = surname marker". The 2-character cap was 100.
- **superposition-groups:** 0 prompts, and all 23 rows were already current.

## Flags for human review
- **休氏树莺** example sentence 0: the segment "小的" has no sense tag, because neither candidate cluster fit. Its seg-audit was answered `[]`.
- **Breakdown-senses review notes:**
  - 休伊特 and 休氏 are transliterations, so a per-character sense doesn't apply.
  - 主义 is an -ism suffix.
  - 备, 福 and 峰 had weak cluster fits.
  - 养 and 生 in 休养生息 had weak cluster fits.
- **Breakdown glosses:**
  - 助手席's breakdown shows 手 = "skilled worker".
  - 刺穿's 穿 = "to wear" has no sense tag. The right gloss is "to pierce through".

## Verification (§5)
- All 23 rows are discoverable, and none is missing POS, long-def, example sentences, frequency, breakdown or difficulty.
- 0 reviewed fields moved.
- 0 discoverable rows lack a level.
- 0 rows have an orphaned breakdown sense, corpus-wide.
