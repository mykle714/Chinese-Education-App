# Oracle run — 2026-12-15T03:07Z → 03:16Z (shard 1/2, zh, unset role → REFRESH)

**Ended by:** convergence — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| single (five_hour not open / null) | 14.6% → 14.9% | 1 | none |

## Backup
`server/backups/det-20261215T030710Z-s12.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable zh rows (修读 … 假如, id % 2 = 1), refreshed for `backfill-icons` v5 (step pending — no icon stamp at v5). No `--new` work, nothing promoted.

## Per script
`backfill-icons` (v5): the judge chain went 100 → 71 → 69 → 16 → 5 → 0 prompts. 96 rows were linked to an icon. 4 were stamped with `iconId` NULL: 假报告, 借一步, 倒角, 个别. No validator failures. icons8 returned new variant candidates for 修辞格, 伦常, 借口 and 假充 partway through, and those were answered as they came. After one apply, the prompts file was re-exported by mistake, which dropped the next link's prompts. Re-running apply restored them.

## Sample accepts
- 修道院 → Monastery (5)
- 倒带 → Rewind (5)
- 值守 → Security Guard (5)
- 倒下 → Falling Person (5)
- 倒运 → Black Cat (4)

Rejected candidates included character-level misses for 借 (Fetus for 借单儿/借字儿, Equal Housing for 借住, Stripe for 借条), the "If" brand logo for 假如/假使/假令, and Musical Note for "promissory note".

## Uncertain (score-2 accepts, worth a human look)
个位, 倒休, 倒写, 倒立, 倒背手, 借住, 借书证, 值星, 值此, 假令/假使/假如, 假借字, 倒开, 倒班, 候补, 倒座儿, 倒春寒, 倒手, 个中.

## Guardrails
§5: discoverable_without_level = 0; reviewed fields touched = 0. Clusters were not touched, so the orphan-drift count could not change. No content-policy drops.
