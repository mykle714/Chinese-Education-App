# Oracle run — shard 3/4 (zh, --new), 2026-12-08 (eighth round)

**Batch (25, all promoted):** 电动玩具, 非必要, 风口浪尖, 风浪板, 食人俗, 高升, 一席话, 主席国, 休假, 休市, 休息室, 休斯顿, 休班, 保管箱, 保育箱, 倒休, 做自己, 传动机构, 克己复礼, 出席, 刺刺不休, 动词结构, 吃穿, 严以律己, 天穿日

**Backup:** `server/backups/det-20261208T104710Z-20261208T104710Z-shard3-4.sql.gz` (restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`)

**Scripts run (oracle export/apply):** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (25), longdef-citations (0 prompts; apply was still run), example-sentences (25), classifier (25: 8 with a classifier), breakdown-senses (25), breakdown-elaboration (25: 11 notes, 14 null), superposition-groups (3 characters: 席, 构, 穿).

**Convergence:** the planner over the batch (`--shard=3/4`) returned 0 prompts across 0 scripts. Promote: the dry run found 25/25 ready, then `--apply` promoted 25/25 with 0 not ready.

**Levels / frequency / classifier (id · difficulty · freq · clf):** 一席话 551·6·3·番; 严以律己 23431·6·2; 主席国 3919·6·2·个; 休假 6859·4·4; 休市 6867·6·3; 休息室 6871·4·4·间个; 休斯顿 6879·6·3; 休班 6887·5·3; 传动机构 9675·6·2·套个; 保管箱 8171·5·3·个; 保育箱 8175·6·2·台个; 倒休 8595·5·3; 做自己 9195·4·4; 克己复礼 10735·6·2; 出席 13099·4·4; 刺刺不休 14167·6·2; 动词结构 15551·6·2; 吃穿 19487·5·4; 天穿日 28719·6·1; 电动玩具 115835·5·3·个件; 非必要 116755·5·3; 风口浪尖 118263·6·3; 风浪板 118323·6·2·块; 食人俗 118607·6·2; 高升 120507·5·3.

**Verification (§5):**
- validations touched since run start: 0.
- Discoverable rows without a 1–6 difficulty: 0.
- Batch rows with a null required field: 0.
- Corpus-wide orphaned breakdown senses: 0.
- Corpus discoverable: 44,442. This is a moving subset.

**Usage:** weekly_all 38% at start → 39% at end (resets 2026-12-14T01:00Z). Not parked, no resume note.

**Content:** no content drops. 食人俗 ("cannibalism custom") is an ethnographic term, not explicit content, so it was kept.

## Review lines
- **A1.5 pronunciation fix:** 传动机构 and 动词结构 had the misplaced diacritic 'goù'. Both were corrected to 'gòu'.
- **CLUSTER REVIEW:**
  - 电动玩具: split into 2 clusters (toy vs Taiwan video game). It could arguably be merged.
  - 克己复礼: one cluster carries the meta-gloss "(any number of possible translations)".
- **SHORT GLOSS REVIEW:** flagged by the script for 休市, 保育箱, 倒休, 传动机构, 动词结构, 天穿日, 主席国, 克己复礼, 严以律己, 风口浪尖. Long definitions for 倒休 and 天穿日 were shortened. 克己复礼 has a noun-style short gloss on a verb-tagged word.
- **Example sentences:** these seg-audit splits were flagged: 才能 (in the 克己复礼 and 严以律己 sentences), 五台, 有礼貌, 从来不, 都会 ×2, 记在心里.
- **BREAKDOWN SENSE REVIEW:**
  - 休斯顿: phonetic transliteration.
  - 出席 / 一席话 / 主席国: 席 has only the "woven mat" sense, with no "seat" sense.
  - 刺刺不休: 刺 was tagged "to stab", but 刺刺 here means talkative.
  - 动词结构: 结 was flagged.
  - 天穿日: 天 was flagged, and 穿 is glossed "to wear" where the word means "pierce".
  - 风口浪尖: 口 was flagged.
- **Breakdown-elaboration:** the validator rejected 4 drafts:
  - 一席话 (invented_imagery) was repaired to the "one sitting of talk" note.
  - 刺刺不休 (folk_etymology) was repaired.
  - 严以律己 (wrong_literal_translation, a skipped 以) was repaired.
  - 高升 (restates_definition) was repaired to null.

## Data-quality issues found (not fixed this round)
- **Misplaced pinyin diacritic 'où':** 2,314 zh rows have the tone mark on u instead of o. Only this batch's 2 rows were fixed (under A1.5). A corpus-wide repair belongs in the numbered-pinyin / pronunciation step.
- **Missing character senses:** 席 has no "seat / sitting" sense, and 穿 has no "pierce" sense.
