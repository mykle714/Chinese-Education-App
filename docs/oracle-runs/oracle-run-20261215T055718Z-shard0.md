# Oracle run 2026-12-15T05:57Z: shard 0/2, zh, refresh

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 05:57Z → ~06:20Z | 18% → 18.0% | null (no window reported) | 1 |

The run ended on **§6c case 1, the batch converged**. The planner re-run (`oracle-plan.js --words=<batch> --shard=0/2 --limit=200`) printed `0 prompt(s) total across 0 script(s)`.

Usage was flat. That is expected for a ~175-prompt icon-judge round on Ultra. Every answer came from `oracle-answers.shard-0-2.jsonl`, so I did not halt.

## Backup
`server/backups/det-20261215T055718Z-shard02-0557.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
There were 100 already-discoverable zh rows (分机 … 列装; the list is in `/tmp/oracle-s02/r0557/batch.txt`). The only pending step was `backfill-icons` v5. No `--new` work was done and nothing was promoted.

## Per script: backfill-icons v5
- I authored 5 apply links: 89 + 61 + 17 + 7 + 1 = **175 judge prompts**. The validator rejected none of them.
- **7 rows** were stamped `iconId` NULL after their judge chains ran out: 切实可行, 切变, 分镜, 分镜头, 切音, 分解, 分离主义.
- Two rows had nothing pictureable. For 分镜/分镜头, the "storyboard" search returned only Glasses, a misreading of 镜. For 切变, it returned only Chameleon and shears.

## Judgment calls worth a look
- 切腹 → **Katana** (3/5). I rejected a sit-ups icon and a Ninja Turtle. The katana pictures the samurai context and is not graphic.
- 刑天 → generic **Mythology** (2/5). I rejected Swan, Tyrannosaur, Japanese Warrior and Orc.
- 列克星顿 and 列宁格勒 → generic **City** (2/5).
- 分产主义 → farmland **Land** (2/5); 切身 → generic User (2/5).
- 切激: an adult-site logo (Brazzers) came back as a homograph candidate. I rejected it, and the word was linked to a Fire icon instead.
- Other homograph rejects: Office 365, the LINE logo, Seed Packet for packet switching, Aircraft for a geometric plane, the Space key, Pencil Case, and Insert Row for rowing.

## Guardrail evidence
- `discoverable_without_level` = 0.
- Icons write no validatable field.

## Content-policy drops
None.
