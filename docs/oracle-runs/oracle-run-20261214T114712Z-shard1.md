# Oracle run — 2026-12-14T11:47Z (cron shard 1/2, role NEW, zh only)

**Ending:** the batch converged apart from the known stall. The final planner over the batch's own word list (`--shard=1/2`) printed **3 prompts across 1 script**: `backfill-breakdown-senses --words=扣扣,融融,霍霍`. Those three rows are the all-unclustered stall: their component characters have no `definitionClusters`, so the script skips the rows and never stamps them. Every other step printed 0. No guardrail tripped.

## Session budget
| Window | Reading at start | Reading at end | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 11:47Z → ~12:50Z | weekly_all 8% (five_hour not reported) | weekly_all 8% (7.7 precise), weekly_scoped 0% | 1 | none |

**Flat reading:** usage stayed at 8% (7.2 → 7.7 precise across the previous round and this one). On Ultra, a full 25-word round has read about 0.5 points or less before, so a flat integer is expected. Every answer was authored into `server/logs/oracle-answers.shard-1-2.jsonl` and replayed by apply, so the answer path is provably this session's. The run continued.

## Backup
`server/backups/det-20261214T114714Z-shard1-r1147.sql.gz` (61M)
Restore: `gunzip -c server/backups/det-20261214T114714Z-shard1-r1147.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (21)
娘娘 30553 (L5), 娘子 30557 (L5), 字迹 31197 (L5), 存续 31237 (L6), 宗教法庭 32071 (L6), 家娘 32593 (L6), 家庭 32613 (L2), 家庭主妇 32615 (L4), 家庭成员 32619 (L3), 家庭暴力 32621 (L5), 审批 33331 (L6), 将今论古 33681 (L6), 小袋 34499 (L5), 少块肉 34633 (L6), 山核桃 35419 (L6), 布袋 36881 (L5), 布袋弹 36883 (L6), 师娘 37091 (L6), 庭园 38147 (L6), 庭外 38149 (L6), 庭院 38153 (L5).

**Not ready (left un-promoted):** 扣扣 44655, 融融 96535 and 霍霍 116221, all blocked on `backfill-breakdown-senses` (the stall). This is the **fifth** consecutive shard-1 round in which they took 3 of the 25 batch slots. Two fixes would end it: stamp the all-unclustered case in the script, or add the three words to the exclusion file until 扣/融/霍 are enriched.

**Corpus after the round:** 48,722 discoverable out of 114,701 zh rows.

## Content-policy drops (§3c)
1 drop: **娘炮** (slur, "effeminate man / sissy" is its only sense). It is logged in `server/logs/oracle-concerns.md` and added to `server/scripts/backfill/shared/oracle-excluded-words.json`. That file is a modified tracked file in the working tree and has not been committed.

## Per script
| Script | Result |
|---|---|
| dictionary-breakdown, process-definitions-array, parts-of-speech, backfill-icons, word-forms, hsk-level, frequency-score | converged |
| cluster-definitions | Updated. I left reviewNotes on 娘娘, 娘子, 布袋 and 师娘, but the `⚠ CLUSTER REVIEW` stdout lines were not captured verbatim (they were lost when the context was compacted). No SENSE SPLIT / SENSE RENAMED lines were seen. |
| long-definitions | Updated. The reviewer rejected the first draft for 娘娘; the retry was accepted and the chooser picked the Opus draft. |
| longdef-citations | converged |
| example-sentences | Sentences 0–2 for every word, through generate → review → seg-audit → tagger. Opus repaired 2 flagged sentences: 小袋 (now "你可以把钥匙放进这个小袋里。") and 少块肉 (now "跟他说声对不起，你会少块肉吗？"). The seg-audit flagged 成了; 看不清, 得很 and 做法; and 好不好 (in "你跟家娘的关系好不好？") and 一家 (in "开一家饭馆"). |
| classifier | 21 updated. 娘娘/娘子/家娘/师娘 → 位; 家庭 → 个; 家庭主妇/家庭成员 → 位,个; 小袋 → 个; 山核桃 → 颗,个; 布袋 → 个,只; 布袋弹 → 发,颗; 庭园/庭院 → 座,个. All others → []. |
| breakdown-senses | 21 updated, 3 skipped (the stall), 0 failed |
| breakdown-elaboration | 21 generator prompts: 13 null and 8 notes to review. The reviewer accepted 7. It rejected 庭外 (restates_definition: "Court outside" just is "out-of-court"), and the retry answered null. |
| superposition-groups | 0 prompts (37 characters already current); apply stamped 21 of 21 rows |

## A1.5 pronunciation
No readings were changed. **少块肉** is stored as "shǎo kuài roù", with the tone mark on the wrong vowel (it should be ròu). It was left as is and needs a human fix.

## Breakdown sense review flags (verbatim)
- ⚠ BREAKDOWN SENSE REVIEW 娘娘: 娘: 娘娘 'empress/goddess' — closest is 'young lady' (a woman of rank); 'mother' also plausible for the dialect sense
- ⚠ BREAKDOWN SENSE REVIEW 家庭主妇: 主: 主妇 'mistress of the house' — owner/master of the household
- ⚠ BREAKDOWN SENSE REVIEW 家庭成员: 成: 成员 'member' — 成 here means 'complete/form a whole'; no exact candidate, picked closest
- ⚠ BREAKDOWN SENSE REVIEW 山核桃: 核: 核桃 'walnut' — the nut/stone sense
- ⚠ BREAKDOWN SENSE REVIEW 师娘: 娘: 师娘 'teacher's wife' — a respectful term for a married woman; neither 'mother' nor 'young lady' fits exactly

## Guardrail evidence
- Validator-reviewed fields overwritten since the round start: **0 rows**.
- `discoverable_without_level` = **0**.
- Promoted rows with a null required column: **0**.
- Orphaned breakdown senses, corpus-wide: **0**.

## Sample content
- **少块肉** long definition: "Said to mean that doing something will cost you nothing. It is mostly used in the negative, as in saying it won't kill you to help out or to try once." Cluster: `(won't) hurt to do` (verb, frequency 3).
- **庭外** long definition: "Describes something agreed or settled between the two sides in a lawsuit without a judge deciding the case."
- Example sentences: "帮一下忙又不会【少块肉】，你就去吧。" / "两家公司最后达成了【庭外】和解。" / "夏天的晚上，一家人坐在庭院里乘凉。"
- Breakdown notes: 字迹 "“Character traces”: the marks your writing leaves behind, like footprints on a page." / 少块肉 "“Lose a chunk of flesh”: would a small favor really cost you a piece of yourself? Used to say it won't." / 山核桃 "“Mountain pit peach”: a walnut is a “pit peach”, and hickory is its wild cousin from the hills."

## Uncertain / for a human
- **娘娘:** sentence 3's translation renders it as "my mother" (the dialect sense).
- **Icon stand-ins:** 家娘's icon is a grandmother and 布袋弹's is a shotgun.
- **杭州** is under-segmented as 杭 / 州 in a sentence; the seg-audit cannot repair under-segmentation.
- **Breakdown-sense gaps:** 庭 is still glossed "main hall" (no courtyard/court cluster), so the breakdowns for 家庭, 庭外, 庭园 and 庭院 show a weak gloss.
- **Self-review:** in oracle mode I wrote these answers and also acted as their reviewer.
