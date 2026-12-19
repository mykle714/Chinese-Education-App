# Oracle run 20261204T054710Z — shard 3/4, zh `--new`

- **Scope:** shard 3/4, zh only, worker role NEW (no `--discoverable` scope).
- **Backup:** `server/backups/det-20261204T054710Z-shard3-new.sql.gz`. It was rotated out by shard 1's 06:17Z dump (shared `DET_BACKUP_KEEP=1`), then restored from the `/tmp` copy. `gzip -t` passes.
- **Batch (25):** 谈谈,运将,开具,防毒面具,阿莫西林,阿西莫夫,题字,题意,题目,题记,飞将军,高才生,麻将牌,九宫山,倒刺,刀片刺网,刺中,刺儿李,刺死,刺眼,刺丝胞,刺耳,刺身,刺骨,力所不及
- **Promoted:** 25 of 25. **谈谈 is finally unblocked.** After 5 rounds stuck, 谈 now has a definitionCluster, and its sense rename was carried forward.
- **Convergence:** the planner re-run over the batch returns 0 prompts across 0 scripts.

## Steps
| Step | Result |
|---|---|
| frequency-score | done: 题目 5; 刺眼/刺耳/刺身 4; 九宫山/刺丝胞/飞将军 1 |
| cluster-definitions | converged. SENSE RENAMED 谈谈 “to talk over” → “to have a chat / discuss”; carry-forward retagged 6 sentence tags in 1 row and 1 long-def key |
| long-definitions | converged. 刺耳 was over budget and was shortened. 运将 ran out of retries and its last attempt was stored (see flags) |
| example-sentences | 24/24, 3 sentences each, after 3 rounds of segmentation audit and tagging |
| breakdown-senses | 22 updated, with 5 review notes |
| breakdown-elaboration | 13 notes, 11 null. 运将 was rejected as `wrong_kind` (sound) and repaired to an origin note |
| superposition-groups | 2 characters (刺, 宫) |
| classifier | 11 with a classifier: 九宫山 座, 刀片刺网 道/圈, 刺儿李 棵, 刺身 份/片, 运将 位/个, 防毒面具 个/副, 题字 幅, 题目 道/个, 题记 段/则, 高才生 名/位, 麻将牌 张/副 |

## §5 checks
- 25/25 of the batch are discoverable, and every column is populated.
- `discoverable_without_level` = 0.
- The reviewed-field guard query returns 0 rows.
- Orphaned breakdown senses corpus-wide: 0.
- Corpus: 35,940/114,701 zh discoverable. This is a moving subset.
- Usage: five_hour none, weekly_all 25.1%, resets 2026-12-07T01:00Z.

## Flags for human review
- **Corpus defect: breakdown glosses for unclustered single characters.** 刺, 将 and 具 have no `definitionClusters`, so a breakdown shows their first cedict gloss:
  - 刺 = “(onom.) whoosh”, on **10** discoverable rows
  - 将 = “(Chinese chess) general…”, on **25** discoverable rows
  - 具 = “tool”

  The fix is to cluster those characters. Once they have clusters, breakdown-senses can assign the right sense.
- **运将 long-def** was stored from its last retry and contains register commentary (“a friendly, everyday way to … call out to the driver”).
- **CLUSTER REVIEW:**
  - 倒刺: dao4 vs dao3 reading
  - 力所不及: adjective POS was a judgment call
  - 运将: Taiwan loanword
  - 阿西莫夫: reading set to a1, now “ā xī mò fū”
  - 题记: “graffito” kept with “inscription”
- **Toneless “a” defect:** a corpus-wide 224 rows have a toneless `a ` reading. 阿西莫夫 was fixed this round; the rest remain.
- **Breakdown-sense guesses:**
  - 刺丝胞: 胞 has no “cell” sense, so it took “womb / placenta”.
  - 刺中: 中 has no “hit the mark” sense, so it took “in / within”.
  - 运将 / 阿莫西林 / 阿西莫夫 / 麻将牌: the transliteration characters carry literal senses, each with a review note.
- **Segmentation audits** split these: 上装, 风冷, 把门, 头上 (石头上 / 箭头上), 要看, 的话, 多年, 要不是.
- **题目 headline** was authored as “exam question”.
