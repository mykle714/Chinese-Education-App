# Oracle run 2026-12-15T02:17Z (shard 0/2, zh only, refresh)

**How it ended:** converged (§6c case 1). Re-running the planner over the batch (`--words=<batch> --shard=0/2 --limit=200`) printed `0 prompt(s) total across 0 script(s)`.

## Budget
| Window | weekly_all before | weekly_all after | five_hour |
|---|---|---|---|
| 2026-12-15 02:17Z → 02:24Z | 13.7% | 13.8% | not open (None) |

Usage rose 0.1 points, which is normal for a round that only runs the icon judge.

## Backup
`server/backups/det-20261215T021713Z-shard0-0217.sql.gz`. To restore:
`gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Scope
`oracle-plan.js --discoverable --limit=100 --shard=0/2` selected 100 discoverable rows (信息差 … 借单). The only pending step was **backfill-icons v5**. No new words were shipped or promoted.

## backfill-icons v5 judge chain
| Link | Prompts answered | Linked | No icon | Next prompts |
|---|---|---|---|---|
| export | – | – | – | 93 |
| 1 | 93 | 30 | 0 | 63 |
| 2 | 63 | 43 | 0 | 20 |
| 3 | 20 | 15 | 0 | 5 |
| 4 | 5 | 3 | 2 | 0 |

- **iconId NULL** (best judge score was 2/5, below the floor of 3, after 4 candidates were judged): 信息差, 个人主义.
- No validator errors on any link. 7 rows needed no prompt.

## Judgment calls worth a human look (accepts at score 3)
- 倒阳 (impotent) → Doctor. I rejected the sun icon (it reflects the other meaning of 阳) and chose a neutral clinical stand-in.
- 借光 → Crowd ("excuse me, let me through"); 倒台 → Ruins; 倒车 → Parking.
- 修罗场 → Explosion; 倒持泰阿 → Sword; 借位 → Subtraction sign; 借代 → Speech Bubble.
- 信用等级 → Graph Report; 信用评等 → Rating Circled; 信用证 → Bank Building; 信用额 → Credit Card.
- 信义乡 → Mountain; 修水县 → Countryside; 信都区 → City; 个旧市 → City.
- 候审 → Judge; 候选 → Politician; 候命 → Soldier.

## Guardrails
- discoverable_without_level = 0.
- Validations-overwrite query returned 0 hits. backfill-icons writes no validatable field.
- No content was dropped under §3c.
