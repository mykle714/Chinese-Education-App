# Oracle run 2026-12-15T06:37Z (shard 0/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-15 06:37Z → ~07:05Z | 17.9% → 18.1% | null (no open window reported) | 1 |

The round ended at §6c case 1 (convergence). Usage is flat-ish (+0.2 pts) for ~181 short judge answers on Ultra. This is benign: every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T063711Z-shard02-0637.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
There were 100 already-discoverable zh rows (刺丝囊 … 剧, id % 2 = 0). The planner reported each one as pending for `backfill-icons` v5 ("always" step). No new words were added and none were promoted.

## Per script — backfill-icons v5
| Link | Prompts authored | Linked | Notes |
|---|---|---|---|
| export | 92 captured | — | 8 rows were done without a prompt |
| 1 | 92 | 25 | |
| 2 | 67 | 46 | 前空翻: `fetch failed` (transient icons8 error), retried next link |
| 3 | 20 | 19 | |
| 4 | 2 | 2 | 前照灯 was re-captured once (icons8 non-determinism) |

- Validator failures: 0. Every row was linked; no row was stamped with a NULL iconId this round.
- Convergence: `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` returned `0 prompt(s) total across 0 script(s)`.

## Sample judgments
- Accepted directly: 刺花 → Tattoo (5), 刺钢丝 → Barbed Wire (5), 前苏联 → USSR flag (5), 前菜 → tapas (5), 划线板 → Ruler (5), 创口 → Wound (5).
- Accepted via a stand-in: 刺丝囊 and 刺胞 → Jellyfish (3), 前汉 and 前燕 → Great Wall (3), 前进区 → China flag (3), 前置词 → "Pug Over" from the preposition set (3), 刻奇 → Souvenir (3), 前信号灯 → dashboard illumination symbol (3).
- Homograph rejections: LINE logo for 前线/前敌, Manchester United for 前总理, Scratch logo for 划伤, Export Excel for 创优, Lost and Found for 创立, The Big Bang Theory for 创世, Breaking Bad for 刺鼻.

## Worth a human look
- 前汉 and 前燕 → Great Wall. This is a generic "ancient China" marker, not specific to either dynasty.
- 前置 → Queue (3) and 前者 → "number one" (3). Both are abstract words with weak visual metaphors.
- 前一向 → Calendar and 前儿 → Calendar. Both are generic time markers.

## Guardrails
- discoverable_without_level = 0.
- The icons step writes no validatable field, so no approved or flagged field could have been touched.
- Content-policy drops: 0.
