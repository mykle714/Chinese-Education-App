# Oracle run: shard 1/2, zh, NEW (泰/害 batch)

- **Budget at end:** session 26% (resets 2026-12-02T18:10Z), weekly_all 65%
- **Backup:** `server/backups/det-20261202T134712Z-20261202T134712Z-shard1-new.sql.gz`
- **Convergence:** I re-ran the planner over this batch with `--shard=1/2`. It reported 0 prompts across 0 scripts, so the run is not parked.
- **§5:** all 25 rows are discoverable. Discoverable rows without a level: 0. Validations rows touched: 0. Orphan drift: 0.

## Promoted (25)
- 杀害 60761
- 毒害 60959
- 气楼 61495
- 水害 61761
- 波恩 63533
- 泰 63721
- 泰加林 63725
- 泰北 63727
- 泰和县 63731
- 泰安市 63739
- 泰安乡 63741
- 泰宁县 63743
- 泰山区 63747
- 泰州市 63751
- 泰文 63755
- 泰武 63763
- 泰水 63765
- 泰尔 63769
- 泰米尔 63775
- 泰县 63781
- 泰兴市 63783
- 泰西 63785
- 泰语 63787
- 泰达 63789
- 泰阿 63791

## Per-script results
| Step | Result |
|---|---|
| numbered-pinyin through frequency-score | Updated 25 each. For 泰, the reviewer rejected the noun POS, and the adjudicator picked the Opus answer. |
| cluster-definitions | Converged. 泰's senses were renamed ("peaceful / safe", "grand / most", "Mount Tai"), and the rename was carried forward to 3 sentence tags and 10 breakdown rows. 毒害 keeps literal poisoning and corrupting minds in one cluster. |
| long definitions + citations | Updated 25. The reviewer rejected 4 drafts (泰, 泰水, 泰西, 泰和县). For all four, the adjudicator picked the Opus retry. |
| example sentences | Updated 25, with 75 sentences. The reviewer flagged 2 sentences, and both were repaired: 泰's 泰斗 sentence was replaced with a 泰半 sentence, and 泰阿's redundant 故事 sentence was rewritten. 7 segment exceptions were stored. |
| classifier | 1 word got a classifier (气楼 → 座). The other 24 get none. |
| breakdown senses | Updated 24 |
| breakdown elaboration | 9 notes, all accepted by the validator: sound 5 (波恩, 泰加林, 泰尔, 泰米尔, 泰达), origin 2 (泰安市, from the Mount Tai saying; 泰水, from the 泰山 = father-in-law allusion) and image 2 (气楼, 泰西). The other 15 are null. |
| superposition | 0 prompts. Apply was run and stamped 24/24. |

## Flags
- **§3c:** no drops.
- **Segmentation splits applied:**
  - 个人, in 这个人
  - 早就, in 一早就
  - 奶奶的
  - 人们, in 工人们
  - The 书会, 顶上, 在台 and 杏树 splits from earlier links
- **Segmenter gaps:** 江苏 was split into 江 and 苏, 济南 into 济 and 南, and 姜堰 into 姜 and 堰.
- **Sentence tag:** 一家 in 一家公司 has no "one (company)" sense, so it was tagged without a sense.

## BREAKDOWN SENSE REVIEW
- 泰 has no "Thailand" label. 泰北, 泰文 and 泰语 had to take "peaceful / safe".
- The transliterations have no phonetic label: 波恩, 泰加林, 泰尔, 泰米尔 and 泰达. 泰武 and 泰阿 are opaque names.
