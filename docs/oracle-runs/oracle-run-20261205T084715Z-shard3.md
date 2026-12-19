# Oracle run 2026-12-05T08:47:15Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`, and it reports `0 prompt(s) total across 0 script(s)`. The first re-plan named `backfill-classifier` (14 rows); I ran it, and the second re-plan was 0/0. Not parked.
- **Budget:** weekly_all was 53% at the start and 54% at the end (53.5% precise); it resets 2026-12-07T01:00Z. No five_hour/session window was returned. I completed one round.
- **Backup:** `server/backups/det-20261205T084715Z-shard3-4.sql.gz`. Shard 1's backup at 09:17Z deleted it under the shared KEEP=1 prune, and no /tmp copy was made this round. The nearest surviving dump is `server/backups/det-20261205T091715Z-shard1-new.sql.gz`, which postdates this round's writes.
- **§5:**
  - All 24 rows were promoted, and all 24 have POS, long definition, example sentences, frequency score, breakdown and a difficulty level.
  - Discoverable rows without a level, corpus-wide: 0.
  - Validated fields written after the round started: 0.
  - Orphaned breakdown senses, corpus-wide: 0.
  - Corpus count is 38,573 discoverable of 114,701 zh rows. This is a moving subset.
- **§3c:** no drops. 周永康 and 反分裂法 were written neutrally.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 下沉 | 1967 | 5 | — | 在此 | 24795 | 5 | — |
| 中和抗体 | 3279 | 6 | — | 在此后 | 24799 | 5 | — |
| 以和为贵 | 6435 | 6 | — | 报载 | 26011 | 6 | — |
| 伊玛目 | 6771 | 6 | 位/名 | 多此一举 | 27243 | 5 | — |
| 低沉 | 7151 | 5 | — | 奥康纳 | 29543 | 6 | — |
| 值此 | 8899 | 6 | — | 如此 | 30035 | 4 | — |
| 分裂主义 | 13523 | 6 | — | 录像带 | 111031 | 5 | 盘/盒/卷 |
| 反分裂法 | 18163 | 6 | 部 | 险境 | 114511 | 6 | — |
| 反抗者 | 18247 | 5 | 名/个 | 震动力 | 116119 | 6 | — |
| 周永康 | 20851 | 6 | — | 震源机制 | 116143 | 6 | — |
| 单身贵族 | 22767 | 5 | 个/位 | 震级 | 116147 | 6 | — |
| 因此 | 23927 | 4 | — | 青紫 | 116559 | 6 | — |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … frequency-score | Converged |
| cluster-definitions | Updated 24 |
| long-definitions | Updated 24 |
| longdef-citations | 0 prompts. Apply stamped |
| example-sentences | Converged: 21 + 3 updated, 0 failed. The reviewer's 3 retries were accepted |
| seg-audit | Reported glued tokens: 有帮助, 成了, 得很 |
| breakdown senses | Updated 24, failed 0 |
| breakdown elaboration | 9 notes, all accepted by the validator: 中和抗体, 以和为贵, 伊玛目 (sound), 低沉, 单身贵族, 多此一举, 奥康纳 (sound), 录像带, 青紫. The other 15 are null |
| superposition | 2 prompts (沉, 玛). Updated 2; 24/24 complete |
| classifier | 24 processed; 5 got a classifier |

## Flags for a human
- **CLUSTER REVIEW:**
  - 奥康纳: the surname and the person share one cluster.
  - 低沉: the weather sense ("overcast") is split from the mood sense.
- **Inconsistency:** 值此's cluster POS is adverb, but its `partsOfSpeech` says preposition.
- **Breakdown senses (best guesses):**
  - 伊玛目 and 奥康纳 are phonetic transliterations, so their character senses are placeholders.
  - 康 in 周永康 is part of a given name.
  - 身 in 单身贵族 and 多 in 多此一举 are best guesses.
- **Backup pruning:** this run's backup was deleted by another shard's KEEP=1 prune, the same pattern as earlier rounds.

## Sample content
- **Elaboration, 以和为贵:** “Take harmony as precious”: a Confucian maxim that keeping the peace is worth more than winning.
