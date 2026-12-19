# Oracle run 20261202T131712Z — shard-0-2, REFRESH worker, zh only

## Summary
- `--discoverable` scope was empty, so the round took a `--new` batch (`--shard=0/2`) of 25 words: 中专, 布置, 倒置, 传动装置, 内置, 前置, 前置词, 反演, 合演, 商演, 地理位置, 外置, 天演论, 安置, 专, 专事, 专任, 专列, 专利局, 专利法, 专制, 专司, 专名词, 专场, 专家系统.
- The full manifest ran with every answer authored by the oracle. The convergence planner over the batch returned **0 prompts across 0 scripts** (§6c case 1).
- **Promoted: 25 / 25**, with 0 not ready. The difficulty spread is 4 (专), 5 (×6) and 6 (×18).
- §5 verification:
  - All 25 rows have non-null `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore` and `definitionClusters`.
  - `discoverable_without_level` = 0.
  - `--discoverable` drift scope: nothing pending.
- Backup: `server/backups/det-20261202T131712Z-shard0-refresh.sql.gz`.
  - ⚠ It has **already been pruned** by `backup-det.sh`'s KEEP=1 rotation, because shard-1 took `det-20261202T134712Z-…-shard1-new.sql.gz` at 13:47 during this round.
  - The surviving dump therefore reflects a mid-round state for this batch. This is the parallel-worker hazard the script's own header warns about.
- Usage at end: 15% session / 64% weekly.

## Per-script notes
- **A1.5 (cedict popular reading):** the readings were kept as given. 地理位置 has a neutral-tone 置 (wei4 zhi), which the cluster review flagged.
- **Clustering:** the CLUSTER REVIEW lines, verbatim:
  - ⚠ CLUSTER REVIEW 布置 (id=7086): 'to deploy' (troops, tasks — 布置任务 'assign tasks') split from arranging a room; could arguably merge as one 'to set up' idea
  - ⚠ CLUSTER REVIEW 前置 (id=14420): 'frontal' and 'leading' kept with 'to place before' as one positional idea; 'pre-' is a prefix-like gloss
  - ⚠ CLUSTER REVIEW 地理位置 (id=24966): primary reading has neutral-tone zhi (wei4 zhi); kept as given
  - ⚠ CLUSTER REVIEW 天演论 (id=28668): historical term (Yan Fu's translation of Huxley); modern word is 进化论
  - ⚠ CLUSTER REVIEW 安置 (id=31896): 'to get into bed' is a rare/literary sense; kept separate
  - ⚠ CLUSTER REVIEW 专 (id=33714): 'specialized' could sit with 'expert'; 'expert' sense mostly bound (专家)
  - ⚠ SHORT GLOSS REVIEW 专任 (id=33718) [to appoint to a specific task]: "to appoint somebody to a specific task" → "to assign a task" (prepended, claude-sonnet-4-6)
  - ⚠ CLUSTER REVIEW 专司 (id=33730): noun gloss (dedicated agency) kept with verb as one idea
- **Example sentences:** generated for all 25 words.
  - The reviewer rejected 倒置#0 and 天演论#0; both were repaired.
  - The segmentation audit split 得很, 才能 (×2), 事由, 一个, 完了 and 个人.
- **Breakdown senses:** Updated 24. The review notes:
  - 反演 演: inversion is read as deduction.
  - 地理位置 理: texture/grain.
  - 天演论 天: nature → heaven.
  - 专事 事.
  - 专列 列: train.
  - 专制 专: monopolize → special/specific.
  - 专场 场: venue.
  - ⚠ BREAKDOWN SENSE REVIEW 专家系统: 统: bound in 系统 'system'; 'to unify / gather together' is closest.
- **Breakdown elaboration:**
  - 8 notes accepted: 中专, 布置, 前置词 (a calque of Latin praepositio), 天演论 (origin: Yan Fu 1898, after Huxley), 专列, 专利局, 专利法, 专制.
  - 传动装置 and 安置 were rejected as `restates_definition`; both became null.
  - The 14 other words are null.
- **Superposition:** 24 of 24 complete. **Longdef citations:** stamped. Both applies exited with code 1 despite succeeding, and the planner confirms both are stamped.
- **Classifier** (newly applicable after POS existed):
  - 25 answered; 8 got a classifier: 中专 所, 传动装置 套, 商演 场, 天演论 部, 专列 趟/列, 专利法 部, 专场 场, 专家系统 套.
  - The other 17 got `[]`, as either non-nouns or nouns that only take a generic 个.

## Uncertainties
- 专's "expert" sense is illustrated with 又红又专, which is dated political usage.
- 安置's "go to bed" sense is literary; its sentence is correspondingly literary.
- Word-forms gave 前置 `{"adjective":"pre-"}`, which is a prefix and not really an adjective.
- **Label-builder tense bug** (in the round-local helper, not the repo):
  - A 6-field tag line was sliced to 5 fields, so every past/future verb tense was dropped to "present".
  - It was caught before the writing apply. All 71 segment labels were rebuilt (37 non-present tenses) and re-applied (Updated 21).
- 天演论 部 treats the word as Yan Fu's book title. As a theory it would take none.
