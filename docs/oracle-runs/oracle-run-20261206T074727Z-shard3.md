# Oracle run 20261206T074727Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T074727Z-20261206T074727Z-shard3-new.sql.gz` (copied out of `server/backups/`, because the shared KEEP=1 prune deletes it there).
- **Batch:** 简言之, 简体字, 精简开支, 编审, 总决赛, 听审, 脑残, 举止, 良久, 花炮, 表决权, 规整, 调整, 负整数, 速战速决, 连珠炮, 重炮, 长久以来, 开门炮, 非规整, 骨肉相残, 鸟枪换炮, 一犯再犯, 一号电池, 七号电池
- **Result:** all 25 promoted to `discoverable`. Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,692 zh discoverable (a moving subset; includes other shards' promotions).
- **Content-policy drops:** none. 脑残 ("brainless / moronic") is an insult, not a slur, so it was kept; its "retard" gloss was pruned in clustering.
- **§5 checks:**
  - No promoted row has NULL partsOfSpeech, longDefinition, exampleSentences, frequencyScore or difficulty. Every multi-character row has breakdown.
  - 0 discoverable rows are missing a level.
  - No validator-protected field was touched.
  - Breakdown-sense orphans across the corpus: 0.
  - weekly_all was 78% at the last check (resets 2026-12-07T01:00Z).

## A1.5 pronunciation fix (pre-enrichment)
- 骨肉相残: misplaced tone mark `roù` corrected to `ròu`.

## Scripts run (manifest order)
- The full zh manifest, from numbered-pinyin through superposition-groups. Classifier was unblocked on the re-plan.
- **cluster-definitions:** the CLUSTER REVIEW flags were 编审 (split into "to copy-edit" and "copy editor") and 脑残 (insult kept, "retard" gloss pruned).
- **long-definitions:** the adjudicator picked the opus draft for 脑残, 良久 and 重炮. The 言谈举止 citation was removed from 举止 (headword-in-idiom rule).
- **Example sentences:** 3 per word, 25 updated, Failed 0. The reviewer rejected two of the sentences I authored for being unnatural (一犯再犯 S1 and 非规整 S0). Both Opus repairs were accepted.
- **classifier:** 10 words got a classifier, 15 did not.

  | Word | Classifier(s) |
  |---|---|
  | 一号电池 | 节 |
  | 七号电池 | 节 |
  | 简体字 | 个 |
  | 编审 | 位/名 |
  | 总决赛 | 场/届 |
  | 花炮 | 个 |
  | 负整数 | 个 |
  | 连珠炮 | 阵 |
  | 重炮 | 门 |
  | 开门炮 | 挂 |
- **breakdown-senses:** 25/25, Failed 0.
- **breakdown-elaboration:** 15 notes and 10 null.
  - 16 drafts went to the validator, and it accepted 15 of them first time.
  - I rejected 听审's draft ("Listen trial") as restates_definition, and the repair is null.
  - 开门炮 is an origin note: the New Year custom of opening the door and setting off firecrackers.
- **superposition-groups:** 1 character to author (池: 氵 | 也). Apply stamped all 25 word rows.

## Review notes
- **Missed seg-audit split:** 才能 in 编审 S1 (这本书还要再编审一遍才能出版) was answered `[]`. It means 才+能 "only then can", but it stays one segment tagged as an adverb. A reconcile or human pass should split it.
- **Example-sentence seg-audit splits:** 得很, 真是, 还有, 别理, 较好, 卖光了, 个人, 才能 and 有了.
- **Breakdown senses that are best guesses (all have a reviewNote):**
  - 一 in 一犯再犯 (the 一X再X frame)
  - 开 and 支 in 精简开支 (开支 "expenditure"; 开 tagged "to write out")
  - 止 in 举止
  - 花 in 花炮
  - 以 in 长久以来
  - 肉 in 骨肉相残 (骨肉 = kin)
- **Missing cluster:** 开 has no "to pay out" sense, so 开支 compounds get a nearest-label tag.
