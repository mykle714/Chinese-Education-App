# Oracle run 2026-12-09T14:17Z — shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (no `--discoverable` scope; another worker owns it).
- **Backup:** `server/backups/det-20261209T141709Z-shard1-4.sql.gz` (since pruned by shard 3's 14:47Z backup; KEEP=1 is shared)
- **Batch (24):** 采光, 采取行动, 采果, 采油, 采用, 采矿业, 采茶, 采集, 接触不良, 支付, 方腿, 日积月累, 有一腿, 服他灵, 格林童话, 棒棒腿, 波隆那, 流落他乡, 照付, 特免, 狗腿子, 留守儿童, 登山扣, 盘腿
- **Result:** converged (planner re-run: 0 prompts across 0 scripts). `promote-discoverable.js --apply` promoted **24/24**, 0 not ready.
- **§5 verification:**
  - All 24 rows have partsOfSpeech, longDefinition, exampleSentences, frequencyScore, definitionClusters and breakdown set.
  - `discoverable_without_level` = 0.
  - 0 validations rows since 14:17Z; no approved/flagged field was touched.
  - The planner reported no cross-row drift (orphaned breakdown senses = 0).
- **Budget at end:** weekly_all 70% (69.5); five_hour null.
- **Content policy (§3c):** nothing dropped. 有一腿 ("to have an affair") and 狗腿子 (henchman) are colloquial, not slurs or explicit sexual content, so they were authored normally.

## Flags for human review
- **CLUSTER REVIEW:**
  - 有一腿: register (colloquial/derogatory).
  - 服他灵: the definition carries "also called 扶他林".
  - 狗腿子: the literal "dog's leg" sense is a separate cluster.
- **Data quirks:**
  - 登山扣's `pronunciation` has the misplaced tone mark "koù" (should be kòu), the same typo as the other 扣 headwords.
  - 监禁 remains excluded (all-unclustered breakdown-senses stall).
- **Long definitions:**
  - The 采茶 and 留守儿童 drafts ran over the 200-character limit and were shortened.
  - The reviewer rejected 有一腿 (a register comment) and 狗腿子 (a cross-sense allusion plus a register comment). Both were retried, and the adjudicator picked the retry.
- **Example sentences:**
  - 狗腿子's "dog's leg" sentence (我家的小狗…把狗腿子摔伤了) was unnatural and was rejected as target_word_misused. It was replaced with the henchman sentence 他给那个贪官当了十年【狗腿子】，现在后悔了。
  - The "dog's leg" sense therefore has **no example sentence**. Its pinned single-sentence retry was answered `[]`, because no natural sentence uses that sense.
  - Every seg-audit was accepted as segmented. Minor splits were left alone: 老师/们, 很/少.
- **Breakdown-senses review notes:**
  - Phonetic or name characters, where only a placeholder label fits: 他/服/灵 in 服他灵, 格/林 in 格林童话, 波/那 in 波隆那.
  - Nearest label picked: 采 in 采光/采油, 支 ("to draw money") in 支付, 落 ("to fall / drop") in 流落他乡.
- **Breakdown elaboration:**
  - 10 notes were written: 采光, 方腿, 日积月累, 服他灵 [sound], 格林童话 [sound], 棒棒腿, 波隆那 [sound], 流落他乡, 狗腿子, 留守儿童.
  - 服他灵's first draft ("a hint of 'take it, it works'") was rejected as folk_etymology. The retry is a plain sound note.
  - The other 14 words have no note.

## Classifiers
方腿 块 · 格林童话 本/部 · 棒棒腿 个/只 · 狗腿子 个 · 留守儿童 个/名 · 登山扣 个 · 服他灵 支; the other 17 have none.

## Other steps
- Also ran: numbered-pinyin, dictionary-breakdown, definitions array, POS, word-forms, hsk-level, frequency-score, clusters, long-defs, citations, example sentences (3 sentence links with seg-audit + tagger each), breakdown-senses (24), breakdown-elaboration (24 → 10 validator → 1 retry), superposition-groups (0 prompts, applied: 52 chars already current), and classifier (24, from the re-plan).
