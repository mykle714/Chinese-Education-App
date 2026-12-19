# Oracle run — 2026-12-14T20:17Z (shard-0-2, REFRESH, zh)

## Session budget
| Window | Start → end (UTC) | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|---|
| 1 | 20:17 → 20:25 | 11% → 11% | not open (null) | 1 |

Ended at **6c case 1 (converged)**: `oracle-plan.js --words=<batch>` → `0 prompt(s) total across 0 script(s)`.
Usage stayed flat at 11%. The round was small (~78 short judge prompts), the reading is an
integer, and the plan is Ultra. Every answer came from `oracle-answers.shard-0-2.jsonl`, so
this is not a bypass signal.

## Backup
`server/backups/det-20261214T201713Z-shard0-refresh.sql.gz`.
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
Scope was `--discoverable`, 50 already-discoverable zh rows (不大离 … 不明事理). The only
pending step was `backfill-icons` v5 (`always`). No promotions; no new words.

## Per script: backfill-icons (v5)
- 30 of the 50 rows needed a judge (the other 20 resolved without one). The chain took
  7 apply passes: 30 + 27 + 11 + 7 + 1 + 1 + 1 = **78 prompts**, with 0 validator failures.
- Batch end state: 50/50 stamped, **48 with `iconId`**. Two rows are NULL because no
  candidate scored ≥3: **不对称** (search only ever returned a video-game logo) and
  **不待说** (best was a light bulb at 2/5).
- 不定积分 re-captured a prompt on 3 consecutive passes because icons8 search is not
  deterministic. It finally took a generic "Math" icon (3/5). Weak, but on-topic.

### Sample judgments
- 不快 → "Sad" emoji (5/5); 不定冠词 → "Indefinite Article" (5/5)
- 不容 → "No Entry" sign (4/5); 不敌 → "White Flag"/give-up (4/5); 不败之地 → "Castle" (4/5)
- 不息 → "Infinity" (4/5); 不急之务 → "Low Priority" (4/5)
- Rejected because they matched a homograph: Pretty Woman for 不大离, a water well for
  不得劲, Illness for 不怀好意, Donate for 不打自招, Bow Tie for 不才, Closed Sign for 不定积分.

### Worth a human glance (weakest accepts, 3/5)
不打自招 → Handcuffs; 不拉几 → Full Battery; 不成样子 → crashed car; 不完全叶 → plain Leaf;
不定积分 → Math.

## Guardrails
- `discoverable_without_level` = 0
- Approved/flagged validation fields written this run: 0. Icons writes no validatable
  column, and 1 row stayed validator-protected for its other fields.
- Content-policy drops: 0.
- Cluster review flags: none (no clusterer run).
