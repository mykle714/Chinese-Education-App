# Oracle run 20261204T161712Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T161719Z-20261204T161712Z-shard1-4-new.sql.gz`, taken before any write.
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 显要, 显露, 飞跑, 齿孔, 一致字, 三分熟, 下注, 不注意, 不致, 中国大陆, 人头熟, 使, 使团, 使成, 使用数量, 使用量, 使节团, 假使, 先验, 内陆国, 全场一致, 六陈, 化验, 南朝陈, 古里古怪
- **End condition (§6c):** planner re-run over the batch → 0 prompts across 0 scripts
- **Promoted:** 25 / 25 (`promote-discoverable.js --apply`)

## Scripts run
numbered-pinyin · dictionary-breakdown · process-definitions-array · parts-of-speech · word-forms · hsk-level · frequency-score · cluster-definitions · long-definitions · longdef-citations (0 prompts, apply-stamped) · example-sentences · classifier · breakdown-senses · breakdown-elaboration · superposition-groups (2 character prompts: 陈, 验)

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25 / 25 |
| Batch rows with a null enrichment field | 0 |
| Corpus discoverable rows without a 1–6 difficulty | 0 |
| Reviewed (`approve`/`flag`) rows touched by this round | 0 |
| Corpus-wide rows with an orphaned breakdown sense | 0 |

## Notes and flags
- **Cluster review flags:** 一致字 (long, explanatory cedict gloss), 古里古怪 ("quaint" vs. "odd" split).
- **Long definitions:** the critic rejected 使, 下注, 假使, 使用量, 使用数量 and 先验; the adjudicator picked the revised draft each time.
- **Example sentences (75):**
  - The reviewer rejected and the retry repaired: 使成 #0, 使用数量 #0, 使用量 #2, 假使 #2, 先验 #2, 下注 #1. All retries were accepted.
  - 使 received a noun-sense sentence (两国交兵，不斩来使).
  - The segmentation audit split glued segments: 出生, 有人, 家老, 知道了, 天才, 重新统一, 上来, 的话, 细看, 早就, 才能.
- **Classifiers:** 一致字 个; 使团 个; 使节团 个; 内陆国 个; 显要 位; 齿孔 个, 排; all others none.
- **Breakdown senses:** these characters had no fitting candidate, so the closest label was taken and a review note added:
  - 注 in 下注 and 不注意
  - 致 in 一致字 and 全场一致
  - 节 in 使节团 (符节 tally)
  - 使 in 假使
  - 化 in 化验 (abbr. of 化学)
  - 里 in 古里古怪 (A里AB filler)
- **Breakdown elaboration:** 15 notes, 9 null.
  - The validator rejected 内陆国 for restating the definition; the repair is null.
  - The validator rejected 古里古怪 for a wrong literal reading of 古; the repair was accepted.
- **§3c drops:** none.
- **Usage at end:** weekly_all 37% (resets 2026-12-07).
- **Oracle disclosure:** every answer, validator verdict included, was authored by the same model that wrote the drafts.
