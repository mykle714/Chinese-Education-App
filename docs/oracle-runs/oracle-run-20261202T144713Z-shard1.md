# Oracle run: shard 1/2, zh, NEW (瓜/硬 batch)

- **Budget at end:** session 42% (resets 2026-12-02T18:10Z), weekly_all 66%
- **Backup:** `server/backups/det-20261202T144713Z-20261202T144713Z-shard1-new.sql.gz`
- **Convergence:** I re-ran the planner over this batch with `--shard=1/2`. It still reports `1 prompt(s) across 1 script(s)`: `backfill-breakdown-senses --words=皇恩`. This is the known structural block (same as 食品 / 苦苦 / 功率 / 隐隐 in earlier rounds). **Neither 皇 nor 恩 has `definitionClusters`**, so the script finds no clustered component, skips 皇恩 **without stamping it**, and every re-run does the same. A fresh export confirmed `Skipped: 1`, 0 prompts. Every other script reports nothing left. The run is not parked.
- **§5:** 24 of 25 rows were promoted (皇恩 is not ready, blocked on breakdown-senses). Discoverable rows without a level: 0. Validations rows touched: 0. The planner printed no cross-row drift for the batch.

## Promoted (24)
- 泰顺 63793
- 洋香瓜 63905
- 海景 64789
- 无害 69231
- 牌楼 70839
- 瓜 73323
- 瓜分 73325
- 瓜子脸 73329
- 瓜州县 73331
- 瓜果 73335
- 瓜菜 73343
- 瓜达尔港 73353
- 白求恩 75883
- 石楼县 78483
- 硬 78937
- 硬件 78939
- 硬来 78941
- 硬化 78943
- 硬实力 78945
- 硬干 78949
- 硬度 78951
- 硬推 78959
- 硬是 78961
- 硬木 78963

## Not promoted (1)
- 皇恩 76443 — blocked on `backfill-breakdown-senses`, because neither 皇 nor 恩 is clustered

## Per-script results
| Step | Result |
|---|---|
| numbered-pinyin through frequency-score | Updated 25 each |
| cluster-definitions | Converged. 瓜 has 2 clusters (melon / gourd, piece of gossip). 硬 has 5. 硬化 has 3. 硬是 has 2 |
| long definitions + citations | Updated 25. 硬干's over-cap gloss was replaced. A 吃瓜群众 citation was removed from 瓜, because it contains the headword |
| example sentences | Updated 25. 1 sentence was repaired: the reviewer rejected 硬's 她的英语很硬 as unnatural, and it became 他的技术很【硬】，老板很信任他。 (sense strong / capable). 12 segment exceptions were stored |
| classifier | 4 words got a classifier: 洋香瓜 → 个, 牌楼 → 座, 瓜 → 个, 瓜子脸 → 张. The other 21 get none |
| breakdown senses | Updated 22. 皇恩 was skipped (no clustered component) |
| breakdown elaboration | 10 notes, all accepted by the validator: sound 2 (瓜达尔港, 白求恩) and image 8 (泰顺, 洋香瓜, 牌楼, 瓜分, 瓜子脸, 硬件, 硬来, 硬实力). The other 13 are null |
| superposition | 0 prompts. Apply was run and stamped 23/23 |

## Flags
- **§3c:** no drops.
- **Segmentation splits applied:** 坏了 (×2), 吃的, 家的, plus the splits from the sentence #0 and #1 links.
- ⚠ CLUSTER REVIEW 硬: '(fig.) strong' is grouped with the quality/ability senses.
- ⚠ CLUSTER REVIEW 硬: 'substantial' is placed with the food sense.
- ⚠ CLUSTER REVIEW 硬是: the emphatic 'really' sense could be merged with 'stubbornly'.
- ⚠ SHORT GLOSS REVIEW 硬化 → "to become rigid".
- ⚠ SHORT GLOSS REVIEW 硬 → "laboriously".

## BREAKDOWN SENSE REVIEW
- 皇恩's stored breakdown glosses 皇 as "surname Huang", which is the wrong sense; it means "emperor / imperial" here. It will stay wrong until 皇 is clustered and 皇恩 is re-tagged.
- The transliterations have no phonetic label: 瓜达尔港 (瓜/达/尔) and 白求恩 (白/求). Place names 泰顺, 瓜州县 and 石楼县 took literal readings.
