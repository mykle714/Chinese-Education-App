# Oracle run 2026-12-07T12:32:10Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. `--discoverable` was not run (another worker owns it).
- **Backup:** `server/backups/det-20261207T123210Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared across shards).
- **Batch (25):** 利益, 划一, 划伤, 划线板, 区划, 博格达峰, 受益, 口播, 回锅, 土地改革, 基操, 夏令, 夏克提, 夏日, 夏朝, 夏洛克, 夏王朝, 夏至, 大夏, 大胆, 大锅饭, 妇, 妇女主任, 妇好, 妇科
- **Budget:** weekly_all was 12% at start and 12% at end.
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**. Counts over the round: 341 prompts / 14 scripts → … → 92 / 4 → 0.
- **Promotion:** `promote-discoverable.js --apply` reported Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 rows are discoverable.
  - 25/25 have longDefinition, 3 example sentences, definitionClusters, difficulty 1–6 and an oracle stamp.
  - 0 rows are missing partsOfSpeech, frequencyScore or breakdown (multi-char words).

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| POS … clusters | 25. Multi-cluster words: 划一, 口播, 夏洛克 (Sherlock/Shylock), 大锅饭. Scores range 1–4 (Shylock 1; 利益 and 大胆 4). |
| long-definitions / citations | 25. Opus retries won for 基操, 夏日 and 妇. Citations captured 0 prompts and were stamped. |
| example-sentences | 25 × 3 sentences. 5 drafts were self-rejected at review: 夏令 ×3 (the 夏令营/夏令时 compounds), 妇 (有夫之妇) and 划一 (整齐划一). All were rewritten. Final apply reported "Flagged sentences : 3". |
| classifier | 25 stamped. 5 got a classifier: 划线板 把/块 · 博格达峰 座 · 口播 条 · 土地改革 场/次 · 妇女主任 位/名 |
| breakdown-senses | 24/24 |
| breakdown-elaboration | 10 notes, all accepted at review; 14 got no note. 3 are kind sound: 博格达峰, 夏克提, 夏洛克. 大夏 was given no note: the origin of the Bactria name is disputed. |
| superposition-groups | 24/24. Export captured 0 prompts, then apply ran. |

## Review notes / flags for a human
- **Pinyin, corpus-wide:** 受益 is stored as "shoù yì", with the diacritic on the wrong vowel. **2317 rows** match `où|oú|oǔ|oū`, so this is a systematic cedict-import defect. Not touched here.
- **CLUSTER REVIEW:**
  - 受益 has a noun gloss "profit".
  - 大胆 "brazen/outrageous" leans negative.
  - SHORT GLOSS REVIEW: 口播 "to speak on air".
  - No SENSE RENAMED / SENSE SPLIT lines.
- **Seg-audit splits:** 新政, 个人, 这不, 多年, 地上, 人们, 为人 (×2), 有了, 想像, 小女, 来得 (夏令 rewrite).
- **Segmenter gap:** 安阳 was segmented as 安/阳 in the 妇好 s1 sentence.
- **Tagger choices worth noting:**
  - The 有了 sense in 土地改革 s0 was forced to the "I've got it!" cluster.
  - 为人妇 is tagged 为 = "to become".
- **BREAKDOWN SENSE REVIEW:**
  - The transliterations 博格达峰, 夏克提 and 夏洛克, and the name 妇好 (好), got placeholder senses.
  - 大夏 夏 → "the Xia dynasty" (nearest label).
  - 妇科 科 → "administrative section". A "medical department" sense is missing.
- **Drift:** sentenceSenseOrphan was 316 at start and **266** corpus-wide at end (falling; the refresh worker's reconcile is running). breakdownSenseOrphan is 1.
- **Concerns / exclusions:** none added.
