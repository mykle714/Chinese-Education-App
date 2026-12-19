# Oracle run 20261209T203220Z (shard 2/4, NEW, zh)

- **Scope:** `--new --shard=2/4`, zh only. The batch (25 words) is the 厂/邦/句 family:
  供词, 供货商, 供销商, 保苗, 出厂, 化工厂, 厂, 友邦, 反乌托邦, 受访者, 句句实话, 句容市, 命令句, 土邦,
  多难兴邦, 奥里萨邦, 安得拉邦, 专访, 小冲突, 布氏菌苗, 常来常往, 厂史, 厂家, 厂矿, 厂长
- **Backup:** `server/backups/det-20261209T203220Z-20261209T203220Z-shard-2-4.sql.gz`. The shard-3 backup at 20:47 has already pruned it (KEEP=1 is shared across shards).
- **Result:** converged (the planner re-run found 0 prompts across 0 scripts). **Promoted 25/25.**
- **Verification:**

  | Check | Result |
  |---|---|
  | `discoverable_without_level` | 0 |
  | Validated fields overwritten | 0 |
  | Batch rows missing a required field | 0 |
  | zh discoverable rows (a moving subset) | 47,704 |

- **Usage:** weekly_all was 76.2% at the end of the round.

## Fixes and decisions
- **A1.5 pronunciation fixes:**
  - 厂: han3 → chang3
  - 受访者: tone fix
  - 奥里萨邦: changed to ao4 li3 sa4 bang1
  - 安得拉邦: changed to an1 de2 la1 bang1
- **Classifiers:**
  - 13 nouns got a classifier: 供词 份; 供货商 家; 供销商 家; 化工厂 家/座; 厂 家/座; 受访者 名/位; 专访 篇/次; 小冲突 次/场; 布氏菌苗 支/剂; 厂史 部/本; 厂家 家; 厂矿 家/座; 厂长 位.
  - The generic 个 was left off 友邦, 命令句, 土邦 and 厂长.
- **Breakdown elaboration:**
  - 7 notes were accepted.
  - 供词's image note ("offered words") was rejected because in this word 供 means "confess". Its repair was answered "no note", so the stored note is NULL.
  - The other 16 notes were NULL from the start.
- **Example sentences:** the reviewer rejected the "种米" sentence for 安得拉邦. It was rewritten as 安得拉邦有很多农民种水稻.
- **Seg-audit:** flagged 的话 and 过活.

## Review items (for a human)
- **Cluster review flagged:** 专访, 厂家, 厂, 句句实话, 多难兴邦, and 供词 (its "Taiwan pr." gloss is stored as a sense).
- **Weak glosses:**
  - 多难兴邦's gloss ("adversity builds") is weak.
  - 专访's short gloss duplicates "special interview".
- **Transliteration characters:** in 奥里萨邦, 安得拉邦 and 布氏菌苗 these got placeholder breakdown senses, each with a reviewNote.
- **Out of batch, not fixed:** 奥委会's tone column reads '034'.
