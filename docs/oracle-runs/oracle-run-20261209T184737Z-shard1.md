# Oracle run 20261209T184737Z — shard 1/4, zh NEW

- **Scope:** zh `--new` only (`--shard=1/4`). §3 `--discoverable` skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T181708Z-shard1-4-new.sql.gz` (may since be pruned by another shard's backup; KEEP=1 is shared).
- **Batch (24):** 受访, 口供, 句, 句法, 句读, 句点, 名句, 单根独苗, 回访, 基罗米突, 外邦人, 套口供, 字句, 安邦定国, 对句, 厂务, 厂子, 厂牌, 厂规, 引用句, 往初, 往后, 往心里去, 往程. 监禁 excluded (known breakdown-senses all-unclustered stall). No §3c drops.
- **Result:** the whole manifest ran, and the planner re-run over the batch returned **0 prompts across 0 scripts**. `promote-discoverable.js --apply` promoted **24/24** (0 not ready).
- **§5 verification:**
  - 24/24 discoverable, with 0 null enrichment columns.
  - 0 validations written after 18:17Z.
  - 0 discoverable rows with a difficulty outside 1–6.
  - In-batch orphan senses: 0 (the 0/0 planner run printed no drift lines). The corpus-wide orphan count was not taken.
- **Usage:** weekly_all 74% at both start and end (gate 85%). five_hour null.

## Flags for human review
- **cedict `où` tone typos** in the source pinyin of 受访 (shoù), 句读 (doù) and 往后 (hoù).
- **厂 gloss:** the breakdown of 厂务, 厂子, 厂牌 and 厂规 glosses 厂 as the "cliff" radical instead of factory. This is the same defect seen on 加工厂 last round. The breakdown gloss source needs a fix.
- **Long-def reviewer rejections:** 句读, 基罗米突 and 厂子. All three retries won adjudication and were stored.
- **Example sentences:**
  - Three first-round rejects were rewritten: 句, 句读 and 基罗米突.
  - Seg-audit splits: 都会 ×2, 是不是, 得很 ×2, 我去, 上都, 多年, 的话.
- **Classifier:** 10 of 24 words were given a classifier.
- **Breakdown-senses, review notes:**
  - 句法: 法 has no clean "syntax/rule" fit.
  - 基罗米突: a phonetic loan. 基, 罗 and 突 have no applicable sense, and 米 was mapped to "meter".
- **Breakdown-elaboration:**
  - 8 notes, all accepted by the validator: 口供, 句读 (origin), 单根独苗, 基罗米突 (sound), 外邦人, 套口供, 对句, 往心里去.
  - The other 15 multi-char words got null.
- **Process note:** `oracle-plan.js --help` was run once. It was read-only and harmless.
