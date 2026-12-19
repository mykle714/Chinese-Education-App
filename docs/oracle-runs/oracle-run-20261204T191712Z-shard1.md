# Oracle run: shard 1/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=1/4`, zh only.
- **Run start:** 2026-12-04T19:17:12Z
- **Backup:** `server/backups/det-20261204T191712Z-shard-1-4.sql.gz`
- **Batch (25):** 熟手, 熟读, 熟道儿, 熟食店, 现场投注, 发财致富, 白衣天使, 皮下注射, 硬陆, 神怪, 秋熟, 科学怪人, 精致露营, 经验主义, 编注, 耳熟, 脚注, 致信, 致命, 致死, 致死量, 致病性, 旧大陆, 着陆, 兰迪斯
- **Outcome:** 25/25 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:**
  - 25/25 rows have every required field.
  - No reviewed field moved.
  - `discoverable_without_level` = 0.
  - Corpus-wide orphaned breakdown senses = 0.
  - zh discoverable count: 37,286 / 114,701 (a moving subset).
- **Usage at end:** weekly_all 40%; no session window open.
- **Content-policy drops:** none.

## Steps
process-definitions-array → parts-of-speech → word-forms → HSK → frequency-score → cluster-definitions → long-definitions (critic rejected 皮下注射 and 致死; adjudicator picked opus for both) → longdef-citations → example-sentences 25/25 (3 flagged, 3 repaired; 7 segment exceptions stored) → breakdown-senses 25/25 → breakdown-elaboration (16 notes, all accepted by the reviewer; 9 null) → superposition-groups (0 prompts; 52 characters already current, applied) → classifier (9 with, 16 none).

## For human review
- **Cluster review:** 致命 has two senses: "fatal / deadly" (adj.) and "to sacrifice one's life" (verb). It also carries a SHORT GLOSS REVIEW flag.
- **Definitions:** 兰迪斯 is a bare name ("Landis (name)"). 精致露营 has a near-duplicate definition ("glamping; glamping (neologism c. 2019)").
- **Example-sentence repairs:**
  - 熟读 S0 → 老师让我们把这首诗【熟读】，下周要背。
  - 秋熟 S2 → 今年的【秋熟】比去年早了半个月。
  - 致命 S1 → 古人讲究见危【致命】，为了国家不怕牺牲。 (the "sacrifice one's life" sense)
- **Segmentation audit splits:** 着眼 (闭着眼), 一家, 就是 (早就是), 没用 (没用导航), 里人 (村里人), 长得, 的话 (别人的话), 吃的 (他吃的药), 我去, 得很 (觉得很), 成了 (打扮成了).
- **Tagger gaps:**
  - 一家 had only family senses, so it was split into 一 + 家.
  - The target 致命 has no candidate list, so it was tagged without a sense.
  - 来 in 对…来说 has no fitting sense, so it was tagged as a particle without one.
- **Breakdown-sense gaps.** Each of these got the closest available label:
  - The single-character row 注 still has no "to pour / inject / stake" sense. It matters for 皮下注射 and 现场投注 (and for earlier rounds' 注意/注射器). 注 needs a re-cluster, followed by `backfill-breakdown-senses --reconcile`.
  - 义 in 主义 has no "-ism / doctrine" sense.
  - 营 in 露营 → "military camp"; 脚 in 脚注 → "leg / base"; 致 in 致富 and 致命.
  - 兰 in 兰迪斯 is a placeholder ("orchid", used phonetically).
- **Elaboration:** 兰迪斯 got a sound note. 致命's note ("Cause life (loss)") is weak and worth a look.
- **Classifiers:** 熟手 个/名 · 熟道儿 条 · 熟食店 家 · 白衣天使 位/名 · 皮下注射 针/次 · 神怪 个 · 科学怪人 本/部 · 编注 条/处 · 脚注 条/个.
