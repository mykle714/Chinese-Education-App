# Oracle run — shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T12:47:10Z
- **Backup:** `server/backups/det-20261204T124712Z-shard3-new.sql.gz`
- **Batch (25):** 参量空间, 参鸡汤, 外显率, 大显神通, 实际参数, 差动齿轮, 快步跑, 应承, 打跑, 承上起下, 承包人, 承应, 承转, 承重, 承销价差, 承销团, 承头, 控件, 控制论, 控管, 东协, 核显, 检控官, 氧化剂, 活性氧类
- **Outcome:** 25/25 promoted (all difficulty 6). Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:** 25/25 rows carry POS, longDefinition, exampleSentences, frequencyScore, breakdown, classifier and a 1–6 difficulty. No reviewed field moved, and `discoverable_without_level` = 0.
- **Usage at end:** weekly_all 33% (resets 2026-12-07T01:00Z); no session window open.

## Steps
cluster-definitions 25 → long-definitions 25 (+ citations) → example-sentences 25 → breakdown-senses 25 → breakdown-elaboration (6 notes, 19 null, all 6 accepted by the validator) → superposition-groups (氧) → classifier 25 (10 with a classifier). The classifier only appeared in the convergence re-plan because it needs noun POS first.

## For human review
- **东协:** the first long definition said "ten countries", which was inaccurate. It was fixed through the retry path.
- **控管:** example sentence 2 has targetPos = noun, but the word's only POS is verb.
- **承转:** in "他负责承转" the segment labeller tagged 承转 as a noun (verb-object usage; this one is borderline).
- **实际参数, 承上起下:** flagged during long-definition/example review (technical-term glossing; the idiom variant of 承上启下).
- **Breakdown-senses review notes:** 参量空间/间, 大显神通/通, 实际参数/际, 承销价差/差, 承头/头, 核显/核 (core, not nucleus).
- **Learner-facing gloss of 承:** across every 承- word the breakdown shows 承's surname/legendary-emperor gloss ("Cheng (c. 2000 BC)…"). The correct sense was used silently in the notes, but the gloss itself looks wrong. Worth checking 承's clusters / breakdown-senses assignment.
- **Multi-cluster words:** 参量空间, 打跑, 控制论.
- **Segment exceptions stored:** the segmentation audit split 一点, 都会, 傅说 (师傅说), 人们 / 好去 (工人们只好去), 得很 (觉得很), 的话 (承上起下的话).

## Concerns / exclusions
None. No slurs or explicit content in the batch.
