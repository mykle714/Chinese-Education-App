# Oracle run 20261204T101711Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T101711Z-20261204T101711Z-shard1-4-new.sql.gz`. It was taken before any write. By the end of the round it had already been rotated out by shard 3's `det-20261204T104710Z-shard3-new.sql.gz`, because `backup-det.sh` keeps `DET_BACKUP_KEEP=1`.
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 白冠燕尾, 白汤, 白眼河燕, 相随, 科学普及, 网桥, 编入, 编务, 编导, 编排, 编班, 编码器, 编结, 编舞, 编造, 总编, 听随, 肉中刺, 背刺, 胞宫, 胡编, 蛋花汤, 谈及, 迷宫, 造桥
- **End condition (§6c):** planner re-run over the batch → 0 prompts across 0 scripts
- **Promoted:** 25 / 25 (`promote-discoverable.js --apply`)

## Scripts run
numbered-pinyin · dictionary-breakdown · process-definitions-array · parts-of-speech · word-forms · hsk-level · frequency-score · cluster-definitions · long-definitions · longdef-citations · example-sentences · classifier · breakdown-senses · breakdown-elaboration · superposition-groups (0 prompts; apply stamped 25/25)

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
  - 造桥: cedict has only Zaoqiao Township (Miaoli, Taiwan). The literal "to build a bridge" sense is missing, so the sentences use the township.
  - 胞宫: a TCM term for the uterus.
  - 白冠燕尾: the gloss now leads with "white forktail".
  - 白汤: the short gloss is "herbal decoction". The clear-soup / white-broth senses stay in their own clusters.
- **Long definitions:** three were re-answered on retry: 肉中刺, 胞宫 and 科学普及.
- **Example sentences:**
  - Two of my own drafts were rejected in review and fixed through the rewrite path:
    - 白汤 #1 → the herbal-decoction sentence.
    - 编造 #1 → the "draw up a budget" sentence.
  - 2 sentences were flagged.
- **Segmentation audit:**
  - Split 头上 (in 石头上), 多年来, 有人 (×2, including 没|有人), 再见, 坏了, 得很, 都会 and 个人 (×2, in 两个人 and 十个人).
- **Breakdown-sense review notes:**
  - 宫 in 胞宫 has no "womb" sense, so it is tagged "palace".
  - 造 in 造桥 is part of the place name.
  - 汤 in 白汤 is tagged "soup / broth".
  - 燕 still has no "swallow" cluster, so 白冠燕尾 and 白眼河燕 show the Yan-state gloss.
- **Breakdown elaboration:**
  - 9 notes, all accepted by the validator: 白冠燕尾, 白眼河燕, 编导, 肉中刺, 背刺, 胞宫, 胡编, 蛋花汤 and 迷宫.
  - The other 16 are null. 编造, 网桥, 谈及 and 科学普及 were dropped before submission because they only restated the definition, or because the image was invented.
- **Classifiers:**

  | Word | Classifiers |
  |---|---|
  | 白冠燕尾 | 只 |
  | 白眼河燕 | 只 |
  | 白汤 | 碗 |
  | 蛋花汤 | 碗 |
  | 网桥 | 个 |
  | 编码器 | 个 |
  | 总编 | 位, 个 |
  | 编导 | 位, 个 |
  | 编舞 | 位 |
  | 迷宫 | 座, 个 |
  | all others | none |
- **§3c drops:** none.
- **Usage at end:** weekly_all 30% (resets 2026-12-07T01:00Z).
