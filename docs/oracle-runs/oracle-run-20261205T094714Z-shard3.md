# Oracle run 2026-12-05T09:47:14Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`, and it reports `0 prompt(s) total across 0 script(s)`. Not parked.
- **Budget:** weekly_all was 54% at the start and 55% at the end. No five_hour/session window was returned. I completed one round.
- **Backup:** `server/backups/det-20261205T094720Z-20261205T094714Z-shard3-new.sql.gz`. Shard 1's 10:17Z backup deleted it under the shared KEEP=1 prune. The surviving copy is `/tmp/s34/det-20261205T094720Z-20261205T094714Z-shard3-new.sql.gz`.
- **§A1.5 pronunciation fix:** 安康市 (id 31799) was corrected to its cedict most-popular reading before enrichment.
- **§5:**
  - All 24 rows were promoted, and all 24 have POS, long definition, example sentences, frequency score, breakdown and a difficulty level.
  - Discoverable rows without a level, corpus-wide: 0.
  - Validated fields written after the round started: 0.
  - Orphaned breakdown senses, corpus-wide: 0.
  - Corpus count is 38,672 discoverable of 114,701 zh rows. This is a moving subset.
- **§3c:** no drops. 初探 is still excluded as the structural residual.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 子鼠 | 31071 | 6 | — | 抗 | 45215 | 5 | — |
| 安康市 | 31799 | 6 | — | 抗原 | 45219 | 6 | 种 |
| 富贵竹 | 33007 | 5 | 棵/盆/根 | 抗击 | 45231 | 5 | — |
| 对抗赛 | 33955 | 5 | 场 | 抗毒素 | 45239 | 6 | 种 |
| 小家鼠 | 34251 | 6 | 只 | 抗生素 | 45247 | 5 | 种 |
| 川端康成 | 36047 | 6 | — | 抗病毒药 | 45251 | 6 | 种 |
| 康 | 38171 | 5 | — | 抗菌素 | 45263 | 6 | 种 |
| 康平 | 38187 | 6 | — | 抗药能力 | 45267 | 6 | — |
| 康广仁 | 38191 | 6 | — | 抗议 | 45271 | 5 | — |
| 康乐县 | 38203 | 6 | — | 抗震 | 45275 | 5 | — |
| 康白度 | 38211 | 6 | 个 | 断裂 | 51747 | 5 | — |
| 有何贵干 | 54419 | 6 | — | 核分裂 | 56899 | 6 | — |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … hsk-level | Converged |
| frequency-score | Updated 24 |
| cluster-definitions | Updated 24. Review flags on 康 and 抗 |
| long-definitions | Updated 24. Two of my drafts failed first: 富贵竹 was over length and fixed on retry; 康 cited 小康社会, which contains the headword, so the reviewer rejected it and a retry won |
| longdef-citations | 0 prompts. Apply stamped |
| example-sentences | 24/24. The reviewer rejected 4 sentences (子鼠, 抗, 抗菌素, 抗震) and their rewrites passed |
| seg-audit | Reported glued tokens: 工人们→人们, 最好在→好在, 沈阳市, 得了, 简单地说, 成了 |
| classifier | 24 processed; 9 got a classifier |
| breakdown senses | Updated 22, failed 0 |
| breakdown elaboration | 12 notes. 11 were accepted by the validator, and my 安康市 draft was rejected for unverified history and then repaired. The 12: 子鼠, 安康市, 富贵竹, 对抗赛, 川端康成 (sound), 康平, 康乐县, 康白度 (sound), 抗原, 抗生素, 抗议, 有何贵干. The other 10 are null |
| superposition | 0 prompts (all 42 chars current). Apply stamped 22/22 |

## Flags for a human
- **CLUSTER REVIEW:** 康 and 抗 (raised by the clusterer's own review notes).
- **Segmenter quirks I could not fix:** it splits 陕西, 辽宁 and 西安 into single characters. The tagger got the least-bad senses: 宁 → "peaceful", and 西/安 → "west" / "safe / peaceful".
- **Breakdown senses (best guesses):**
  - 川端康成, 康广仁 and 康白度 are names or phonetic loans, so their character senses are placeholders.
  - 原 in 抗原 is "cause / source"; this one was flagged for review.
- **Backup pruning:** this run's backup was deleted by another shard's KEEP=1 prune, as in earlier rounds; the /tmp copy survives.

## Sample content
- **Elaboration, 抗生素:** “Anti-life element”: a substance that kills living germs, a calque of “antibiotic”.
- **Elaboration, 有何贵干:** “Have what noble business”: politely treating the visitor's errand as important.
