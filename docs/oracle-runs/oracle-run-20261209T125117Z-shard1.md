# Oracle run 2026-12-09T12:17Z — shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (no `--discoverable` scope; another worker owns it).
- **Backup:** `server/backups/det-20261209T121716Z-shard1-r1217d9.sql.gz` (since pruned by shard 3's 12:47Z backup; KEEP=1 is shared)
- **Batch (24):** 辞, 交付, 他性, 他者, 他乡, 付, 付之一笑, 付之行动, 付方, 付款条件, 付费, 代扣, 克他命, 克隆技术, 免不得, 免受伤害, 免持, 免责条款, 免费软件, 其他, 切触, 别无他物, 利他林, 厚报
- **Result:** converged (planner re-run: 0 prompts across 0 scripts). `promote-discoverable.js --apply` promoted **24/24**, 0 not ready.
- **§5 verification:**
  - 0 approved/flagged fields were overwritten.
  - `discoverable_without_level` = 0.
  - All 24 rows have partsOfSpeech, longDefinition, exampleSentences, frequencyScore, classifier and difficulty set. `breakdown` is NULL only on the single-character words 付 and 辞, as expected for a multiChar-only step.
- **⚠ Cross-row drift ROSE 0 → 12 (caused by this round):** re-clustering **辞** retired the label `diction; words; phrasing`. Twelve discoverable compounds still point at it: 修辞格, 形容辞, 文辞, 发语辞, 说辞, 辞令, 辞书, 修辞, 善言辞, 言辞, 辞格, 致辞. No `SENSE RENAMED` carry-forward fired for it.
  - **Repair:** `chinese/backfill-breakdown-senses.js --reconcile --words=<those 12>`.
  - **Not done here:** this round's role excluded discoverable refresh work. The refresh worker's drift probe will pick these rows up.
- **Budget at end:** weekly_all 68%; five_hour null.
- **Content policy (§3c):** nothing dropped. 克他命 (ketamine) and 利他林 (Ritalin) are drug names, not slurs or sexual content.

## Flags for human review
- **CLUSTER REVIEW:** 他者, 免不得, 切触.
- **辞 headline:** the "words / diction" cluster's headline stays the raw cedict `variant of 詞|词[ci2]`.
- **他乡 long-def:** the first draft cited 他乡遇故知, a set phrase that contains the headword, and was over 200 characters. The adjudicator picked the opus retry.
- **Example sentences:**
  - The seg-audit split these segments: 中的, 中用, 好用 (in 最好用免持电话), 次要, 上头, 新房, 家的, 有责任.
  - 付's classifier sentence uses the variant 一付眼镜; the standard form is 一副.
  - In one sentence 签 had no verb sense candidate, so the closest label was used.
  - **Tagger slip:** 辞's 《木兰辞》 sentence stored 是 with `tense: past`; it should be present. This needs an est fix by a validator or by regeneration. Hand UPDATE is not allowed.
- **Breakdown-senses review notes:**
  - Sound-only loanwords; placeholder labels only: 克他命, 利他林, and 克 in 克隆技术.
  - Nearest label picked: 者 in 他者, 动 in 付之行动, 方 in 付方 (ledger side), 件 in 付款条件/免费软件, 得 in 免不得 (potential complement), 免 in 免持, 别 in 别无他物.
- **Breakdown elaboration:**
  - 14 notes written: 他乡, 付之一笑, 付之行动, 付方, 代扣, 克他命 [sound], 克隆技术 [sound], 免不得, 免持, 免责条款, 免费软件, 切触, 利他林 [sound], 厚报.
  - The validator rejected 免费软件's first draft as `wrong_literal_translation` ("Free" collapsed 免费). It was repaired to “Exempt-fee soft item”.
  - The other 8 words have no note.

## Classifiers
付款条件 个/项/条 · 克隆技术 项/种 · 免责条款 条/项 · 免费软件 个/款 · 利他林 片/粒; the other 19 have none.

## Other steps
- Also ran: numbered-pinyin, dictionary-breakdown, definitions array, POS, word-forms, hsk-level, frequency-score, clusters, long-defs, citations, example sentences, breakdown-senses (22), breakdown-elaboration (22), and superposition-groups (0 prompts, applied to stamp).
