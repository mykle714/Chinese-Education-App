# Oracle run: shard 1/2, zh, NEW (硬/景/瓜 batch)

- **Budget at end:** session 60%, weekly_all 67%
- **Backup:** `server/backups/det-20261202T154716Z-20261202T154714Z-shard1-new.sql.gz`
- **Convergence:** I re-ran the planner over this batch with `--shard=1/2`. It still reports only `backfill-breakdown-senses --words=皇恩` (1 prompt). That is the same structural block as the previous round: the script skips 皇恩 without stamping it, so the run converged. The run is not parked.
- **§5:** 24 of 25 rows were promoted, and all 24 have POS, long definition, example sentences, frequency score, breakdown and difficulty. Discoverable rows without a level: 0. Validations rows touched: 0. Corpus-wide breakdown-sense orphans: 0.
- **§3c drops:** none.

## Promoted (24)
- 硬气 78969
- 硬派 78971
- 硬生生 78975
- 硬盘 78977
- 硬笔 78983
- 硬纸 78985
- 硬领 78999
- 硬骨鱼 79001
- 科罗恩病 80583
- 红景天 83813
- 绝景 84849
- 维京人 85373
- 置景 86709
- 罗恩 86849
- 背景虚化 89329
- 背景音乐 89331
- 胡瓜 89481
- 脑瓜 90025
- 航站楼 91787
- 苦瓜脸 92699
- 茶楼 93015
- 莱恩 93771
- 蒙恩 94409
- 虫害 96721

## Not promoted (1)
- 皇恩 76443 — blocked on `backfill-breakdown-senses`. See the 20261202T144713Z report.

## Per-script results
| Step | Result |
|---|---|
| example-sentences | 72 sentences, Failed 0. Segmentation audits caught 9 wrongly glued segments: 把门, 吃的, 真是, 得了, 你好, 存在, 用人, 坏了, 里加 |
| classifier | Updated 24 (14 with a classifier, 10 with none) |
| breakdown-senses | Updated 24 (皇恩 skipped) |
| breakdown-elaboration | 18 notes accepted by the validator, 6 null. Sound-type notes for 科罗恩病, 维京人, 罗恩, 莱恩 |
| superposition-groups | 24/24 stamped (0-prompt export, then apply) |

## Review notes
- **Forced breakdown-sense labels** (the closest existing cluster; each is explained in reviewNotes):
  - the transliteration characters in 科罗恩病, 维京人 and 罗恩 (no phonetic label exists)
  - 乐 in 背景音乐 (tagged "happy", because there is no music cluster)
  - 生 in 硬生生
  - 天 in 红景天
- **Segmenter gaps:**
  - 西藏 was split into 西/藏 and tagged west/Tibet.
  - 波特 in 哈利·波特 has no sense tag, because only porter/baud are listed.
- **Data:** 科罗恩病's cedict sense label has the typo "Krohn's". The content itself says Crohn's.
- **Content:** the 茶楼 long definition mentions a Guangdong/HK custom.
