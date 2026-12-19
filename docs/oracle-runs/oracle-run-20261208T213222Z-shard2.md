# Oracle run 20261208T213222Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4`. zh only; the refresh scope belongs to another worker.
- **Backup:** `server/backups/det-20261208T213222Z-20261208T213222Z-shard-2-4.sql.gz`. Another shard's backup may since have pruned it, because KEEP=1 is shared across shards.
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--shard=2/4` returned **0 prompts across 0 scripts**.
- **Batch:** 出拳, 刻奇, 刻意, 刻毒, 刻录机, 创优, 博徒, 印度教徒, 参宿, 名优, 哈丰角, 四头肌, 天主教徒, 女优, 女士优先, 宿世, 宿命, 宿城区, 宿松县, 宿草, 宿酒, 山梁, 形意拳, 徒具, 徒劳无益
- **Verification (§5):**
  - Batch rows discoverable: 25/25.
  - Discoverable rows without a level (difficulty outside 1–6): 0.
  - Validator rows on batch entries: 0, so no approved or flagged field could be overwritten.
  - Corpus-wide drift: breakdownSenseOrphan = 0, sentenceSenseOrphan = 0.
  - Corpus discoverable zh count: 45,473, up from 45,374. This total covers all shards and is a moving subset.
- **Usage at end:** weekly_all 50%; the five_hour window is not open.

## Steps run
Every zh manifest step ran in manifest order:
- **cluster-definitions:** 25 rows. Multi-sense: 刻意 (2), 名优 (2), 女优 (2), 宿草 (3).
- **long definitions:** 25.
- **longdef-citations:** 0 prompts; apply still ran.
- **example sentences:** 25 updated. The tagger links needed three spec corrections, all of which then passed the validator. 安 in 安徽 was left without a sense (NOSENSE), because no cluster fits the place-name use.
- **classifier:** 25.
- **breakdown-senses:** 25.
- **breakdown-elaboration:** 25. 16 got notes, all accepted by the validator; 9 were written as null.
- **superposition-groups:** 0 prompts; apply stamped 25/25.

## Items for human review
- **Breakdown senses with no fitting candidate** (best guess plus a reviewNote):
  - Transliterations: 刻奇 (kitsch), 印度 in 印度教徒, 哈丰 in 哈丰角.
  - Place names: 宿 in 宿城区; 宿/松 in 宿松县.
  - Closest-label picks: 博徒's 徒 → "wrongdoer (derog.)"; 徒 in 印度教徒/天主教徒 → "apprentice / disciple" (really "follower").
- **女优:** the top sense is "adult film actress"; the second is "actress (old)". The word was kept, because it is a standard occupational term, not explicit content. All three sentences are non-sexual: a career change to singer, and two old-theater uses. No §3c drop.
- **§3c drops:** none.

## Samples
- **Classifiers:** 刻录机 台/个 · 博徒 个/名 · 印度教徒/天主教徒 名/个/位 · 名优 位 · 四头肌 块 · 女优 位/名/个 · 宿草 丛/棵 · 山梁 道/条/座. The rest take no classifier (place names, abstract nouns, non-nouns).
- **Elaborations:**
  - 四头肌: “Four head muscle”, a calque of Latin quadriceps.
  - 刻奇: sound note for “kitsch”.
  - 哈丰角: sound note plus “corner” → cape.
  - 宿命: “Former-life fate”, Buddhist past-life deeds.
  - 宿酒: “Overnight wine”.
  - 山梁: “Mountain beam”, a roof-beam ridge.
  - 参宿: origin note, one of the 28 lunar mansions.
