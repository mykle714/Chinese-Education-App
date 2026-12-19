# Oracle run 20261208T081713Z (shard 1/4, zh, NEW)

**Scope:** `--new --shard=1/4`, zh only. The batch had 24 words: 入乡随俗, 初升, 利欲心, 升上, 升堂入室, 升学, 升斗小民, 升级, 升华, 古浪县, 回升, 国际公认, 富矿, 小玩意, 尾矿, 几欲, 律师, 律条, 后设认知, 从心所欲, 德律风, 心律不整, 必胜, 必将.

**Backup:** `server/backups/det-20261208T081713Z-shard1-r0817d8.sql.gz`. A later shard's backup may prune it, because KEEP=1 is shared across shards.

**Scripts run (oracle export/apply):**
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech
- word-forms, hsk-level, frequency-score, cluster-definitions
- long-definitions: the retry drafts won for 德律风, 必胜, 升华 and 回升.
- longdef-citations
- example-sentences: 72 sentences across 24 words, all tagged.
  - The validator rejected 5 sentences. All 5 replacements were accepted:

    | Word | Sentence | Rule | Fix |
    |---|---|---|---|
    | 初升 | #2 | unnatural_phrasing (刚刚 + 初 is redundant) | replaced with 一轮红日【初升】… |
    | 几欲 | #2 | unnatural_phrasing | replaced with 风大得让我【几欲】摔倒。 |
    | 德律风 | #0 | translation_mismatch | English gloss rewritten |
    | 律条 | #1 | measure_word_error (这条律条) | replaced with 这些【律条】已经很旧了。 |
    | 律条 | #2 | target_word_misused (company rules) | replaced with 法官把这些【律条】读了一遍又一遍。 |

  - The segmentation audit split 假的 (放假的), 有一些, 年前 (一百年前) and 多年 (很多年).
- classifier: 5 words got a classifier and 19 got `[]`.
  - 律师: 位/名
  - 律条: 条
  - 小玩意: 个/件
  - 富矿: 座
  - 德律风: 部
- breakdown-senses: 23 updated, 0 failed. 古浪县 had no prompt.
- breakdown-elaboration: 13 notes kept and 11 null.
  - 回升: the validator rejected “Back up” as restates_definition. It was repaired to no note.
- superposition-groups: 0 prompts. All 47 characters were already current, and the apply step stamped 24 of 24 words.

**Convergence:** the planner over the batch (`--shard=1/4`) returned 0 prompts across 0 scripts. Promote: 24/24, with 0 not ready.

**Verification (§5):**

| Check | Result |
|---|---|
| Rows in the batch missing POS, long definition, example sentences, frequency score, breakdown, classifier or difficulty | 0 |
| Validations touched | 0 |
| Discoverable rows without a 1–6 difficulty | 0 |
| Rows with an orphaned breakdown sense (corpus-wide) | 0 (0 at the previous round) |

**Budget:** weekly_all was 36% at the end of the round.

**Content policy:** no words were dropped.

**Notes for review:**
- 后设认知: the source pronunciation has a typo, "hoù" instead of "hòu".
- Gloss and cluster review:
  - 初升: the part of speech is uncertain.
  - 升上: its senses were merged.
  - 升堂入室: the literal gloss was kept with the figurative sense.
  - 升华: "promotion" is an odd gloss.
  - 小玩意: the software-widget sense might deserve its own cluster.
  - 几欲: literary register.
  - 升级: "go up a grade" could merge with "to upgrade".
- These breakdown-senses assignments are only the closest candidate, because the right sense is missing:
  - 升斗小民: 斗 should be the dǒu grain measure.
  - 升华: 华 should be "essence".
  - 几欲: 欲 should be "about to".
  - 小玩意: 意 is part of the bound noun 玩意.
  - 升学: 学 means school here.
- 德律风 and 后设认知 are a phonetic loan and a calque. Their character senses are placeholders.
- Sample notes:
  - 升堂入室: “Ascend hall, enter chamber”: from Confucius, who said a pupil had reached the front hall but not the inner room of mastery.
  - 德律风: Chosen for sound, to spell out “telephone”.
