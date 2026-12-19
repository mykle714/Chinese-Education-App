# Oracle run — shard 3/4 (zh, --new), 2026-12-08 (fourth round)

**Batch (25, all promoted):** 钢丝球, 门禁, 陈独秀, 顺序, 顺潮, 风暴潮, 上升空间, 俗, 俗事, 俗字, 俗称, 俗体字, 伤风败俗, 元认知, 分升, 分配律, 势在必行, 势必, 升值, 升压剂, 升官发财, 升息, 升旗仪式, 升班马, 升职

**Backup:** `server/backups/det-20261208T064717Z-shard3-4.sql.gz` (restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`)

**Initial plan:** 343 prompts across 14 scripts. classifier became applicable only after parts-of-speech landed, so it was picked up by the first convergence re-plan (18 prompts named; the script captured 25).

**Scripts run (oracle export/apply):** numbered-pinyin, dictionary-breakdown, process-definitions-array (21), parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions (25), long-definitions (25), longdef-citations (0 prompts, applied), example-sentences (25 written), breakdown-senses (23 updated), breakdown-elaboration (11 notes, 13 null), superposition-groups (2 prompts: 俗, 必), classifier (7 with, 18 without).

**Convergence:** planner over the batch (`--shard=3/4`) → 0 prompts across 0 scripts. Promote: dry run 25/25 ready, then `--apply` promoted 25/25, 0 not ready.

**Levels / frequency (id · difficulty · freq):** 上升空间 1587·5·3; 俗 8051·5·4; 俗事 8055·6·2; 俗字 8059·6·2; 俗称 8063·5·3; 俗体字 8071·6·2; 伤风败俗 9863·6·2; 元认知 10343·6·2; 分升 13375·6·2; 分配律 13551·6·2; 势在必行 15699·6·3; 势必 15703·5·3; 升值 16627·5·4; 升压剂 16631·6·1; 升官发财 16635·6·3; 升息 16639·6·3; 升旗仪式 16643·4·3; 升班马 16647·6·2; 升职 16651·4·4; 钢丝球 111007·5·4; 门禁 112239·5·4; 陈独秀 114075·6·3; 顺序 117483·4·4; 顺潮 117523·6·1; 风暴潮 118299·6·2.

**Verification (§5):**
- validations touched since run start: 0.
- Discoverable rows without a 1–6 difficulty: 0.
- Batch rows with a null partsOfSpeech, longDefinition, exampleSentences, frequencyScore, classifier, difficulty or (multi-char) breakdown: 0.
- Corpus-wide orphaned breakdown senses: 0.
- Corpus discoverable: 44,051. This is a moving subset.

**Usage:** weekly_all 34% at start → 35% at end (resets 2026-12-14T01:00Z). No five_hour window was returned. Not parked, no resume note.

**Content:** no slur or explicit-sexual drops. 伤风败俗 is a morals idiom, not explicit content.

## Review lines
- **Clusters:** every word has one cluster except 俗, which has four (vulgar / tacky; custom / convention; common / popular; secular).
- **CLUSTER REVIEW:**
  - 俗: the bound-sense/POS mismatch, and whether "common" and "vulgar" should be merged.
  - 俗称: the verb and noun readings are kept as one idea.
- **俗:** the lead gloss "custom" does not match its adjective-only POS. The POS reviewer rejected noun, and the chooser picked opus.
- **Example sentences:**
  - The 俗称 sentence was rejected because 土豆俗称马铃薯 states the names backwards. It was replaced with 马铃薯【俗称】土豆…, which the reviewer accepted.
  - All 4 sentences for 俗 were accepted; one uses the idiom 入乡随俗.
- **Seg-audit splits (13):** 没了 (淹没了), 都会 (都会举行), 一个 (第一个), 假的 (放假的), 难看 (很难看懂), 换新 (换新系统), 军队 (冠军队), 一点 (十一点), 得很 ×2, 完了 (用完了), 上学 (课上学过), 有了 (有了顺潮).
  - 有了 was first answered `[]`. That gave tagger senses that did not fit ("I've got it!" / "to be pregnant"), so it was re-answered as a split. Tagger prompt e3d28ae924f2f028 was left unanswered as stale.
- **BREAKDOWN SENSE REVIEW:**
  - 升压剂 压: no "pressure" noun sense exists.
  - 升班马 班: "class" stands in for the league tier.
  - 陈独秀 独: part of a personal name.
  - Also noted in the answers: 上升空间 间 (no "space/interval" sense, so "gap" was used) and 势在必行 在.
- **Breakdown-elaboration:** 14 drafts went to the validator. It accepted 11 and rejected 3 as restates_definition (势在必行, 钢丝球, 顺序). All 3 were repaired to null.

## Data-quality issues found (not fixed this round)
- **禁 = "to endure" (jīn) in 门禁.** The breakdown shows the wrong reading again; the word means jìn "prohibit". This is the third consecutive round to hit it, after 禁* and 解禁.
- **伤风败俗 printed "1 cluster(s) written" on every cluster apply.** It ends with 1 cluster, the planner is converged, and promote passed, so this looks like log noise from a re-write rather than a stuck row.
