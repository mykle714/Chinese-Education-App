# Oracle run — 2026-12-15T14:47Z → 14:54Z (shard 1/2, zh, unset role → refresh)

- **Ended by:** §6c convergence — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → 100 candidate rows, **0 prompt(s) across 0 script(s)**.
- **Budget:** one window; `weekly_all` 20.7% → 20.7% (icons-only round; answer path verified via the shard's prompts/answers files). Five-hour window not reported by the endpoint.
- **Backup:** `server/backups/det-20261215T144711Z-shard1-2.sql.gz` — restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`.

## Words
100 already-discoverable rows, 团丁 … 地心吸力 (id % 2 = 1), refreshed for `backfill-icons` v5 (always-step, required since 2026-12-13). No new words; nothing promoted.

## Per script
| Script | Links | Prompts | Result |
|---|---|---|---|
| backfill-icons v5 | 4 (88 → 62 → 18 → 4) | 172 judge prompts | every row linked to an icon (0 null stamps); 1 transient `fetch failed` (在此后, icons8 network) cleared on the next pass |

Notable judge calls: homograph/brand hits rejected on sight (Shop Local for every "local …" term, Fortnite, Eric Cartman for 土库曼, bulldozer for 土伦/土卫二, gift for 在座 "present", Battlestar "War"). 在于 re-captured a new prompt on link 3 after accepting Target on link 1 (icons8 nondeterminism); ended on Target.

## Low-confidence accepts (score 3, human may wish to re-check)
团风县 → China flag; 土伦 → France flag; 土楼 → Castle; 土木身 → Tailor's dummy; 土家族 → Chinese traditional headdress; 土族 → Mongolia flag; 地形图 → Mountain; 地心吸力 → Black hole; 地宫 → Tomb (Halloween set); 土皇帝 → chess King.

## Guardrails
`discoverable_without_level` = 0; no approved/flagged validatable field written (icons step only, no example-sentence runs). Content-policy drops: 0.
