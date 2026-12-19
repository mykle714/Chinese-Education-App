# Oracle run 20261204T083210Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so `--discoverable` was not run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T083210Z-shard2-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 招待, 接待员, 文具店, 方才, 有待, 期待, 柳永, 武将, 永不, 永胜县, 永和市, 永存, 永定区, 永宁县, 永无宁日, 江永县, 洋将, 用具, 留题, 异才, 破题, 科莫多龙, 等待, 自学成才, 茶具
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 (unchanged) |
| Corpus after | 36,213 discoverable of 114,701 zh. This is a moving subset |
| Usage | weekly_all 29% at the end (28% at preflight); no five_hour window reported |

## Promoted (id · level)
招待 46110 L5 · 接待员 47518 L5 · 文具店 50894 L4 · 方才 51806 L5 · 有待 54494 L6 · 期待 54962 L4 · 柳永 56706 L6 · 武将 60182 L6 · 永不 61998 L5 · 永胜县 62018 L6 · 永和市 62022 L6 · 永存 62034 L6 · 永定区 62038 L6 · 永宁县 62042 L6 · 永无宁日 62074 L6 · 江永县 62282 L6 · 洋将 63838 L6 · 用具 73970 L5 · 留题 74450 L6 · 异才 74650 L6 · 破题 78830 L6 · 科莫多龙 80594 L6 · 等待 82334 L4 · 自学成才 90854 L6 · 茶具 93002 L5

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions, POS, word-forms, hsk, frequency-score | done |
| cluster-definitions | 25/25. Three words have 2 clusters: 招待 [4,3], 方才 [3,2], 武将 [3,1] |
| long-definitions | 25/25 |
| longdef-citations | 0 prompts |
| example-sentences | 25/25. Rewrites accepted for 破题 and 自学成才. Segment exceptions stored for 完了, 在台, 不解, 都会, 得了, 十分, 得很 |
| classifier | 接待员 [名, 个, 位], 文具店 [家, 间], 武将 [员, 名, 位], 洋将 [名, 个, 位], 用具 [件, 套], 留题 [则, 首], 异才 [位, 个], 科莫多龙 [只, 条], 茶具 [套, 件]; the other 16 `[]` |
| breakdown-senses | 23/23 updated, 0 failed |
| breakdown-elaboration | 6 notes, 19 null. The validator accepted all 6. Notes: 招待, 有待, 洋将, 留题 (image); 破题 (origin, the eight-legged essay's opening section); 科莫多龙 (sound, Komodo, with 龙 = dragon) |
| superposition-groups | 0 prompts (all 42 characters already current); applied, 25/25 rows complete |

## Flags for human review
- **BREAKDOWN SENSE REVIEW:**
  - 科莫多龙: 科/莫/多 are a phonetic transliteration, so their per-character senses are nominal.
  - 招待: 招 was tagged "to beckon".
  - 洋将: 将 was tagged "a general". This is correct for the word's metaphor, but the word means a foreign sports player.
  - 破题: 破 was tagged "to expose the truth", the closest available sense to "break open".
- **Place names** (永胜县, 永和市, 永定区, 永宁县, 江永县) and the personal name 柳永 got no breakdown note on purpose. Their literal readings ("forever victory county") explain nothing.
