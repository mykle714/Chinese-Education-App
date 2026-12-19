# Oracle run 2026-12-07T08:32:14Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. `--discoverable` was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261207T083214Z-shard2-new.sql.gz`. Another shard's backup has since pruned it (KEEP=1 is shared across shards).
- **Batch (25):** 士巴拿, 大典, 大棒, 婚典, 写作, 写字楼, 写意, 写本, 写生, 宽假, 宽展, 宽广度, 宽心, 宽衣, 小写, 就职典礼, 巴拿马城, 布什, 弄, 弄堂, 弄明白, 弄清, 弄直, 吊文, 战国末年
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts. A first re-run had named only backfill-classifier (18 rows); that ran, then the next re-run was 0/0.
- **Promotion:** `promote-discoverable.js --apply` → Promoted: 25 | Not ready: 0.

## Scripts run (planner order, export → author → apply)
The full zh manifest for new words:
- frequency-score
- cluster-definitions (25)
- long-definitions (25)
- longdef-citations (stamped)
- example-sentences (25)
- breakdown-senses (24)
- breakdown-elaboration (15 notes drafted, 12 kept after review)
- superposition-groups (24/24; 0-prompt export, then apply)
- classifier (25 stamped, 10 with a classifier)

## Review notes
- **A1.5 reading fix:** 弄 (id 38654) was set to nòng / nong4.
- **CLUSTER REVIEW:**
  - 写意 has a "comfortable" sense, the xiè yì heteronym (kept as its own cluster).
  - 宽心 is split into a state cluster and a causative cluster.
- **Tiebreak:** 写意 cluster order.
- **SHORT GLOSS:** 大典 → "classics compendium"; 宽衣 → "loose garment".
- **Example sentences:** 写意 sentence 2 was rewritten. Before apply, I pulled possible rule violations from the 士巴拿 and 大棒 drafts.
- **Classifiers:**

  | Word | Classifier(s) |
  |---|---|
  | 士巴拿 | 把 |
  | 大典 | 场/部 |
  | 大棒 | 根 |
  | 婚典 | 场 |
  | 写字楼 | 栋/座 |
  | 写本 | 部/本 |
  | 宽衣 | 件 |
  | 就职典礼 | 场 |
  | 弄堂 | 条 |
  | 吊文 | 篇/张 |

- **BREAKDOWN SENSE REVIEW:**
  - 士巴拿, 巴拿马城, 布什: the characters are a phonetic transliteration.
  - 宽假: 假 was given "to borrow / avail oneself of". This is the closest available cluster; the true in-word sense is "to grant / indulge".
  - 弄明白: 白 was given "blank / plain / empty". This is the closest cluster to "clear / understood".
- **Breakdown elaboration rejects:**

  | Word | Rejected for | Retry |
  |---|---|---|
  | 宽展 | `invented_imagery` (heart imagery) | null |
  | 宽心 | `invented_imagery` | accepted: "“Wide heart”: a mind given room, so worries no longer press on it." |
  | 弄明白 | `restates_definition` | null |

## §5 verification
- All 25 rows are discoverable, with non-null partsOfSpeech, longDefinition, exampleSentences, frequencyScore, classifier and difficulty. breakdown is non-null on every multi-character row.
- Validations overwritten this run: 0.
- `discoverable_without_level`: 0.
- `breakdownSenseOrphan` corpus-wide: 0.

## Incidents
- Example-sentence applies reported "Failed 25" at the intermediate links. This is expected while the next link's prompts are still pending.
