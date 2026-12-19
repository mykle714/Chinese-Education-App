# Oracle run 20261206T084720Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T084720Z-20261206T084720Z-shard3-new.sql.gz` (copied out of `server/backups/`, because the shared KEEP=1 prune deletes it there).
- **Batch:** 不再, 不可终日, 不终天年, 不谋而合, 五号电池, 元谋县, 再三再四, 再度, 再次, 再生, 再生能源, 再者, 再制盐, 再读, 再造手术, 冷静期, 剧终, 参谋总长, 可再生, 合谋, 名扬四海, 善自为谋, 多才多艺, 夜床服务, 夜深人静
- **Result:** all 25 promoted to `discoverable`. Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,791 zh discoverable (a moving subset; includes other shards' promotions).
- **Content-policy drops:** none.
- **§5 checks:**
  - No promoted row has NULL partsOfSpeech, longDefinition, exampleSentences, frequencyScore or difficulty. Every multi-character row has breakdown.
  - 0 discoverable rows are missing a level.
  - No validator-protected field was touched (`validations_touched` since 08:47Z = 0).
  - Breakdown-sense orphans across the corpus: 0.
  - weekly_all was 79% at the last check (resets 2026-12-07T01:00Z).

## Scripts run (manifest order)
- The full zh manifest, from numbered-pinyin through superposition-groups. Classifier was unblocked on the re-plan.
- **cluster-definitions:** the CLUSTER REVIEW flags were:
  - 剧终: the POS is unclear; it was tagged as a verb.
  - 善自为谋: "self-serving" is more pejorative than the cedict gloss.
  - Review notes are also stored for 五号电池 (the Taiwan 三号电池 equivalent) and 再读.
- **short-gloss:** 再生's literary sense got the headline "to live again in".
- **long-definitions:** for 参谋总长 I rejected a regional-usage sentence and the adjudicator picked the opus draft (`{"winner":"opus"}`).
- **Example sentences:** 3 per word, ran in three seg-audit → tagger rounds. My review rejected three sentences, and the rewrites were accepted:
  - 不可终日 S1 → 听说工厂要关门，工人们人心惶惶，不可终日。
  - 善自为谋 S0 → 这个人善自为谋，从来不吃亏。
  - 善自为谋 S2 → 他一向善自为谋，所以人缘不太好。
- **classifier:** 4 words got a classifier, 21 did not.

  | Word | Classifier(s) |
  |---|---|
  | 五号电池 | 节 |
  | 再造手术 | 台/次 |
  | 参谋总长 | 位/名 |
  | 元谋县 | 个 |
- **breakdown-senses:** 25/25. Review notes are listed below.
- **breakdown-elaboration:** 13 notes and 12 null.
  - Null for 不再, 元谋县, 再度, 再次, 再者, 再读, 冷静期, 剧终, 合谋, 善自为谋 and 多才多艺 (the literal translation restates the definition, a function word, or a place name).
  - I rejected 不可终日's draft as restates_definition, and the repair is null.
  - 名扬四海 is an origin note.
- **superposition-groups:** 0 characters to author (all 52 already current). Apply stamped all 25 word rows.

## Review notes
- **Classifier borderline:** 元谋县 got 个, which is arguably the generic fallback the prompt says to avoid. A human may want to clear it to [].
- **Example-sentence seg-audit splits:** 的话, 个人 (three times), 要好 (需要好几个月), 都会 (什么乐器都会), 头上 (枕头上), 百年 (两百年), 完了 (用完了), 得很 (做得很好) and 人们 (工人们).
- **Breakdown senses that are best guesses (all have a reviewNote):**
  - 天 in 不终天年 (heaven)
  - 合 in 不谋而合
  - 元 and 谋 in 元谋县 (a place name)
  - 生 in 再生, 再生能源 and 可再生 (life)
  - 者 in 再者 (a topic pause marker)
  - 手 in 再造手术
  - 名扬四海
  - 为 in 善自为谋 (to do)
  - 服 in 夜床服务 (to serve (a term))
