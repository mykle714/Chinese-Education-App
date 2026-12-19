# Oracle run 20261209T201538Z — shard 3/4 (zh, NEW worker, round r2047)

- **Scope:** `oracle-plan.js --new --shard=3/4`, zh only. The --discoverable scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261209T194712Z-shard3-r2047.sql.gz`
- **Batch (25):** 扣扣, 霍城县, 霍山县, 霍布斯, 霍尔, 霍华德, 霍金, 不完全叶, 人无完人, 以利亚敬, 休闲鞋, 全国各地, 司各特, 各人, 各别, 各持己见, 各有所好, 各异, 各级, 各色各样, 各类, 合同各方, 外加附件, 安闲自得, 完了
- **Promoted:** 24. **Not ready:** 1 (扣扣).

## Convergence
The final planner re-run over the batch found 1 prompt across 1 script: `backfill-breakdown-senses` on 扣扣. This is the known all-unclustered stall: the word's component characters have no clusters, so the word is never stamped. I recorded 扣扣 as blocked and did not loop on it. Superposition-groups captured 2 prompts, one each for 完 and 敬. Both were answered, and apply reported 24/24 complete.

## Review flags
- ⚠ CLUSTER REVIEW 各别
- ⚠ CLUSTER REVIEW 各持己见
- ⚠ SHORT GLOSS REVIEW 司各特
- **Example sentences:** I rewrote sentence 2 of 各级 as 各级政府都很重视这个问题。, and the rewrite was accepted. The seg-audit split 管他 and 得很; every other segment passed with no exceptions.
- **Breakdown senses:** 23 updated; 扣扣 was skipped. Characters used only for their sound in the transliterated names got best-guess labels, each with a reviewNote.
- **Breakdown elaboration:** 13 notes, and the reviewer accepted all of them:
  - sound: 以利亚敬, 司各特, 霍布斯, 霍尔, 霍华德, 霍金
  - image: 人无完人, 各持己见, 各有所好, 各色各样, 外加附件, 安闲自得, 完了

  Every other word got no note.
- **Classifier:** set on 3 words: 不完全叶 片, 休闲鞋 双/只, 外加附件 个. The other 21 have no classifier.
- **Superposition:**
  - 完 is grouped as [0,1,2] for 宀, [3,4] for 二 and [5,6] for 儿.
  - 敬 is grouped as [0,1,2] for 艹, [3,4] for 勹, [5,6,7] for 口 and [8–11] for 攵.
- **Content policy (§3c):** nothing dropped.

## Verification
- Discoverable rows with no level: **0**
- Every one of the 24 promoted rows has partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown and difficulty filled in.
- frequencyScore drift among discoverable rows: **0**. Corpus-wide, 166 non-discoverable rows drift; none are in this batch.
- Validator-approved or flagged rows touched this run: **0**, so no validated field could have moved.
- zh discoverable count: **47630**. This counts a moving subset that grows as the backfill continues.
- weekly_all usage at the end: **75.4%** (cap 85%; resets 2026-12-14T01:00Z).
