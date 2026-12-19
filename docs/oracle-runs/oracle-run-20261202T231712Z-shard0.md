# Oracle run 2026-12-02T23:17:12Z (shard-0-2, REFRESH, zh only)

- **Backup:** `server/backups/det-20261202T231712Z-shard0-r2317.sql.gz` (45M)
- **Scope:** `oracle-plan.js --discoverable` reported nothing pending, so this round ran `--new --limit=25 --shard=0/2`.
- **Batch (25):** 硬件平台, 硬伤, 硬实, 硬底子, 硬座, 硬性, 硬拉, 硬核, 硬正, 硬水, 硬汉, 硬玉, 硬皮, 硬目标, 硬糖, 硬菜, 硬着头皮, 硬要, 硬骨头, 硬体, 秋景, 科恩, 糖瓜, 丝瓜, 维恩图解
- **Outcome:**
  - The planner re-run over the batch reported 0 prompts across 0 scripts.
  - `promote-discoverable.js --apply` promoted 25 of 25.
  - Excluded words: none. No slurs or explicit words came up.

## Scripts (all oracle export/apply)

| Script | Result |
|---|---|
| numbered-pinyin | 25 updated |
| dictionary-breakdown | 25 updated |
| process-definitions-array | 25 updated |
| parts-of-speech | 25 updated |
| word-forms | 25 updated |
| hsk-level | 25 updated |
| frequency-score | 25 updated |
| cluster-definitions | 25 updated |
| long-definitions | 25 updated |
| longdef-citations | 0 prompts; stamped |
| example-sentences | 25 updated, after 3 generation links |
| breakdown-senses | 25 updated |
| breakdown-elaboration | 15 notes and 10 written as no note. 4 drafts (硬伤, 硬拉, 硬菜, 糖瓜) went over the 80-char cap and were rewritten. Every draft passed the validator. |
| superposition-groups | 0 prompts; stamped |
| classifier | 25 processed: 14 got a classifier, 11 none. It only became applicable after an earlier step, so the planner first named it on the convergence re-run. |

## Flags for human review

- **Sense splits from cluster-definitions:**
  - 硬伤: flaw / glaring error ↔ physical injury.
  - 硬性: rigid / inflexible ↔ hard (drug).
  - 硬骨头: tough task ↔ person of firm will.
  - 秋景: autumn scenery ↔ harvest season.
- **⚠ CLUSTER REVIEW:**
  - 硬实 (id 78944): neutral-tone reading, ying4 shi5.
  - 硬底子 (id 78950): mixed POS.
  - 秋景 (id 80448): the "harvest season" sense is uncommon or dialectal.
- **No ⚠ SENSE SPLIT lines.**
- **Segmentation audit:** I glued these segments:
  - 得很, 几年, 几个, 天下, 结了, 吃的
  - 真是 (×2), 家的 (×2)
  - In all, 10 tokens were stored on 9 of the 75 sentences.
- **Breakdown senses with no good candidate:**
  - 目 in 硬目标 was tagged "eye", the nearest of its candidates.
  - 科恩 and 维恩 are phonetic transliterations; their elaboration notes are kind "sound".

## §5 verification

| Check | Result |
|---|---|
| Validations-overwrite query | 0 rows |
| `discoverable_without_level` | 0 |
| Orphaned breakdown-sense drift | 0 (start of round: 0) |
| Usage at end | session 8% (the window reset during the round), weekly_all 75% |
