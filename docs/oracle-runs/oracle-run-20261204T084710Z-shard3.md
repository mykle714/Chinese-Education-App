# Oracle run 20261204T084710Z — shard 3/4, zh `--new`

- **Scope:** shard 3/4, zh only, worker role NEW (no `--discoverable` scope).
- **Backup:** `server/backups/det-20261204T084710Z-shard3-4-new.sql.gz`. The `server/backups` copy has since been rotated out by another shard's dump (shared `DET_BACKUP_KEEP=1`). **A copy survives at `/tmp/s34/det-20261204T084710Z-shard3-4-new.sql.gz`** (49 MB).
- **Batch (25):** 燕科,牙桥,独木桥,生产设施,发号施令,白宫,白金汉宫,目光所及,眼中刺,管见所及,红桥区,线尾燕,编,编制,编年体,编曲,编目,编程,编织,编号,编选,美编,翅汤,肉汤,处堂燕雀
- **Promoted:** 25 of 25.
- **Convergence:** the planner re-run over the batch (`--shard=3/4`) returns 0 prompts across 0 scripts.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin … frequency-score | applied |
| cluster-definitions | 25 updated. 8 CLUSTER REVIEW flags, 3 tiebreaks, 1 short gloss |
| long-definitions, longdef-citations | 25/25. 燕科 and 编制 went over 200 characters and were retried. Citations stamped (0 prompts) |
| example-sentences | 25/25. The reviewer rejected 5 sentences and all 5 were repaired: 燕科 (燕子和家燕 → 家燕和金腰燕都属于燕科), 生产设施 (非常现代 → 非常先进), 管见所及 (sentence 2 rewritten), 编织 (wrong measure word → 一件毛衣), 处堂燕雀 (translation fixed). Segmentation audits split these mis-glued segments: 得很, 顶上 (山顶上), 成了 (眼中刺), 有人 (还没有人), 过得 |
| classifier | 25 processed. 8 have a classifier |
| breakdown-senses | 24 updated (编 is a single character). 3 REVIEW notes: 见 in 管见所及, 红 in 红桥区, 编 in 编制 |
| breakdown-elaboration | 11 notes and 13 null. Notes: 牙桥, 独木桥, 白金汉宫 (`sound`), 目光所及, 眼中刺, 管见所及 (`origin`), 线尾燕, 编年体, 美编, 翅汤, 处堂燕雀 (`origin`) |
| superposition-groups | 0 characters to author (all 45 were already current). 24/24 complete |

## §5 checks
- 25/25 of the batch are discoverable, and every column is populated. 编 has no `breakdown`, which is expected for a single character.
- `discoverable_without_level` = 0.
- The reviewed-field guard query returns 0 rows.
- Orphaned breakdown senses corpus-wide: 0.
- Corpus: 36,238/114,701 zh discoverable. This is a moving subset.
- Usage: weekly_all 29%, resets 2026-12-07T01:00Z.

## Flags for human review
- **CLUSTER REVIEW** (8 flags), including:
  - 处堂燕雀: the literal “caged bird in a pavilion” sense was kept together with the figurative idiom sense.
  - 编年体: “in the style of annals” is adjectival and was kept with the noun sense.
  - 编曲: “to compose (music)” is slightly off, since the word primarily means arranging music.
- **Wrong breakdown gloss on an unclustered character** (recurring): 燕 = “Yan, a vassal state” on 燕科, 线尾燕 and 处堂燕雀. It should be swallow. The cause is that 燕's lead cluster is the state; 燕 needs re-clustering.
- **Pinyin diacritic defect:** 肉汤 renders as “roù tāng” (the tone mark sits on u, not o). 378 discoverable rows carry the same “ou” misplacement.
- **编制:** a pinyin note on the staffing-quota sense.
- **Segmenter:** it splits Latin text into single letters and mis-splits 山顶上. It also glues 得很, 成了, 有人 and 过得 into single segments; the audits repaired those in this batch.
- No content-policy drops.
