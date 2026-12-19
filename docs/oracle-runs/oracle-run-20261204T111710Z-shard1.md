# Oracle run 20261204T111710Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T111711Z-20261204T111710Z-shard1-4-new.sql.gz`. It was taken before any write. By the end of the round it had already been rotated out by shard 2's `det-20261204T113237Z-shard2-new.sql.gz`, because `backup-det.sh` keeps `DET_BACKUP_KEEP=1`.
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 重编, 阿尔及尔, 随之, 随便, 随同, 随地, 随从, 随想, 随手, 随时随地, 随机数, 随县, 随处, 随行就市, 随身听, 随风, 雨燕, 马刺, 高架桥, 鱼刺, 鲁佛尔宫, 面汤, 龙宫贝, 前额, 助力
- **End condition (§6c):** planner re-run over the batch → 0 prompts across 0 scripts
- **Promoted:** 25 / 25 (`promote-discoverable.js --apply`)

## Scripts run
numbered-pinyin · dictionary-breakdown · process-definitions-array · parts-of-speech · word-forms · hsk-level · frequency-score · cluster-definitions · long-definitions · longdef-citations · example-sentences · breakdown-senses · breakdown-elaboration · superposition-groups (0 prompts; apply stamped 25/25) · classifier (named by the planner only after the other steps landed)

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25 / 25 |
| Batch rows with a null enrichment field | 0 |
| Corpus discoverable rows without a 1–6 difficulty | 0 |
| Reviewed (`approve`/`flag`) rows touched by this round | 0 |
| Corpus-wide rows with an orphaned breakdown sense | 0 |
| Long definitions citing a phrase that contains the headword | 0 |

## Notes and flags
- **Readings / glosses (cedict):**
  - 阿尔及尔: cedict's reading left 阿 toneless; the numbered pinyin gives it a1.
  - 随便: the "at random" sense needed a placement decision among the clusters.
  - 随从: the tiebreak kept "entourage / retinue" as the first sense.
- **Example sentences:**
  - The 随风 #3 retry was accepted and labelled.
  - **Segmentation audit:** split 新政 (助力 s2), 他用 (马刺 s2), 吹了 (随之 s3), 海里 (龙宫贝 s3), plus 中的, 成了 (随想 s1) and 成了 (随机数 s1) in earlier links.
  - **Segmentation gaps:** 阿尔及利亚 segments into single characters; 武汉 into 武/汉 (随县 s2).
  - **Mislabel to review:** 有了 in 助力 s3 only has the senses "I've got it!" / "to be pregnant"; neither fits, and it is tagged sense 0.
- **Breakdown-sense review notes:**
  - 及 and 尔 in 阿尔及尔, and 佛 and 尔 in 鲁佛尔宫, are phonetic.
  - 机 in 随机数 is tagged "opportunity"; 行 in 随行就市 is tagged "trade".
  - 燕 still has no "swallow" cluster, so 雨燕 shows the Yan-state gloss.
- **Breakdown elaboration:**
  - 16 notes (2 sound notes: 阿尔及尔, 鲁佛尔宫); 9 null: 前额, 助力, 重编, 随之, 随同, 随时随地, 随县, 随风, 面汤.
  - The validator rejected 雨燕 for `folk_etymology` (a "swoops low before rain" claim). The repair — "“Rain swallow”: swifts look so much like swallows that Chinese files them as a kind of swallow." — was accepted.
  - 龙宫贝's note cites its Japanese name (Dragon Palace).
- **Classifiers:**

  | Word | Classifiers |
  |---|---|
  | 重编 | 本, 部 |
  | 随从 | 个, 名 |
  | 随想 | 篇 |
  | 随机数 | 个 |
  | 随身听 | 台, 个 |
  | 雨燕 | 只 |
  | 马刺 | 只, 副 |
  | 高架桥 | 座, 条 |
  | 鱼刺 | 根 |
  | 面汤 | 碗 |
  | 龙宫贝 | 只, 个 |
  | all others | none |
- **§3c drops:** none.
- **Usage at end:** weekly_all 31% (resets 2026-12-07T01:00Z).
