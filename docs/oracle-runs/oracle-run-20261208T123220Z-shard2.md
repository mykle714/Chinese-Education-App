# Oracle run 20261208T123220Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The refresh scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261208T123220Z-20261208T123220Z-shard-2-4.sql.gz`
- **Batch (25):** 未必见得, 歌舞升平, 步步高升, 民俗, 法律, 波浪号, 流浪狗, 浪子, 浪费金钱, 浪头, 海浪, 热浪, 物欲世界, 物欲, 玩不起, 玩儿命, 玩儿票, 玩具枪, 玩弄, 玩意, 玩法, 玩物, 玩索, 玩花招, 痛不欲生
- **Scripts run, in planner order:** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (stamped `[]`), example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; apply run to stamp).
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`). On re-run over the batch, the planner returned 0 prompts across 0 scripts.

## Verification (§5)
- Enrichment fields (`partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `difficulty`) are non-null on all 25 rows, and all 25 are discoverable.
- The validations guard check returned no hits.
- `discoverable_without_level` = 0.
- Breakdown sense orphans (corpus-wide) = 0.
- Discoverable zh total is now 44614 of 114701. This counts a moving subset, because the backfill is still running.

## Flags for review
- **SHORT GLOSS REVIEW:** 物欲世界 "materialistic world", 歌舞升平 "peace and prosperity", 玩不起 "to be a sore loser", 玩儿命 "to risk one's life", 玩法 "rules of the game", 痛不欲生 "grief-stricken".
- **CLUSTER REVIEW (4):**
  - 歌舞升平 (59690) is tagged as a verb, but its gloss is a noun phrase.
  - 玩儿命 (72434) is missing the "go all out" sense.
  - 玩意 (72454) needs its neutral-tone reading checked.
  - 玩法 (72458) has its tourism sense merged into "rules of the game".
- **SENSE SPLIT / SENSE RENAMED:** none.
- **Content policy (§3c):** nothing was dropped.
- **Long definitions:** 19 were accepted on the first pass. Six went through retry, and the adjudicator picked the opus draft for all six: 浪子, 浪头, 玩儿命, 玩儿票, 玩物, 玩索. The first 浪子 draft quoted 浪子回头, which contains the headword, so it was reworded.
- **Example sentences:**
  - The reviewer rejected 2 sentences, and both were rewritten:
    - 歌舞升平 "整条街都歌舞升平" (unnatural phrasing) → 那个年代国家太平，京城里一片歌舞升平的景象。
    - 玩法 "知法玩法" (nonstandard) → 这个游戏的玩法很简单，小孩子也能很快学会。
  - The seg audit flagged 3 segments: 多用 (买这么多用不上的东西), 老实说 (别跟我玩花招，老实说吧) and 时常 (爷爷年轻时常在戏园子里玩儿票).
- **Breakdown senses (review notes):**
  - 得 in 未必见得 is a bound verb suffix. It was given the structural-particle label.
  - 起 in 玩不起 is a potential complement. No label fits, so it got "to get up / rise".
  - 意 in 玩意 has lost its own meaning.
  - 玩 in 玩索 means "to savor". It got "to enjoy (as a hobby)".
  - 花 in 玩花招 means "fancy".
  - 子 in 浪子 could be "son" or a suffix.
  - 浪 in 浪费金钱 means "unrestrained".
- **Breakdown elaboration:**
  - 11 notes were drafted (10 image, 1 origin) and 14 words were drafted as "no note".
  - The validator rejected 4 drafts:
    - 玩儿票: `folk_etymology` (the Qing ticket story) → rewritten as an image note.
    - 玩花招: `invented_imagery` (the simile was dropped) → rewritten.
    - 流浪狗 and 痛不欲生: `restates_definition` → no note.
  - Final: 9 image notes written. The other 16 words have no note.
- **Classifiers:**
  - 12 words got one: 民俗 种/项, 法律 条/部/项, 波浪号 个, 流浪狗 只/条, 浪子 个, 浪头 个/排, 海浪 阵/排/道, 热浪 股/阵/波, 玩具枪 把/支, 玩意 个/件, 玩法 种, 玩物 件/个.
  - 波浪号 个 and 浪子 个 are borderline: the prompt reserves 个 for words where it is the dedicated measure word.

## Usage
- weekly_all was 40% at the start and 40.3% (shown as 41%) at round end. The session window was not open.
