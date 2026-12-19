# Oracle run 20261208T113216Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The refresh scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261208T113216Z-20261208T113216Z-shard-2-4.sql.gz`
- **Batch (25):** 升号, 升高, 古玩, 大浪, 定律, 小升初, 尾矿库, 峰峰矿区, 律法, 微升, 心律不齐, 必修, 必胜客, 必得, 必死之症, 必然王国, 必经之路, 性欲, 性玩物, 欲火, 推升, 摩尔定律, 新浪, 时俗, 有求必应
- **Scripts run, in planner order:** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (0 prompts; apply run to stamp), example-sentences, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; apply run to stamp), classifier (surfaced by the planner re-run).
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`). On re-run over the batch, the planner returned 0 prompts across 0 scripts.

## Verification (§5)
- Enrichment fields (`partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `definitionClusters`, `breakdown`) are non-null on all 25 rows.
- The validations guard check returned no hits. None of the batch rows has a validations row.
- `discoverable_without_level` = 0.
- Breakdown sense orphans (corpus-wide) = 0. `frequencyScore` drift in the batch = 0.
- Discoverable zh total is now 44516 of 114701. This counts a moving subset, because the backfill is still running.

## Flags for review
- **SHORT GLOSS REVIEW:** 11 lines from process-definitions:
  - 定律 (32198), 小升初 (34182), 峰峰矿区 (35714), 必修 (40726), 必然王国 (40742), 必经之路 (40746), 推升 (47618), 摩尔定律 (48574), 新浪 (51542), 时俗 (52990), 有求必应 (54594).
  - 定律 also carries the extra "rule of thumb" sense line.
- **CLUSTER REVIEW:** 小升初 (34182). The short gloss "primary to middle" is terse; check that it reads clearly on the card.
- **SENSE SPLIT / SENSE RENAMED:** none.
- **Content policy (§3c):** 性欲, 性玩物 and 欲火 were kept as clinical or standard vocabulary. Nothing was dropped.
- **Example-sentence seg audit (segment exceptions):**

  | Word | Offending segment |
  |---|---|
  | 律法 | 的话 |
  | 性玩物 | 成了 |
  | 有求必应 | 坏了 |
  | 升号 | 看清 |
  | 定律 | 中的 |
  | 尾矿库 | 人们 |
  | 时俗 | 书写 |
  | 升高 | 上去 |

- **Breakdown senses (review notes):**
  - 微升 has two senses: slight rise, and microliter.
  - 尔 in 摩尔定律 is a transliteration syllable.
  - 必胜客 and 新浪 are brand names.
  - 峰峰矿区 is a place name.
  - 尾矿 in 尾矿库 means tailings.
- **Breakdown elaboration:**
  - 18 notes were drafted and 7 words were drafted as "no note":
    - image: 升号, 古玩, 定律, 小升初, 尾矿库, 微升, 心律不齐, 必修, 必死之症, 必然王国, 必经之路, 性玩物, 欲火, 推升, 新浪, 有求必应.
    - sound: 必胜客, 摩尔定律.
  - The validator rejected 8 drafts:
    - 必修, 必死之症, 必经之路, 性玩物, 推升 and 有求必应: `restates_definition`.
    - 新浪: `folk_etymology`.
    - 必胜客: its sound note gave a literal gloss.
  - Repairs: 7 notes were repaired to "no note". 必胜客 was rewritten as a sound note with no literal gloss, and the validator accepted it.
  - Final: 11 notes written (9 image, 2 sound). The other 14 words have no note.
- **Classifiers:**
  - 13 words got one: 升号 个, 古玩 件, 大浪 个/排, 定律 条, 尾矿库 座/个, 律法 条, 必修 门, 必胜客 家, 必死之症 种, 必经之路 条, 性玩物 个, 欲火 团/股, 时俗 种.
  - 升号 个 is borderline: the prompt reserves 个 for words where it is the dedicated measure word.
  - The other 12 words got `[]`.

## Usage
- weekly_all was 39% at the start and 40% at round end. The session window was not open.
