# Oracle run 20261204T001710Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261204T001712Z-20261204T001710Z-shard1-4-new.sql.gz`.
- **Batch (25):** 曼岛, 曼珠沙华, 会错意, 查普曼, 横越, 水仙花, 清谈, 无精打彩, 犯错, 独放异彩, 球迷, 盘旋, 目迷五色, 直翅目, 真彩色, 神仙, 福彩, 秋水仙, 谷, 谷子, 谷神, 精神错乱, 结彩, 绝对观念, 罗曼史
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 (谷 has no breakdown because it is a single character, which is expected) |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| Usage at end | weekly_all 19%, resets 2026-12-07T01:00Z |

## Steps
| Step | Outcome |
|---|---|
| upstream steps (POS → clusters → long-def → …) | 25/25. Every word is a single cluster except 3: 神仙 (immortal + carefree person), 谷 (grain + valley) and 谷子 (millet + anime merch). The long-definition revisions of 谷神 and 绝对观念 won the adjudication |
| example-sentences | 25/25. The reviewer rejected 无精打彩 #0 and 谷 #0, and both were repaired. The segment audit flagged 都会 (犯错 #1), 就是 (清谈 #2), 家里 (独放异彩 #3, re-segmented as 画家/里) and 的话 (绝对观念 #3) |
| classifier | 25 rows: 10 got a classifier, 15 got none |
| breakdown-senses | 24 updated |
| breakdown-elaboration | 17 notes accepted and 7 null (犯错, 真彩色, 神仙, 谷子, 谷神, 精神错乱, 绝对观念). The validator rejected 无精打彩 for a wrong literal translation; it was repaired and then accepted |
| superposition-groups | 48 characters already current; apply stamped 24/24 rows |

## Flags for human review
- **CLUSTER REVIEW:** 曼岛, 曼珠沙华, 横越, 清谈, 无精打彩, 盘旋, 目迷五色, 谷子, 谷, 神仙.
- **Long definition:** 犯错 has borderline register commentary.
- **Breakdown-senses review notes:**
  - the transliterated characters 曼, 查 and 罗 only have placeholder senses;
  - 对 in 绝对 needs a check.
- **Character sense gaps** (example-sentence tagging found no fitting cluster):
  - 中 has no "to win" (zhòng) sense. "你中过福彩吗" was tagged "middle / center". This gap is still open from earlier rounds;
  - 收 has no "harvest" sense, so "收谷" was tagged "to receive / accept".
