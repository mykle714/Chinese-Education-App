# Oracle run — 2026-12-14T22:17Z → 22:32Z (shard-0-2, REFRESH, zh only)

**Ended by:** §6c case 1. The batch converged: `oracle-plan.js --words=<batch>` printed
`50 candidate rows (50 already discoverable, 0 new)` and `0 prompt(s) total across 0 script(s).`

## Session budget
| Window | five_hour before → after | weekly_all before → after | Rounds |
|---|---|---|---|
| no window open (five_hour = None) | None → None | 12% → 12% (11.8% precise; resets 2026-12-21T01:00Z) | 1 |

The reading is flat, and that is expected. This was a single small refresh round of 50 icon-judge
prompts, and the weekly figure is reported in integer points. The answer path was the oracle's
own: every prompt came from `oracle-prompts.shard-0-2.jsonl` and was answered from
`oracle-answers.shard-0-2.jsonl` (`usage` is zeroed on those replies).

## Backup
`server/backups/det-20261214T221709Z-shard0-refresh.sql.gz` (61M). Restore with
`gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Scope
`--discoverable --limit=50 --lang=zh` (unsharded, as the sole refresher). All 50 rows were
pending only on **backfill-icons v5**, which became a required zh step on 2026-12-13:

不尽, 不尽根, 不尽然, 不相上下, 不相容, 不省人事, 不知, 不知不觉, 不知何故, 不知去向, 不知就里, 不知轻重,
不知进退, 不破不立, 不禁, 不移, 不穷, 不端, 不第, 不等, 不等式, 不等号, 不管, 不终天年, 不绝, 不绝于耳,
不经之谈, 不经意, 不义, 不义之财, 不闻不问, 不声不响, 不听命, 不育, 不育性, 不育症, 不自然, 不自量力,
不至于, 不致, 不兴, 不举, 不良, 不良人, 不若, 不落俗套, 不着边际, 不虚此行, 不行, 不行了

## backfill-icons judge chain
| Link | Prompts answered | Linked | No icon (NULL) | Captured next |
|---|---|---|---|---|
| export | 41 (9 rows resolved without a judge prompt) | – | – | – |
| 1 | 41 | 8 | – | 33 |
| 2 | 33 | 19 | – | 14 |
| 3 | 14 | 6 | – | 8 |
| 4 | 8 | 3 | 4 | 1 |
| 5 | 1 | 0 | 4 | 1 |
| 6 | 1 | 0 | 5 | 0 |

The validator rejected nothing and the script reported 0 errors.

**Final state:** 45 rows linked to an icon. 5 rows stamped `iconId` NULL because the search ran out of
candidates: 不举, 不着边际, 不端, 不致, 不落俗套.

### Judgments worth a human look
- **Rejected as inappropriate or misleading:**
  - a "Naked" icon offered twice for 不端 (once labelled Embarrassed);
  - an "Abuse" icon for 不端;
  - a catheter bag for 不举;
  - Star of David and Ark of the Covenant icons, which icons8 matched on the wrong word.
- **Accepted with low confidence:**
  - a reproductive-medicine "Reproduction" icon (score 3) for 不育, 不育性 and 不育症 (all three share icon 14877);
  - a "Dying" icon for 不行了;
  - a headstone for 不终天年.
- **Shared icons:**
  - 不知轻重 shares icon 12927 (a balance) with 不相上下;
  - 不知不觉 and 不经意 share cM71mUcojPMC;
  - 不尽, 不穷 and 不绝 share 13172.

## ⚠ Incident: one apply ran with no word list
A chained command used `;` where it needed `&&`. When the answer helper's assertion failed, `W` was
never set, and `backfill-icons.js` ran in apply mode with an empty `--words=`. That scope is
every discoverable row pending icons.
- It captured about 3,194 judge prompts. None were answered, so none were written, and I removed them from the prompts file.
- Between 22:21 and 22:27Z it stamped **`iconId` NULL on 6 discoverable rows outside this batch**:
  变得, 可就, 有希望, 有望, 有决心, 有责任. These are rows where the icons8 search returned no
  candidates at all. A scoped run would have stamped them the same way, and they belong to this
  worker's refresh scope.
- It made no API spend (oracle mode was on). I killed the process with `pkill`.
- Optional follow-up: re-check those 6 words in a later refresh round if they should have an icon.
- Fix applied for the rest of the round: every apply is chained with `&&` from the `W=` assignment.

The DB query also showed rows stamped 21:52–21:55Z (冬, 化疗, …). Those came from another or earlier
worker, not this round.

## Verification
- `discoverable_without_level` = **0**
- Approved/flagged validations whose example sentences were rewritten during this run = **0**. This round only touched `iconId`; no validatable column was written.
- No content-policy drops this round.
