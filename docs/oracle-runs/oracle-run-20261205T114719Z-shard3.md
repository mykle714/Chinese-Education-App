# Oracle run 2026-12-05T11:47:19Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`, and it reports `0 prompt(s) total across 0 script(s)`. Not parked.
- **Budget:** weekly_all was 57% at the start and 57% at the end (resets 2026-12-07T01:00Z). No five_hour/session window was returned. I completed one round.
- **Backup:** `server/backups/det-20261205T114713Z-shard3-4.sql.gz`. Another shard's KEEP=1 prune has already deleted it. The surviving copy is `/tmp/s34/det-20261205T114713Z-shard3-4.sql.gz`.
- **§5:**
  - All 24 rows were promoted. All 24 have POS, long definition, example sentences, frequency score, breakdown, classifier and difficulty.
  - Discoverable rows without a valid level, corpus-wide: 0.
  - Approved or flagged validations on rows whose example sentences were rewritten this round: 0.
  - Rows with an orphaned breakdown sense, corpus-wide: 0.
  - Corpus count is 38,868 zh discoverable. This is a moving subset.
- **§3c:** no drops. 初探 is still excluded (structural residual).
- **§A1.5:** fixed the tone for 阿玛尼 (id 113559) to a1 ma3 ni2 / `132`.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 索多玛 | 84343 | 6 | — | 贵阳市 | 102391 | 5 | — |
| 老鼠尾巴 | 87935 | 6 | 条 | 超载 | 103627 | 5 | — |
| 血沉 | 96975 | 6 | — | 载具 | 105095 | 6 | — |
| 裂口 | 97735 | 5 | 道/条 | 载弹量 | 105099 | 6 | — |
| 裂片 | 97739 | 6 | 片/块 | 载歌载舞 | 105103 | 5 | — |
| 裂变 | 97747 | 6 | — | 载道 | 105115 | 6 | — |
| 裂变产物 | 97751 | 6 | — | 载重量 | 105119 | 6 | — |
| 裂开 | 97755 | 4 | — | 运载量 | 107447 | 6 | — |
| 贵南县 | 102347 | 6 | — | 配载 | 109099 | 6 | — |
| 贵国 | 102351 | 5 | — | 阿玛尼 | 113559 | 5 | — |
| 贵干 | 102363 | 6 | — | 阴沉 | 113975 | 5 | — |
| 贵德县 | 102367 | 6 | — | | | | |
| 贵族化 | 102371 | 6 | — | | | | |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … hsk-level, frequency-score | Converged |
| cluster-definitions | Converged, with review notes (below) |
| long-definitions | Converged |
| longdef-citations | 0 prompts. Apply stamped |
| example-sentences | 24/24. Four multi-sense words (裂片, 裂变, 贵族化, 载具) needed extra sentence slots |
| seg-audit | Reported glued tokens: 有人 (from 没有人), 我去 (让我去查), 要有, 放过 (放过羊), 外流 (往外流), 家小 (好几家小公司), 在台 (在台湾) |
| classifier | Ran after the first re-plan. 3 of 24 got a classifier |
| breakdown senses | Updated 24, failed 0 |
| breakdown elaboration | 12 notes (2 sound, 1 origin, 9 image); the other 12 are null. Reviewer accepted all |
| superposition | 0 prompts (all 40 chars current). Apply stamped 24/24 |

## Flags for a human
- **CLUSTER REVIEW:**
  - 老鼠尾巴: the literal and figurative senses are kept together.
  - 裂口: the volcanic-vent sense is split off.
  - 裂片: "tear" vs "splinter", and "lobe" is technical.
  - 贵干: "what brings you?" is kept with "your business".
  - 贵族化: process and quality are split.
  - 载道: the literary "convey the Way" sense, and where "to express" belongs.
- **Tagging approximations:**
  - 西宁 was split into 西 + 宁 and tagged "west" and "peaceful". No candidate sense fit.
  - 成了 was tagged "to be done".
- **Breakdown senses (best guesses, each with a review note):**
  - Transliterations and place names have no fitting sense. 索 in 索多玛 → "to search". 贵 in 贵南县, 贵德县 and 贵阳市 → "precious". 阳 in 贵阳市 → "sun".
  - 载道 → "fill the road" reading. The "convey the Way" reading is the alternative.

## Sample content
- **Elaboration, 血沉:** “Blood sinking”: how fast red cells settle to the bottom of a tube of blood.
- **Elaboration, 载道:** “Fill the road”: complaints so many they crowd the streets.
- **Elaboration, 贵阳市 (origin):** “Gui sunny-side city”: named for lying on the sunny south side of Gui Mountain.
