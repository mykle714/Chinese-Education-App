# Oracle run — 2026-12-15T01:07Z → 01:16Z (shard 1/2, unset role → refresh, zh)

## Session budget
| Window | Start | End | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|---|---|
| — | 01:07Z | 01:16Z | 13.2% → 13.3% | null (no open window) | 1 |

Ended by: **§6c case 1, converged.** The planner re-run over the batch's own word list
(`--shard=1/2`) printed `0 prompt(s) total across 0 script(s).`

## Backup
`server/backups/det-20261215T010711Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
The planner (`--discoverable --limit=100 --shard=1/2`) selected 100 discoverable rows. Only
`backfill-icons` v5 was pending. The range was 人次 … 仙女星系, and the script found 81 rows
needing work.

## Per script: backfill-icons (v5)
| Link | Prompts | Linked | No icon |
|---|---|---|---|
| 1 | 81 | 21 | 0 |
| 2 | 60 | 34 | 0 |
| 3 | 26 | 18 | 0 |
| 4 | 8 | 4 | 1 |
| 5 | 3 | 0 | 0 (re-captured) |
| 6 | 2 | 2 | 1 (人蛇) |
Batch state afterwards: **99 linked, 1 null-icon** (人蛇, stamped null after the visa and
passport candidates were rejected). There were 0 errors and 0 validator rejections.

## Sample of judgments
- Rejected the icons8 "Hostage" icon (its commonName is sex-offender). 人质 was then linked to Tied Hands.
- Rejected homograph hits: a Star Trek human head, the Ark of the Covenant, and a copyright mark.
- Counties (仁化县/仁和县/仁寿县/…) were linked to the China flag. Other place links: 仁布 → yak (Tibet), 仁川市 → South Korea flag,
  仙台 → Japan flag, 仁爱区 → Taipei towers.
- 人造丝 was linked to a sewing needle (score 3, stand-in) after a "Cinnamon Roll" hit from "fabric roll" was rejected.
- 人设 re-captured once after being accepted in link 4. It was then accepted again (Avatar, score 3).

## Verification (§5)
- Validator-approved or flagged fields touched since run start: **0**.
- discoverable_without_level: **0**.
- Rows with an orphaned breakdown sense: **0**.

## Uncertain / for a human
- 人蛇 has no icon. icons8 offered only legal-entry documents (passport, visa).
- 人造丝 → needle and 人设 → avatar are weak stand-ins (score 3).
- No content-policy drops.
