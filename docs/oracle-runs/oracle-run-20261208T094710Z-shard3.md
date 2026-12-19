# Oracle run — shard 3/4 (zh, --new), 2026-12-08 (seventh round)

**Batch (25, all promoted):** 矿物质, 矿难, 禁欲主义, 精矿, 纪律, 肉欲, 落俗, 规律, 试玩, 认作, 认命, 认得, 认死理, 认为, 认知失调, 认脚, 认识, 认输, 认头, 赤铁矿, 超升, 通俗小说, 道德认识, 铁矿, 随心所欲

**Backup:** `server/backups/det-20261208T094710Z-20261208T094710Z-shard3-4.sql.gz` (restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`)

**Scripts run (oracle export/apply):** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (25), longdef-citations (0 to translate; apply was still run), example-sentences (25 written, 0 flagged), classifier (25: 8 with a classifier), breakdown-senses (25), breakdown-elaboration (25 drafts: 10 notes, 15 null), superposition-groups (0 prompts; apply was still run).

**Convergence:** the planner over the batch (`--shard=3/4`) returned 0 prompts across 0 scripts. Promote: the dry run found 25/25 ready, then `--apply` promoted 25/25 with 0 not ready.

**Levels / frequency / classifier (id · difficulty · freq · clf):** 矿物质 79511·5·4·种; 矿难 79519·6·3·起场次; 禁欲主义 80027·6·2; 精矿 83359·6·2·吨; 纪律 83639·4·4·条项; 肉欲 88947·6·2; 落俗 94023·6·2; 规律 98815·4·4·条个; 试玩 99947·5·3; 认作 100155·6·2; 认命 100159·5·4; 认得 100163·3·5; 认死理 100167·6·3; 认为 100171·3·5; 认知失调 100175·6·2; 认脚 100183·6·2; 认识 100187·1·5; 认输 100195·5·4; 认头 100199·6·2; 赤铁矿 103203·6·1·块; 超升 103539·6·1; 通俗小说 106663·5·3·本部; 道德认识 107683·6·2; 铁矿 111695·6·3·座处; 随心所欲 114459·5·4.

**Verification (§5):**
- validations touched since run start: 0.
- Discoverable rows without a 1–6 difficulty: 0.
- Batch rows with a null required field: 0.
- Corpus-wide orphaned breakdown senses: 0.
- Corpus discoverable: 44,343. This is a moving subset.

**Usage:** weekly_all 37% at start → 38% at end (resets 2026-12-14T01:00Z). Not parked, no resume note.

**Content:** no content drops. 肉欲 ("carnal desire") is a plain dictionary word, not explicit content, so it was kept.

## Review lines
- **A1.5 pronunciation fix:** 肉欲 (id 88947) had the misplaced diacritic 'roù yù'. It was corrected to 'ròu yù'.
- **Parts of speech:** 超升 was tagged verb + noun. This is uncertain: the word is a rare Buddhist term, and the example sentence uses it as a noun.
- **CLUSTER REVIEW:**
  - 规律: the rhythm/discipline cluster could be merged into the "pattern" cluster.
  - 认得: the cluster reading came back as ren4 de, so ren4 de5 was used.
  - 认识: "to get acquainted" is split from "to know" and could be merged. The "cognition" cluster is technical register.
- **SHORT GLOSS REVIEW:** 认识 → "to get to know". 认脚's first gloss was rejected for its parenthetical and re-answered as "foot-specific shoe".
- **Example sentences:**
  - Seg-audit flags:
    - Sentence 0: 天生, 个人, 假的×2, 船运, 多次.
    - Sentence 1: 就要, 到处, 早就.
    - Sentence 2: 就是, 更深, 要有.
  - **Forced tagger senses:** two segments were not split at seg-audit, so the tagger had only poor candidate senses to choose from:
    - 成了 (in 拍成了) was tagged "to be done".
    - 有了 (in the 认识 and 随心所欲 sentences) was tagged "I've got it!". The only other candidate was "to be pregnant".
    - Both tags are imprecise. Re-tagging them needs an example-sentence `--reconcile` run, or a 有了 / 成了 cluster revision.
- **BREAKDOWN SENSE REVIEW:**
  - 落俗: 落 was tagged "to fall / drop".
  - 认得: 得 was tagged as a structural particle; it is really an unstressed verb suffix.
  - 认知失调: 调 was tagged "to mix / harmonize".
  - 认头: 头 was tagged "noun suffix".
  - 超升: 超 was tagged "to exceed / surpass"; the in-word sense is the Buddhist "transcend".
  - 通俗小说: 说 has no "story" sense, and 通 has no "accessible" sense.
  - Not flagged by the script: 主/义 in 禁欲主义 lack an "-ism" sense, and 质 in 矿物质 lacks a "substance" sense.
- **Breakdown-elaboration:** the validator rejected 2 drafts, 精矿 and 认输, both for restates_definition. Both were repaired to null.

## Data-quality issues found (not fixed this round)
- **Misplaced pinyin diacritic 'où':** 2,317 zh rows have the tone mark on u instead of o, the same defect as 肉欲. Only 肉欲 was fixed (under A1.5). A corpus-wide repair would belong in the numbered-pinyin / pronunciation step.
- **Missing character senses:** 主/义 have no "-ism" sense, 质 has no "substance / matter" sense, and 说 has no "story" sense in 小说. There is also no clean cluster for 有了 or 成了 (see the forced tagger senses above).
