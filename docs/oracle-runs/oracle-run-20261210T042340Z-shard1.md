# Oracle run 20261210T042340Z — shard-1-4 (NEW worker, zh) — PARKED

**Outcome:** parked on the weekly budget cap: `weekly_all` reached 85% against an 85% gate, with no override set. It resets 2026-12-14T01:00Z. The round is not converged and promotion did not run.

- Backup: `server/backups/det-20261210T041712Z-shard1-4-new.sql.gz`
- Scope: `oracle-plan.js --new --shard=1/4`, zh only. 23 words (listed in `server/logs/batch.r0417d10.shard-1-4.txt`):
  更衣, 会泽, 有劲, 有机可乘, 朗朗上口, 杜伊斯堡, 板鸭, 梅, 梅斯梅尔, 梅森素数, 梅洛, 梅纳德, 梅花拳, 梅西, 桥头堡, 毛鸭蛋, 江泽民, 海德堡, 海森堡, 深泽县, 汉堡, 泽州, 泽库县
- Resume note: `server/logs/oracle-resume.shard-1-4.md`

## Steps completed
| Script | Result |
|---|---|
| dictionary-breakdown | deterministic; stamped |
| process-definitions-array | converged after several ranking, critic and short-gloss links (Unchanged 21). Added 14 short lead glosses, e.g. 江泽民 → "Jiang Zemin", 毛鸭蛋 → "balut", 板鸭 → "salted duck", 桥头堡 → "bridgehead" |
| parts-of-speech | Updated 23; reviewer accepted all. 更衣 and 有机可乘 are verbs, 有劲 and 朗朗上口 are adjectives, the rest are nouns |

## Remaining at park
The planner reports 246 prompts across 11 scripts, from word-forms through superposition-groups. Promotion is still to do after those.

## Checks
- A1.5 cedict reading check: no changes.
- Content policy (§3c): no drops.
- discoverable_without_level = 0
- Validations guard: 0 hits. No batch word has any validation.
- Orphan drift check: not applicable, because cluster-definitions did not run.
