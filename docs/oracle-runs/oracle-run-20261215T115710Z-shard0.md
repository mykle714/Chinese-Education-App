# Oracle run 2026-12-15T11:57Z — shard 0/2, zh, refresh

## Session budget
| Window | five_hour before → after | weekly_all before → after | Rounds |
|---|---|---|---|
| no open five-hour window (null) | null → null | 20% → 20% | 1 |

Ended by §6c case 1: the batch converged (`oracle-plan.js --words=<batch> --limit=200` → "0 prompt(s) total across 0 script(s)"). Flat weekly reading is benign: Ultra plan, short judge answers; all answers authored in-session via `BACKFILL_ORACLE_ANSWERS` (shard-0-2 paths).

## Backup
`server/backups/det-20261215T115710Z-shard02-1157.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable zh rows (唐装 … 喜闻乐见: the 唱/商/问/善/喉/喜 run), refreshed because `backfill-icons` v5 (required step, always) was pending. No new words, no promotion. Cross-row drift: no clusterer run this round.

## Per script — backfill-icons v5
- 5 apply links: 98 → 63 → 23 → 8 → 1 → 0 prompts (193 judge answers authored), 0 errors.
- 97/100 rows linked to an icon; 3 stamped with iconId NULL (below score floor): 唐装 (only puffer jacket / kimono / swimsuit / a politician name-homograph came back), 善自保重 (no farewell-wish icon), 喉舌 (snorkel-mouthpiece homograph twice).
- Homograph rejections: Opera browser logo (唱戏/唱本), Bad Bunny (唱白脸), Tudor rose (商代/商朝), Miso soup (商汤), cricket stumps (问倒), Hello Kitty (问好), MB Way (问路), snorkel/scuba mask (喉舌), App Store / Triller logos (商业应用), Donald Trump for 唐装, Oprah Winfrey likeness for 善人 (specific real person), dentures / circled 2 for 问客杀鸡.
- Weaker accepts (score 3) worth a human glance: 唐高宗 → Japanese Emperor; 唱白脸 → Lord Voldemort; 商汤 → chess King; 善存 (Centrum) → Pills; 商代/商朝 → Archeology; 问责 → Judge; 问客杀鸡 → Liar; 喜恶 → Facebook Like; 喜群游 → Fish.

## Guardrails
- No validator-protected rows in batch; reviewed-field writes since round start: 0.
- `discoverable_without_level`: 0.
- No content-policy drops.
