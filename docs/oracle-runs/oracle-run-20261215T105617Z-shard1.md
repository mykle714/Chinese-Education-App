# Oracle run — 2026-12-15T10:47Z → 10:56Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| five_hour: none open (null) | 19.6% → 19.7% | 1 | none |

Ended by: **§6c case 1, the batch converged**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
Flat-usage check: +0.1 point for ~225 short judge prompts, in line with prior icon rounds (0.0–0.1 per round). All answers came from `oracle-answers.shard-1-2.jsonl` (oracle mode); no anomaly.

## Backup
`server/backups/det-20261215T104711Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (反日 … 口欲期), refreshed by `backfill-icons` v5 ("always", the required step since 2026-12-13). No `--new` work and no promotions.

## Per script: backfill-icons
- Judge chain: 100 → 78 → 29 → 12 → 4 → 1 → 1 → 0 prompts. Errors 0, validator rejects 0.
- 93 linked. **7 stamped `iconId` NULL** (search exhausted): 口是心非, 受益人, 反复无常, 反脸无情, 取关, 受过, 反清.
- 口是心非: icons8 re-search restarted its chain twice (hypocrite → Liar Male accepted, then re-captured as Movie Theater), and it ended NULL.

## Content judgments worth a look
- **口交** (oral sex, already discoverable): rejected "Pegi Sex" (ratings logo) and "Condom Used". Accepted **Lips (Beauty)** at score 2 as the only neutral anchor. Swap it to NULL if a lips icon is unwanted.
- Notable accepts: 受气包 → Punching Bag (5), 取款机 → ATM (5), 受洗 → Baptism, 受难日 → Christian Cross, 口北 → Great Wall, 受刑人 → Prisoner, 反身 → U Turn, 反走私 → Customs.
- Weak accepts (score 2): 受词 → Object (UI glyph), 反物质 → Physics, 反证法 → Math, 受精囊 → Snail.

## Guardrails
- discoverable_without_level = 0; no approved/flagged field written (0 rows). This step writes only `iconId` and does not touch clusters, so no new cross-row drift.
- §3c drops: 0.
