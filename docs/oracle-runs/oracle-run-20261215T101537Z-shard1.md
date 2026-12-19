# Oracle run 2026-12-15T10:07Z → 10:15Z — shard 1/2, zh, refresh (unset role)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| single round | 19.4% → 19.4% | not reported (null) | 1 |

Ended by **§6c case 1 — converged**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261215T100715Z-shard1-2.sql.gz`
Restore: `gunzip -c server/backups/det-20261215T100715Z-shard1-2.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (卡片机 … 原样, ids odd), refreshed because `backfill-icons` v5 (required zh step) was unstamped. No `--new` work, no promotions.

## Per script — backfill-icons v5
- Judge chain: 99 → 77 → 27 → 10 → 1 → 1 → 0 prompts; every answer passed the validator; Errors 0.
- Linked: 22 + 50 + 17 + 5 + 1 = 95. Stamped `iconId` NULL: 5 — 印度斯坦 (icons8 gave no candidate), and 卡特, 卡罗利纳, 印巴, 危而不持 (every proposed angle rejected until the chain ran out).
- 危言危行's chain restarted twice (icons8 re-search on apply). It finally landed on Speech Bubble, a candidate approved in an earlier link and replayed from the answers cache.

## Sample judgments
- 卡宾枪 (carbine): rejected Carabiner (homograph) → "rifle" → accepted Rifle.
- 印象派 (impressionism): rejected Elephant (象 homograph) → "painting" → accepted Painting.
- 卡美洛 (Camelot): rejected Camel → "castle" → accepted Castle.
- 卡西尼 (Cassini): rejected American Roulette → "Saturn" → accepted Saturn.
- 印堂 (point between the brows): rejected US Capitol → Head Injury → accepted Third Eye.
- 原子 / 原子核: rejected the Atom Editor logo and Radioactive → accepted Molecule (score 3; a weak fit for "nucleus").

## Uncertain / worth a look
- 卡瓦斯 (kvass) → Beer Mug; 卡顿 (laggy) → Loading spinner; 厚脸皮 (shameless) → Tongue Out emoji; 原州 (a district) → generic Map Pin; 印古什 → Russian Federation flag; 卡门 → Theatre Mask. These are stand-ins rather than literal depictions.
- 印度人 / 卡纳达语 both → the India flag.

## Guardrail evidence (§5)
- discoverable_without_level = 0; reviewed rows with icons stamped this round = 0; breakdown orphan count 0 (no clustering touched).
- No content-policy drops.
- Flat usage (19.4 → 19.4%): consistent with prior icon-only rounds (~0–0.1 pt each). Every answer came from `oracle-answers.shard-1-2.jsonl`, written in this session.
