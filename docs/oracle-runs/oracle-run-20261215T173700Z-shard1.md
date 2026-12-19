# Oracle run 2026-12-15T17:27Z → 17:37Z — shard 1/2, zh, refresh

- **Ended by:** §6c convergence. `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` printed `0 prompt(s) total across 0 script(s)`.
- **Budget:** weekly_all 21.4% → 21.4% (Ultra plan; one icon-judge round rounds to under 0.1 point). Session window: no reading (null). Flat reading checked: every prompt went through `oracle-prompts.shard-1-2.jsonl` and was answered from `oracle-answers.shard-1-2.jsonl`.
- **Backup:** `server/backups/det-20261215T172711Z-shard1-2.sql.gz`. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U <user> -d <db>`.
- **Words:** 100 already-discoverable rows from 大红大紫 to 天台, refreshed because `backfill-icons` v5 is an "always" step. No new words, no promotions.
- **Per script:** `backfill-icons` only. Judge prompts by link: 75 → 49 → 11 → 3 → 0. Validator rejections 0, Errors 0. One row ended with no icon (`iconId` NULL): 大逆不道.
- **Sample judgments:** 大兴机场 → Airport (accepted, 4). 大兴区, 大观区 and 大通区 → China flag (accepted, 3) after "District of Columbia" was rejected. 大调 → Music Note (accepted, 4) after "Major General" chevrons were rejected. 大运河 → "The Weather Channel" logo (rejected).
- **Uncertain:** stand-in icons at score 3: 大院 → Courtyard Doors, 大惊小怪 → Shocked emoji, 天台 → Building.
- **Guardrails:** §5 discoverable_without_level = 0. Reviewed-field overwrite check = 0. No content-policy drops.
