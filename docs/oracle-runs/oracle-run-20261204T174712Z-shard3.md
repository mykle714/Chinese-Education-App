# Oracle run: shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T17:47:12Z
- **Backup:** `det-20261204T174712Z-shard3-new.sql.gz`. Another shard's `DET_BACKUP_KEEP` pruning has rotated it out of `server/backups/`; a copy is kept in `/tmp/s34/`.
- **Batch (25):** 注资, 注音一式, 海迪, 海陆军, 测验, 熟化, 熟字, 熟石灰, 熟丝, 熟门熟路, 热那亚, 真怪, 硬着陆, 神差鬼使, 科学实验, 致密, 罗致, 致以, 致死性, 莫迪, 着陆点, 萨迪克, 萨那, 行使, 注解
- **Outcome:** 25/25 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:**
  - 25/25 rows have every required field.
  - No reviewed field moved.
  - `discoverable_without_level` = 0.
  - Corpus-wide orphaned breakdown senses = 0.
  - zh discoverable count: 37,136 / 114,701 (a moving subset).
- **Usage at end:** weekly_all 38%; no session window open.

## Steps
frequency-score → cluster-definitions 25 (8 flagged) → long-definitions 25 → longdef-citations (0 prompts, applied) → example-sentences 25 (10 segment exceptions stored) → breakdown-senses 25 → breakdown-elaboration 25 (13 notes, 12 null; 1 repaired) → superposition-groups (0 prompts; 45 characters already current, applied) → classifier 25 (8 with classifier).

## For human review
- **Cluster review** (6 of the 8 flagged lines recovered; the other 2 were not captured in logs):
  - 真怪 (id=77603): the exclamatory "I can't believe that ..." sense is kept with "odd"; it could arguably be split.
  - 神差鬼使 (id=79795): chengyu, usually adverbial; the noun POS is uncertain.
  - 致密 (id=85943): "fine" here means fine-grained / close-textured.
  - 致死性 (id=91255): the noun "lethality" is implied by -性; the POS includes noun.
  - 莫迪 (id=93423): the generic "Modi (name)" sense is kept with the person.
  - 注解 (id=99763): "interpretation" is slightly broader; kept with "annotation".
- **Breakdown-sense gaps (repeats from earlier rounds):**
  - 注 still has no "to pour / to inject" cluster, so 注资 was tagged "to put on record; to register", with a reviewNote.
  - 差 has no chāi "to dispatch" sense, so 神差鬼使 was tagged "different".
  - 熟 has no "processed" sense, so 熟石灰 and 熟丝 use "cooked; done".
  - 罗致 tags 致 as "(literary) to send; to convey".
  - The transliterations 海迪, 热那亚, 莫迪, 萨迪克 and 萨那 got placeholder senses.
  - Suggested repair: re-cluster 注, 差 and 致, then run `backfill-breakdown-senses --reconcile`.
- **Example sentences:**
  - The reviewer rejected 熟门熟路 #0; the retry produced "你熟门熟路，能不能带我们去？".
  - The segmentation audit flagged these segments: 定向, 有人 (×2), 才能, 都会, 学生, 看清, 来得, 本字, 坏了.
- **Elaboration:** the 注资 draft was rejected for an invented simile and repaired to "“Pour money”: 注 means to pour, so funds are pictured being poured into a business." Sound notes were written for the 5 transliterations.
- **Classifiers:** 测验 次/场 · 熟字 个 · 熟石灰 吨/袋 · 熟丝 根/缕 · 硬着陆 次 · 科学实验 项/次/个 · 着陆点 个 · 注解 条/个.
