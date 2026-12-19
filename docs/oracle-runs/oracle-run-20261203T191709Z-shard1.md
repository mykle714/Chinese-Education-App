# Oracle run 20261203T191709Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T191711Z-20261203T191709Z-shard1-4-new.sql.gz`
- **Batch (25):** 展, 展品, 展望, 展现, 展开图, 干细胞, 广九铁路, 从犯, 指甲盖, 推展, 数九, 新冠病毒, 景山公园, 暗送秋波, 暴力犯罪, 柳园, 欧冠, 满园春色, 牌九, 牙冠, 犯上作乱, 犯人, 犯得上, 犯案, 犯罪分子
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 14% (resets 2026-12-07); five_hour not reported |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions | 25/25 |
| long-definitions + longdef-citations | 25/25. The 犯罪分子 long-def needed an opus retry; the 数九 long-def was shortened to fit the cap |
| example-sentences | 25/25. The segment audit covered 72 sentences and stored 5 segment exceptions (上去, 个人, 人们 among them). The reviewer flagged one 展 sentence; it was repaired as 贷款到期还不上的话，可以向银行申请【展】期。 and went through audit and labelling again |
| classifier | 12 rows got a classifier, 13 none (展品 件/个, 广九铁路 条, 暴力犯罪 起, 牌九 副, 牙冠 颗/个, 犯人/从犯/犯罪分子 个/名) |
| breakdown-senses | 24/24. No character was omitted |
| breakdown-elaboration | 14 notes, 10 null. The reviewer rejected two: 展开图 (invented “flattened box” simile), repaired and accepted; 景山公园 (“view hill” reading of 景 is not established), repaired to null |
| superposition-groups | 50 characters, all already current. 0 prompts; apply was run anyway to stamp the rows |

## Flags for human review
- **CLUSTER REVIEW:** 展, 展现.
- **SHORT GLOSS REVIEW:** 犯得上, 犯案.
- **Breakdown-senses review notes:**
  - 细 and 胞 in 干细胞: 胞 still has no “cell” sense, the same gap as last round;
  - 广 in 广九铁路: it abbreviates Guangzhou;
  - 冠 in 新冠病毒 and 欧冠;
  - 上 in 犯上作乱: it means “superiors”;
  - 犯, and 得 in 犯得上.
- **Still open from earlier rounds:** the 销 “to melt” `--force` and the 大宗 #2 / 宗主国 #2 regenerate path.
