# Oracle run 20261203T221712Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T221714Z-20261203T221712Z-shard1-4-new.sql.gz`. `KEEP=1` has since rotated it out (the shard 0 backup ran at 23:02).
- **Batch (25):** 八仙, 出彩, 加里曼丹, 包谷, 北鼻, 十日谈, 可念, 周旋, 外错角, 多彩, 夜神仙, 大放异彩, 大谈特谈, 天仙, 天旋地转, 安曼, 小仙女, 展翅, 巴仙, 布谷, 座谈, 彩, 彩印, 彩带, 彩旗
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| Corpus-wide orphaned senses | 0 |
| Usage at end | weekly_all 17%, resets 2026-12-07. five_hour was not reported |

## Steps
| Step | Outcome |
|---|---|
| example-sentences | 25/25. The reviewer rejected 彩 #0, 巴仙 #1, 座谈 #2 and 可念 #2; all 4 were repaired. The segment audit split 在地, 三条, 大学生, 真是, 有的 (re-segmented 所有) and 顶上 (re-segmented 山顶) |
| classifier | 25 rows: 10 got a classifier, 15 got none |
| breakdown-senses | 23 updated. No character was omitted; 9 review notes |
| breakdown-elaboration | 24 rows written: 14 notes accepted, 8 null (八仙, 外错角, 多彩, 天仙, 展翅, 彩印, 彩带, 彩旗), 2 rejected and then repaired. 出彩 had invented imagery and became "Put out color". 巴仙 wrongly said "via Malay" and now says it spells out English "percent" |
| superposition-groups | 旋 grouped `[[0,1],[2,3],[4,5],[6,7,8],[9,10]]`; 1 updated |

## Flags for human review
- **CLUSTER REVIEW:** 出彩, 可念, 周旋, 夜神仙, 天旋地转, 安曼, 小仙女, 彩.
- **SHORT GLOSS REVIEW:** 出彩 "to shine", 天旋地转 "upheaval", 小仙女 "spoiled young woman".
- **Source defect:** 安曼's pinyin is "an màn". The first syllable has no tone.
- **Breakdown-senses review notes:** 出彩, 加里曼丹, 包谷, 北鼻, 可念, 大放异彩, 安曼, 巴仙, 布谷. These are mostly transliterations and phonetic loans.
- **Character sense gaps** (example-sentence tagging found no fitting cluster):
  - 中 has no "to win" (zhòng) sense; it was tagged "in / within / among";
  - 一家 has no "a shop" sense; it was tagged "a school or group".
- **Segmentation:** in the 彩 sentences, 彩票 is segmented 彩 + 票 and 喝彩 is segmented 喝 + 彩.
- **Still open from earlier rounds:** the 销 "to melt" `--force` and the 大宗 #2 / 宗主国 #2 regenerate path.
