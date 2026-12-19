# Oracle run 20261204T011710Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261204T011712Z-20261204T011710Z-shard1-4-new.sql.gz` (already rotated out by `KEEP=1`; a later shard's backup replaced it).
- **Batch (25):** 罗曼诺, 翅子, 胡越, 自旋, 苏仙区, 观念, 言谈, 谈何容易, 谈天说地, 谈性色变, 谈虎色变, 谈资, 诺曼底, 诺曼第, 谷地, 象鼻虫, 超越, 越, 越城区, 越文, 越界, 越西县, 足球迷, 回旋, 回旋余地
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 (越 has no breakdown because it is a single character, which is expected) |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| Orphaned breakdown senses (corpus-wide) | 0 |
| Usage at end | weekly_all 21%, resets 2026-12-07T01:00Z |

## Steps
| Step | Outcome |
|---|---|
| clusters, short gloss, long-def and the other upstream steps | 25/25. Multi-cluster words: 翅子, 胡越, 观念, 言谈, 越 (4 senses), 越文, 越界. The long-def reviewer rejected 翅子 (wing), 胡越 (calamity) and 诺曼第; all three were repaired |
| example-sentences | 25/25. The reviewer rejected 翅子 (鱼翅子), 胡越 (这场胡越) and 越 (越权 used as a compound); all three were repaired. 越 also got a coverage sentence for its "Yue peoples (historical)" sense. The segment audit flagged 要不, 族人 and 得很 |
| classifier | 25 rows: 5 got a classifier (翅子, 观念, 谷地, 象鼻虫, 足球迷), 20 got none |
| breakdown-senses | 24 updated |
| breakdown-elaboration | 15 notes accepted and 9 null. 罗曼诺, 诺曼底 and 诺曼第 are kind "sound"; 胡越, 苏仙区, 谈何容易, 谈虎色变, 越城区 and 越文 are kind "origin". 谈资 was rejected for invented imagery and repaired to null |
| superposition-groups | 0 prompts (44 characters already current); apply stamped 24/24 rows |

## Flags for human review
- **CLUSTER REVIEW:** 越界 "could merge".
- **SHORT GLOSS REVIEW:** 越文 → "Vietnamese writings"; 越西县.
- **Breakdown-senses review notes:**
  - the transliterated characters in 罗曼诺, 诺曼底 and 诺曼第 only have placeholder senses;
  - 越 has no place-name or "Vietnam" sense. 越文 and 越城区 were tagged "Yue peoples (historical)", and 越西县 was tagged "to exceed" as a best guess;
  - 苏 in 苏仙区 was tagged "Su (surname)" after the immortal Su Dan;
  - 容 in 谈何容易 has no candidate that fits on its own.
- **Segmentation defects in sentences:**
  - place names were split: 绍兴, 四川, 湖南, 成都;
  - 登陆 was split into 登 + 陆 in an 诺曼底 sentence;
  - the audit missed a 成了 split in 谈资 #1, which was tagged with its closest sense.
