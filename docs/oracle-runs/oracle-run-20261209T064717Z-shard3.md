# Oracle run 2026-12-09T06:47:17Z — shard 3/4 (zh, NEW worker)

Single autonomous cron round. zh only. NEW role: §3 refresh was skipped, and this round ran `--new` only.

## Session budget

| Window | Start → end (UTC) | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| (five_hour not reported) | 06:47 → 07:20 | weekly_all 59% → 61% (60.6 precise; weekly_scoped 0%) | 1 | none |

**What ended the run:** the §6c convergence gate. Re-running the planner over this batch's word list (`--shard=3/4`) returned **0 prompts across 0 scripts**. The round stopped after one batch as instructed.

## Backup

`server/backups/det-20261209T064717Z-shard3-4-new-r0647.sql.gz`

Restore: `gunzip -c server/backups/det-20261209T064717Z-shard3-4-new-r0647.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Words (`--new`, batch of 24)

**Promoted (24 of 24):** 沉潜 · 油炸鬼 · 潜伏 · 潜力股 · 潜心 · 潜水刀 · 潜水夫症 · 潜水衣 · 潜行 · 潜近 · 潜鸟 · 炸土豆片 · 炸弹之母 · 炸油饼 · 炸裂 · 炸鸡 · 爆炸力 · 王君如 · 当责 · 发语辞 · 百依百顺 · 百老汇 · 盛 · 盛京

**Levels:**
- HSK3: 炸鸡
- HSK4: 炸土豆片
- HSK5: 潜伏, 潜水衣, 炸油饼, 炸裂, 爆炸力, 百老汇, 盛
- HSK6: all other words

**Not promoted:** none.

**Content drops:** none. The batch contained no slurs and no explicit words.

**Corpus:** 46,382 zh rows are now discoverable. This is a moving subset, because the backfill is still running.

## Per script

| Script | Rows updated | Notes |
|---|---|---|
| process-definitions-array, parts-of-speech, word-forms, hsk-level | all applicable | — |
| frequency-score | 24 | 1: 潜水夫症, 潜近, 发语辞. 4: 盛. 5: 炸鸡. 3: 潜伏, 潜力股, 潜水衣, 炸土豆片, 炸油饼, 炸裂, 爆炸力, 百依百顺, 百老汇. 2: all the rest. |
| cluster-definitions | 24 | 沉潜 and 盛 have 4 clusters each. 潜力股 and 潜行 have 2 each. Every other word has 1. |
| long-definitions | 24 | 炸裂's rewrite won adjudication. |
| example-sentences | 24 | The reviewer rejected 2 爆炸力 sentences. One used 爆炸力 for an athlete, where the word is 爆发力. The other was the redundant "爆炸的爆炸力" and its translation did not match. Both were rewritten and accepted. Segment exceptions stored: 上来, 有人, 他用, 可是, 才能 ×2, 地上, 不下, 人们. |
| classifier | 24 | 油炸鬼 [根] · 潜力股 [只] · 潜水刀 [把] · 潜水衣 [件, 套] · 潜鸟 [只] · 炸土豆片 [片, 袋] · 炸弹之母 [枚, 颗] · 炸油饼 [个, 张] · 炸鸡 [块, 份, 只] · all others [] |
| breakdown-senses | 22 | Review notes cover 沉 ("deep / profound"), 鬼 in 油炸鬼, 土 in 土豆, 王君如 (a personal name), 当 in 当责, 发 in 发语辞, and 百老汇 (a transliteration). |
| breakdown-elaboration | 23 | There are 14 notes: 沉潜, 油炸鬼 (origin: the Qin Hui legend, framed as "by legend"), 潜力股, 潜心, 潜水夫症, 潜行, 潜鸟, 炸土豆片, 炸弹之母, 当责, 发语辞, 百依百顺, 百老汇 (sound), 盛京. 沉潜 and 盛京 went over the cap and were shortened. 炸弹之母's draft "Explode shell of mother" was rejected as a wrong literal translation and repaired to "Bomb's mother". 潜近 was rejected as restating the definition and repaired to null. The other 8 words got null. |
| superposition-groups | 0 | All 42 characters were already current, so this step needed no prompts. It was applied anyway to stamp the 23 rows. |

## Uncertain / needs human review

- **盛's primary reading flipped to chéng.** The top-scored cluster is the ladle/fill sense ("to ladle / fill (a bowl)"), so the pipeline now shows 盛's primary reading as chéng (cheng2). shèng ("flourishing") is arguably the more common reading for a standalone headword. Worth a human look.
- **炸 shows the wrong gloss.** In every 炸-word, the character breakdown glosses 炸 as "(coll.) to blanch (a vegetable)". breakdown-senses never asked about 炸, so the per-character gloss is the wrong sense for 炸鸡, 炸裂, 爆炸力 and the rest. The fix belongs in 炸's own clusters or gloss (a character-level row), not in this batch.
- **潜 has no sense tag.** In every 潜-word, the breakdown shows 潜 as "hidden" with no `[sense]`, so it was never disambiguated, even where it means "to dive / submerge" (潜水, 潜鸟).
- **炸土豆片's pinyin is shown as "zhá tǔ doù piàn".** The diacritic is misplaced on doù. This is the known corpus-wide pinyin bug.
- **成了 was tagged "to be done"** in a segment-tagger answer. The fit is imperfect.
- **Breakdown sense picks that only fit loosely:**
  - 王/君/如 in 王君如 (a personal name)
  - 百/老/汇 in 百老汇 (a transliteration)
  - 鬼 → "ghost / spirit" in 油炸鬼 (the name is a corruption of 桧)
  - 当 → "to manage / be in charge" in 当责
- **当责 note claims a coinage.** It says the word was coined for English "accountability", which is a Taiwanese management-term coinage; worth a spot-check.

## Verification (§5)

- 0 of 24 rows are incomplete, and all 24 are discoverable. Every row has POS, clusters, long definition, 3 example sentences, frequency score, and a difficulty from 3 to 6.
- validator-reviewed rows moved since run start (`validations."createdAt" > 06:47Z`): 0
- `discoverable_without_level` = 0
- Cross-row drift and orphaned breakdown senses: none reported by the planner.
- weekly_all 61% (60.6) at end.
