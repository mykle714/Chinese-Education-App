# Oracle run 20261203T151711Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T151712Z-20261203T151711Z-shard1-4-new.sql.gz` (since rotated out by KEEP=1 when the shard 2/4 backup was taken at 15:32).
- **Batch (25):** 巴比伦, 师宗县, 广宗县, 德伦特, 成实宗, 卷积云, 卷腹, 卷边, 排检, 教宗, 书卷气, 李宗仁, 柳宗元, 检察, 检方, 检测器, 检票, 活检, 活体检视, 灰卷尾, 乌伦古河, 烟卷儿, 特伦顿, 产前检查, 产检
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 9% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … frequency-score | all stamped. The parts-of-speech validator link was answered on its own pass |
| cluster-definitions | 25 rows. The short gloss "crunch (exercise)" was rejected for its parenthetical and re-answered as "crunch". The junior-order critic and tied-group ranker links were answered |
| long-definitions + citations | 25/25 accepted on the first pass; citations had no work |
| example-sentences | 25/25, with 0 sentences flagged by the reviewer. The segment audit flagged 上等 (in 广场上等着), 就是, 才能 (twice) and 上学 (in 课上学过) |
| classifier | 25 (7 with a classifier: 卷积云 朵/片, 卷腹 个/组, 教宗 位, 检测器 个/台, 灰卷尾 只, 乌伦古河 条, 烟卷儿 根/支; 18 none). The planner only unblocked this step in the convergence re-run |
| breakdown-senses | 24/24; no character omitted. Transliteration and place- or personal-name syllables carry review notes |
| breakdown-elaboration | 13 notes, 12 null. Sound notes for 巴比伦, 德伦特, 特伦顿 and 乌伦古河. Calque notes for 成实宗 (Satyasiddhi) and 卷积云 (cirrocumulus). The validator accepted all 13 |
| superposition-groups | 0 to author (all 44 characters current); applied anyway to stamp the rows |

## Flags for human review
- SHORT GLOSS REVIEW: 乌伦古河 → "Ulungur River", 特伦顿 → "Trenton".
- CLUSTER REVIEW: 检察 splits "to investigate / inspect" from "to prosecute". These could arguably be one procuratorate-function cluster.
- **Segmenter gaps** (single-character splits the audit cannot flag):
  - place names: 新疆 → 新/疆, 广西 → 广/西, 昆明 → 昆/明 (so 明 is tagged with an unrelated sense);
  - numbers: 一九四九 is split into single digits;
  - 代总统 → 代/总统.
- Weak example sentence (accepted): 检察 #1, `上级派人来检察这个部门的工作`, is bookish; 检查 is the everyday word.
- Breakdown-senses picks with no fitting candidate:
  - phonetic syllables: 巴比伦, 德伦特, 特伦顿, 乌伦古河 (乌/伦);
  - name characters: 师宗县, 广宗县, 李宗仁, 柳宗元;
  - other weak fits: 教宗 宗 (no "head / patriarch" sense), 书卷气 气 (no "air / manner" sense).
- **Still open from earlier rounds:** 营销, 直销, 经销商, 病毒营销 and 连销店 still tag 销 "to melt (metal)". Run `backfill-breakdown-senses.js --force` on them. The 大宗 #2 and 宗主国 #2 sentences still need a regenerate path.
