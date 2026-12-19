# Oracle run: shard 1/2, zh, NEW (遗/楼/泰/瓜/恩 batch)

- **Budget at end:** session 6%, weekly_all 69%
- **Backup:** `server/backups/det-20261202T174718Z-20261202T174718Z-shard1-new.sql.gz`
- **Convergence:** I re-ran the planner over this batch with `--shard=1/2`. It reports only `backfill-breakdown-senses --words=皇恩` (1 prompt). That is the same structural block as the previous rounds, so the run converged. The run is not parked.
- **§5:** 24 of 25 rows were promoted. Discoverable rows without a level: 0. Validations rows touched: 0. No cross-row drift was printed.
- **§3c drops:** none. 青楼 ("brothel", literary) was kept because it is not explicit.

## Promoted (24)
- 遗落 108231
- 遗骨 108241
- 遗体 108243
- 酒楼 109161
- 酸黄瓜 109369
- 重于泰山 109753
- 重楼 109761
- 金瓜 110195
- 银楼 110663
- 长泰区 112043
- 开恩 112481
- 阿勒泰市 113343
- 阿尔泰 113533
- 阿尔泰语 113537
- 阿美恩斯 113583
- 雅恩德 114735
- 雨女无瓜 115481
- 灵恩派 116411
- 青楼 116523
- 顶楼 117401
- 风景线 118297
- 香瓜 119301
- 鬼楼 121125
- 麻瓜 122503

## Not promoted (1)
- 皇恩 76443 — blocked on `backfill-breakdown-senses`. 皇 and 恩 have no definition clusters, so the script skips the word without stamping it.

## Per-script results
| Step | Result |
|---|---|
| numbered-pinyin | 24 |
| dictionary-breakdown | 24 |
| process-definitions-array | 8 on the first pass, then 2 + 3 + 3 over three re-applies. The chain oscillated (see below) and stopped once all 18 applicable rows were stamped at v3 |
| parts-of-speech | 25 |
| word-forms | 24 |
| hsk-level | 24 |
| frequency-score | done |
| cluster-definitions | 25. CLUSTER REVIEW flags: 金瓜 (the mace sense is archaic), 开恩 (the religious sense was split by register), 阿勒泰市 and 阿尔泰 (toneless reading healed to a1), 雨女无瓜 (uncertain POS). There were no SENSE RENAMED or SPLIT lines |
| long-definitions | 25, 0 flagged |
| longdef-citations | "Nothing to translate", then stamped |
| example-sentences | Updated 24, Failed 0. Segmentation audits caught wrongly glued segments: 成了 (in 成了一道风景线), 多年 (in 一百多年 and 很多年), 合办 (in 适合办婚宴) |
| classifier | Updated 24 (13 with a classifier, 11 with none) |
| breakdown-senses | Updated 23, Skipped 1 (皇恩), Failed 0 |
| breakdown-elaboration | 19 notes, all accepted by the validator. 5 null (遗落, 酸黄瓜, 长泰区, 顶楼, 鬼楼). Origin notes: 重于泰山 (Sima Qian), 雨女无瓜 (accent meme), 青楼, 麻瓜. Sound notes: 阿勒泰市, 阿尔泰, 阿尔泰语, 阿美恩斯, 雅恩德 |
| superposition-groups | 0-prompt export, then apply: 24/24 complete |

## Review notes
- **The short-gloss rewrites need checking:**

  | Word | New short gloss |
  |---|---|
  | 遗体 | "remains of the dead" |
  | 重于泰山 | "extremely weighty" |
  | 遗落 | "to leave behind" |
  | 金瓜 | "pumpkin" |
  | 风景线 | "scenic stretch" |

  At cluster level, 金瓜's mace sense became "pumpkin-headed mace", and 风景线's senses became "scenic route" and "standout attraction".
- **Script design issue: `backfill-process-definitions-array.js` has no done-gate under `--words`.** Every apply re-captures rows whose definitions the previous link changed, so the chain does not converge on its own. I stopped once SQL showed all applicable rows stamped at v3 and the planner had cleared the step. Captured prompts for 遗体, 重于泰山, 银楼, 顶楼 and 香瓜 were left unanswered on purpose. The script should skip rows already stamped at the current version, unless `--force` is passed.
- **Toneless `a` readings:** 阿尔泰语 and 阿美恩斯 keep a toneless `a`. This is a pre-existing cedict import defect. The clusterer healed the reading only for 阿勒泰市 and 阿尔泰.
- **恩 has no clusters**, so it appears with no sense in the breakdowns for 开恩, 阿美恩斯, 雅恩德 and 灵恩派. 皇恩 is blocked for the same reason. Clustering the single characters 恩 and 皇 would unblock 皇恩 and fill these gaps.
- **Forced breakdown-sense labels:**
  - The phonetic characters in 阿勒泰市, 阿尔泰, 阿尔泰语, 阿美恩斯, 雅恩德 and 麻瓜.
  - The pun characters in 雨女无瓜.
  - 风 in 风景线 (tagged "wind"; it is part of 风景, "scenery").
  - 开 in 开恩.
