# Oracle run 20261208T154709Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T154711Z-20261208T154709Z-shard3-new.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; §3 refresh skipped per worker role)
- **Batch (24):** 版税, 税务, 税法, 纳税, 网络直径, 要径, 评价量规, 评委, 评比, 评章, 评语, 评论员, 评议会, 猪下水, 猪尾巴, 负增长, 通行税, 重评, 门径, 关税, 优, 优先级, 优胜, 优化
- **Dropped:** 阴径 (id 113987). It is a junk headword, not a content-policy drop. It was added to `oracle-excluded-words.json` and logged in `oracle-concerns.md`.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | applied |
| cluster-definitions | applied, with 3 CLUSTER REVIEW lines (below) |
| long-definitions, longdef-citations | applied |
| example-sentences | 24/24 updated. The reviewer rejected 3 sentences (优 s0, 评委 s1, 网络直径 s2); all were rewritten and the rewrites accepted. |
| classifier | 9 with, 15 without. 税法 部; 要径 条; 评价量规 份/个; 评委 位/名; 评语 条/段; 评论员 位/名; 评议会 个; 猪下水 副; 猪尾巴 根/条 |
| breakdown-senses | 22 updated; 版税 skipped (see below) |
| breakdown-elaboration | 7 notes (优先级, 版税, 评价量规, 评议会, 通行税, 门径, 关税); the rest null |
| superposition | 0 to author; 23/23 word rows complete |

## Review lines
- CLUSTER REVIEW:
  - 优胜 split into "winning" (freq 3) and "superior" (freq 2).
  - 评委 split into "a judge (on a panel)" (4) and "judging panel" (3).
  - 负增长: "economic recession" was kept inside "negative growth".
- ⚠ BREAKDOWN SENSE REVIEW 关税: 关 = "mountain pass" was the closest label, because 关 has no "customs checkpoint" sense.
- ⚠ BREAKDOWN ELABORATION REVIEW 评语: the draft restated the definition, so it was nulled on repair.
- Seg-audit splits reported:
  - 得很: 版税, 评论员, 网络直径
  - 都会: 评比
  - 得了: 评比
  - 有了: 评价量规
  - 不得: 门径
- No SENSE SPLIT or SENSE RENAMED lines.

## Convergence & promotion
- Planner re-run over the batch: **1 prompt across 1 script**, `backfill-breakdown-senses --words=版税`. This is the known all-unclustered stall: neither 版 nor 税 has `definitionClusters`, so the script skips the row without stamping it. Per the standing note, I did not loop on it.
- `promote-discoverable.js --apply`: Considered 24 | Promoted 23 | Not ready 1 (版税, blocked on breakdown-senses).

## Verification (§5)
- Validations touched: 0
- discoverable_without_level: 0
- Batch rows with null required enrichment: 优 has `breakdown` NULL, which is expected for a single character (the step is multiChar-only). 版税 is not discoverable (stall).
- Breakdown-sense orphan drift (corpus-wide): 0, no rise.
- Corpus discoverable: 44934. This is a moving subset.

## Samples
- 关税 long def: "A tax a country puts on goods coming in from, or sometimes going out to, other countries…"
- 门径 elab: "“Door path”: the gate and path into a field, the way to get started."

## Usage at end
- weekly_all 43.8% (resets 2026-12-14T01:00Z); no five_hour window open. Not parked.
