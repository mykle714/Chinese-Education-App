# Oracle run 20261210T014935Z — shard 1/4, zh, NEW

- **Scope:** zh `--new --shard=1/4` (the --discoverable scope is owned by another worker)
- **Backup:** `server/backups/det-20261210T011711Z-shard1-4-new.sql.gz`
- **Batch (23):** 唐老鸭, 丧乱, 丧失, 丧志, 丧气鬼, 丧尽天良, 丧钟, 在我看, 城堡, 梦, 梦境, 梦核, 梦见, 梦遗, 天魔, 失去后劲, 守丧, 宝可梦, 对劲, 小我, 少不更事, 山泽, 川泽
  - 梦遗 is clinical vocabulary, so it was authored normally (§3c).
- **Usage:** weekly_all was ≈81% at the start and 82% at the end (cap 85%). It resets 2026-12-14T01:00Z.

## Steps run (each was exported, answered and applied)
process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions (23), long-definitions (23), longdef-citations (0 prompts; apply was run), example-sentences (23), classifier (23), breakdown-senses (22), breakdown-elaboration (13 notes, 9 NULL), superposition-groups (0 prompts; apply was run, 22/22 complete).

- **HSK levels:** 梦 → 3; 唐老鸭, 在我看, 城堡, 宝可梦 and 梦见 → 4; 对劲, 丧失 and 梦境 → 5; the other 14 → 6.
  - 唐老鸭 and 宝可梦 at level 4 look generous.
- **Classifiers:** 丧钟 → 声; 城堡 → 座/个; 梦 → 个/场; 梦境 → 个; 天魔 → 个; 宝可梦 → 只; 川泽 → 片; 山泽 → 片; 丧气鬼 → 个; 唐老鸭 → 只; 梦遗 → 次. The other 12 got none.
- **Convergence:** the final planner run over the batch printed "0 prompt(s) total across 0 script(s)".

## Promotion
`promote-discoverable.js --apply`: Considered 23, Promoted 23, Not ready 0.

## §5 verification
- Batch: 23 rows discoverable, 0 core enrichment columns NULL.
- 0 validations rows since 2026-12-10T01:17:11Z.
- Discoverable rows without a difficulty: 0.
- **Cross-row drift:** sentenceSenseOrphan 2 rows, breakdownSenseOrphan 13 rows.
  - Neither produced batch work, so these are rows outside the batch.
  - Repairing them belongs to the --discoverable worker's `--reconcile` pass.

## Review flags
- **Cluster review:**
  - 天魔: 'demonic' is kept merged with 'devil'.
  - 丧气鬼: 'downcast wretch' was split from 'bad-tempered and unpleasant person'. These could arguably be one sense.
  - 守丧: the coffin vigil was split from the general mourning period. These could be merged.
- **Short glosses:** 丧气鬼 "grouch", 守丧 "to keep coffin vigil", 对劲 "to get along".
- **Example-sentence reviewer rejections (all rewritten):**

  | Word | Sentence index | Reason |
  |---|---|---|
  | 丧志 | 1 | 玩游戏玩得丧志 |
  | 在我看 | 2 | awkward placement |
  | 对劲 | 0 | translation mismatch |
  | 对劲 | 2 | 鞋穿着对劲 is unnatural |
  | 川泽 | 2 | misused for a flood |

- **Long-definitions:** the reviewer rejected 城堡, 山泽 and 川泽; each won on retry.
- **Breakdown-sense approximations (each has a reviewNote):**
  - 唐 (唐老鸭, sound for "Donald") → "surname Tang".
  - 气 (丧气鬼) → "to anger / be angry". 气 here means mood; no candidate is an exact fit.
  - 去 (失去后劲) → "to remove".
  - 可 (宝可梦) → "can, may".
  - 核 (梦核) → "nucleus".
- **Breakdown gloss defects in shared single-character rows:** 泽 shows "pool" (山泽, 川泽) rather than "marsh".
- **Breakdown-elaboration:**
  - The validator accepted all 13 notes.
  - 宝可梦 is a sound note.
  - 天魔 is an origin note (the Buddhist Māra).
- **Segments flagged by the seg-audit:** 说中 (传说中), 别理, 他用, 照旧 (按照旧习俗).
- **Content drops:** none.
