# Oracle run 20261208T033220Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The --discoverable scope was skipped (NEW-role worker).
- **Backup:** `server/backups/det-20261208T033220Z-20261208T033220Z-shard2-new.sql.gz`
- **Batch (25):** 缩成一团, 缩减, 缩略语, 缩紧, 缩语, 老舍, 胶鞋, 自流井, 舍人, 舞文弄墨, 草鞋, 万人敌, 着墨, 制鞋工人, 解压缩, 词人墨客, 豆豆鞋, 货物运输, 费舍尔, 宾主, 宾得, 宾果, 宾至如归, 宾阳县, 轻敌
- **Content policy (§3c):** no drops.
- **Result:** the planner converged at 0 prompts across 0 scripts. **25/25 promoted**, 0 not ready.

## Steps
All manifest steps ran export → oracle answer → apply in planner order, through example-sentences, classifier, breakdown-senses and breakdown-elaboration. superposition-groups had 0 prompts (all 47 characters were already current), and the apply stamped 25/25.

## Review items
- **Example sentences:**
  - The reviewer rejected two sentences for unnatural_phrasing. Both replacements were accepted:
    - 着墨 → 作者在这一段里重点【着墨】于家乡的河
    - 宾主 → 晚宴上，【宾主】谈得很愉快
  - The seg-audit flagged 的话 (话剧), 我去 (twice), 里人, 成了, 得很, 多个, 个人 and 才能.
  - ⚠ Missed by the seg-audit: 西湖边 was split as 西 + 湖边. The transliterated 广西 was split as 广 + 西, and both pieces were tagged with no sense.
- **Classifiers:** 7 of 25 words got one, the other 18 got [].
  - 缩略语 and 缩语: 个
  - 胶鞋, 草鞋 and 豆豆鞋: 双/只
  - 制鞋工人: 名/个
  - 舍人: 位/名
- **Breakdown-senses (reviewNotes):**
  - Phonetic characters: 费舍尔 (all three), 宾得 and 宾果.
  - Place-name characters: 宾阳县.
  - Closest-candidate picks:
    - 舍 in 老舍 (pen name) and in 舍人 (household retainer)
    - 客 in 词人墨客
    - 主 = host in 宾主
    - 一 in 缩成一团
- **Breakdown-elaboration:**
  - Image notes (14): 缩成一团, 缩略语, 缩语, 自流井 (brine wells), 舍人, 舞文弄墨, 草鞋, 万人敌, 着墨, 解压缩, 词人墨客, 豆豆鞋, 宾至如归.
  - Origin note: 老舍.
  - Sound notes: 费舍尔, 宾得, 宾果.
  - The other 7 are null.
  - The validator rejected 轻敌 for restates_definition, and the retry answered null.

## Verification
- `discoverable_without_level` = 0.
- In the batch, all 25 rows are discoverable and have non-null POS, longDefinition, exampleSentences, frequencyScore, breakdown and difficulty.
- Reviewed-field guard: 0 hits.
- Breakdown orphans (corpus-wide) = 0.
- Usage at the end: weekly_all 30%. five_hour is null.
