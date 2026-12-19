# Oracle run: shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T13:47:12Z
- **Backup:** `server/backups/det-20261204T134712Z-shard3-new.sql.gz`
- **Batch (25):** 无氧, 独显, 甲氧西林, 程控电话, 义齿, 脱氧, 西洋参, 起跑, 超级跑车, 足控, 跑刀, 跑步者, 跑票, 跑车, 跑表, 跑马, 跑马山, 铁齿, 门齿, 隐显, 集成显卡, 电控, 露齿而笑, 显, 显卡
- **Outcome:** 25/25 promoted (显/显卡/跑车 at difficulty 4; 7 at 5; 15 at 6). Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:**
  - 25/25 rows have every required field.
  - No reviewed field moved.
  - `discoverable_without_level` = 0.
  - Corpus-wide orphaned breakdown senses = 0.
- **Usage at end:** weekly_all 34% (resets 2026-12-07T01:00Z); no session window open.

## Steps
process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → numbered-pinyin → dictionary-breakdown → cluster-definitions → long-definitions (+ citations) → example-sentences 25 → classifier 25 (14 with a classifier) → breakdown-senses 24 → breakdown-elaboration (15 notes, 9 null; all 15 accepted by the validator) → superposition-groups (0 prompts).

## For human review
- **Cluster review:**
  - 跑马: the horse race / gallop split.
  - 铁齿: the split for "skeptical of superstitions".
  - 隐显: mixed parts of speech.
  - 显: the POS for the "phanero-" sense is uncertain. Its example sentence tags 显 as `prefix`.
  - 跑车: has five clusters.
- **Short glosses:** 跑马 → "to gallop", 铁齿 → "scoffing at taboos", 隐显 → "flickering", 跑车 → "to drive for hire". The 跑车 gloss was shortened to fit the 20-character cap.
- **Long definitions:** 22/25 were accepted on the first pass. 显, 起跑 and 跑马 needed Opus retries, and the adjudicator picked the retry each time. 西洋参's definition was compressed to fit the cap.
- **Example sentences:**
  - Two sentences were flagged and repaired:
    - 跑步者 s1: "长跑跑步者" was redundant.
    - 跑车 s1: the translation added "trucks".
  - Segment exceptions stored: 要是, 多功能, 小女, 正对, 真是, 里加 (钢水里加铝), 想开 (想不想开一次).
- **Breakdown-sense review notes:**
  - 程控电话/程: program-controlled.
  - 跑票/跑: "to run away".
  - 集成显卡/成: no "integrate" label exists.
  - 甲氧西林: 甲/西/林 are chemical or phonetic; no candidate fits.
- **Classifier:** 足控 got 个. This is arguable, since 个 is the generic counter.

## Concerns / exclusions
None dropped. 足控 (foot fetishist) and 跑马's dialect "wet dream" sense are clinical or anatomical, not explicit content, so both were kept and their sentences written neutrally.
