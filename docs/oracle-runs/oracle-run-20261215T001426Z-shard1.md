# Oracle run — 2026-12-15T00:07Z → 00:14Z (shard 1/2, unset role → REFRESH, zh)

## Session budget
| Window | five_hour | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 00:07Z–00:14Z | null (no open window) | 12.8% → 12.9% | 1 | none |

Ended at convergence (§6c case 1): `oracle-plan.js --words=<batch> --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261215T000710Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (shard 1/2), refreshed because `backfill-icons` v5 was pending (required zh step since 2026-12-13): 乘方 … 二地主 (乘/九/乳/干/乱/了/事/二 headwords).
Result: 97 rows have an `iconId`; 3 stamped with `iconId` NULL — 乳白天空 (no candidates), 乱套 and 乱掉 (every candidate rejected: matryoshka, tidy-up, upside-down heart, traffic jam, cancel glyph).

## Per script — backfill-icons v5
4 judge links: 85 → 63 → 21 → 8 prompts (177 authored). 0 validator rejections; 0 errors.

## Judgement notes / low-confidence links (score 3, stand-in intents)
- 乳房 → Breastfeeding (rejected an icons8 "Cinema / Erotic" breast icon); 乳光 → Opal (same erotic candidate rejected).
- 乱伦 → "Forbidden" do-not-disturb sign (a neutral taboo stand-in; rejected the "Invest" homograph twice).
- 乘方 → generic "Math" (exponent/squared searches returned only letter/digit glyphs).
- 九宫山/九华山/九龙县 → generic Mountain; 九三学社 → Parliament; 事势/事态 → News; 九零后 → conference-call people group.
- Search nondeterminism: 乱石 and 了不得 re-surfaced their original term ("rocks"/"terrific") on later links; both resolved (Stones / Thumbs Up).

## Guardrails (§5)
discoverable_without_level 0; validated fields touched 0; orphaned breakdown senses 0 (unchanged). No content-policy drops.
