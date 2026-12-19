# Oracle run — 2026-12-15T02:27Z → 02:38Z (shard 1/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-15 02:27Z–02:38Z | 14% → 14% | 1 | none |

- **How the round ended:** the batch converged. `oracle-plan.js --shard=1/2 --words=<batch>` printed `0 prompt(s) total across 0 script(s)`.
- **Flat usage:** weekly_all read 14% before and after. That is expected for a single icon-only round: earlier rounds moved it 0–0.1 points, and the endpoint reports whole percentages. Every answer came from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T022708Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (使节团 … 保命) were refreshed for `backfill-icons` v5, because the step was required and unstamped. No new words were shipped and none were promoted.

## Per script: backfill-icons (v5)
| Link | Prompts answered | Linked | Null | Next prompts |
|---|---|---|---|---|
| export | — | — | 2 | 83 |
| 1 | 83 | 24 | 3 | 58 |
| 2 | 58 | 39 | 3 | 19 |
| 3 | 19 | 9 | 3 | 10 |
| 4 | 10 | 3 | 7 | 3 |
| 5 | 3 | 2 | 7 | 1 |
| 6 | 1 | 0 | 8 | 0 |

- **End state of the batch:** 92 rows linked to an icon, 8 null.
- **Null rows:** 来不得, 俗体字, 供物, 来福线, 依顺, 俗字, 俗气, 供大于求.
- **Errors:** 0. The validator rejected none of the authored answers.

## Sample judgments
- **依-transliterations:** icons8 kept returning the Iveco truck logo. I rejected it and steered the searches to stand-ins (Bible, water bottle).
- **来- place names:** the "Future" icon only matched the character 来, not the word. Rejected; Pagoda or Taiwan stand-ins were used instead.
- **Homograph misses, all rejected:**
  - 俗字 / 俗体字: a Minecraft character.
  - 俗气 ("tacky"): Casa Batlló, and the Breaking Bad logo.
  - 供称 ("confess"): a Jain symbol, and an Orthodox church.
  - 供物 ("offering"): an Incense icon from the Pokémon category, then Chapel. After that third pass I rejected it with no next search term, so the row ended null.

## Uncertain / low-confidence (accepted at score 3)
| Word | Accepted icon |
|---|---|
| 使节团 | Briefcase |
| 来势 | Tsunami |
| 来着 | Historical |
| 依然 | Infinity |
| 依然故我 | Mirror |
| 依托 | Bridge |
| 便是 | Target |
| 俗事 | Tidy Up |
| 保不定 | Dice |
| 保八 | growth chart |
| 来生 | Angel |
| 供房 | Rent/sell-property, then Loan (a parallel chain) |
| 依, 依属 | Crutch |
| 便步走 | Army soldier |
| 来源于 | Fountain |

## Guardrail evidence (§5)
| Check | Result |
|---|---|
| Validator-approved or flagged fields written since run start | 0 |
| `discoverable_without_level` | 0 |
| Rows with an orphaned breakdown sense | 0 |

- No `⚠ CLUSTER REVIEW` lines: only the icon step ran.
- No words were dropped under the content policy.
