# Oracle run — 20261215T021507Z (shard 1/2, unset role → REFRESH, zh)

Ended by: **§6c case 1 — batch converged** (`oracle-plan.js --words=<batch>` → `0 prompt(s) total across 0 script(s)`). One round, as instructed.

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 02:07Z → ~02:25Z | 13.7% → 13.7% | null (not reported on this plan) | 1 | none |

Flat-usage check: +0.0 point for ~152 short icon-judge answers. That is in line with recent refresh rounds (0.0–0.1 per round) and the reading is an integer-ish percentage. The answer path was this session: prompts were exported to the shard's own jsonl files and answered from them, and `ANTHROPIC_API_KEY` was absent from the environment.

## Backup
`server/backups/det-20261215T020714Z-shard1-2.sql.gz`. Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (shard id%2=1, range 低胸 … 使眼色). The only reason was **`backfill-icons` v5 pending** (a required zh step since 2026-12-13). No other step was pending. There was no `--new` work and no promotion.

## Per script — backfill-icons (v5)
| Link | Prompts | Linked | Null-icon | Errors |
|---|---|---|---|---|
| 1 | 86 (14 rows needed no judge) | 36 | 0 | 0 |
| 2 | 50 | 37 | 0 | 0 |
| 3 | 13 | 11 | 0 | 0 |
| 4 | 2 | 0 | 1 | 0 |
| 5 | 1 | 1 | 0 | 0 |

Result over the batch (DB check): **99 linked, 1 null-icon stamped (佛爱 "phi": icons8 had no Greek-letter phi; Xi, ABC blocks and a percentage glyph were rejected)**. There were no validator rejections.

## Sample of authored judgements
- 低开 (a stock opening lower): rejected the Lower Saxony flag (a homograph of "lower"), searched *stock market down*, accepted Volatility (3).
- 佛口蛇心 (two-faced): rejected "2 Circled", searched *snake*, accepted Snake (3).
- 佛朗哥 (Franco): rejected Swiss Franc, searched *military general*, accepted Major General (3).
- 何去何从 (what path to take): rejected "What" and a priority glyph, then accepted Signpost (4).
- 作保 (act as guarantor): rejected "Save as", accepted Handshake (3).
- 住持 (abbot): rejected the Equal Housing logo (a character-level miss on 住), accepted a "wise old man" monk icon (3).

## Anything uncertain (score-3 stand-ins worth a glance)
- Question Mark was used for several rhetorical 何- words: 何不, 何以见得, 何如, 何故.
- Flags stand in for places: 佛罗伦萨 (Italy), 佛兰德 (Belgium), 佛朗机 (Portugal). A generic pagoda stands in for 佛山市.
- Dharma wheel for 佛典/佛经/佛教语/佛语; Bible for 何西阿书/使徒行传.
- 低头认罪 has Handcuffs (3) after Fingers Crossed (twice), an Orthodox church and a Jain symbol were served.
- 低胸 has a wedding-dress icon and 低领口 a women's blouse: garments, not the neckline itself.
- icons8 nondeterminism: 佛兰德 and 低头认罪 re-surfaced an earlier candidate after a pass, which cost one extra link.

## Guardrail evidence (§5)
- reviewed fields moved: **0**
- discoverable rows without a level: **0**
- orphaned breakdown senses: **0** (no clusterer run)

## Content-policy drops
None. For 低胸/低领口, search terms were steered to neutral garment icons.
