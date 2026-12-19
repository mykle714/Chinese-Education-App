# Oracle run 20261204T091711Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T091711Z-shard1-4.sql.gz`
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 施治, 施瓦布, 施食, 普通楼燕, 景福宫, 未提及, 乐善好施, 桥西区, 毒刺, 毒鸡汤, 汤剂, 汤加里罗, 汤博乐, 汤川, 汤阴县, 汤面, 无计可施, 燕子, 燕山, 燕菜精, 燕雀, 燕雀处堂, 牛桥, 由表及里, 登机桥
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
| Long definitions citing a 4+-char Chinese phrase (headword-idiom check) | 0 |

## Notes and flags
- **Readings / glosses (cedict):**
  - 燕雀处堂: cedict gives chu4, but the idiom reads chu3.
  - 由表及里: the third gloss ("to see the essence merely by looking at the superficial appearance") is inaccurate.
  - 登机桥: the "boarding gate" gloss is loose.
  - 桥西区: the name covers two districts (in Shijiazhuang and in Zhangjiakou).
- **Clusters:** 汤川 is split into the physicist (Hideki Yukawa) and the surname. 施食 splits the Buddhist hungry-ghost ceremony from giving alms of food.
- **Example sentences:** the reviewer rejected two sentences, and both were repaired:
  - 施食 #0 → 每逢初一，这座寺庙都会向穷人【施食】。
  - 燕雀 #2 → 他不想做【燕雀】，一心想去大城市闯一闯。
- **Segmentation audit:** it split 发自, 都会 (×2), 里人, 吃的, 不及, 才能, 难过 and 心想.
- **Segmenter dictionary gaps:**
  - 石家庄 → 石/家/庄
  - 安阳 → 安/阳
  - 汤川秀树 → 汤川/秀/树
- **Sense gap:** 安 has no "how" sense (as in 燕雀安知), so that tag has no sense.
- **Breakdown-sense review lines:**
  - Phonetic characters: 施瓦布's 布, and every character of 汤加里罗 and 汤博乐.
  - Lines also printed for 普通楼燕 通, 乐善好施 乐, 汤川, 汤阴县 and 燕菜精 菜.
  - 燕 still has no "swallow" cluster, so every 燕 word shows the Yan-state gloss.
- **Breakdown elaboration:**
  - 13 notes, all accepted by the validator. Three are sound notes: 施瓦布, 汤加里罗 and 汤博乐. The notes for 景福宫, 汤阴县 and 燕雀处堂 are origin stories, and 牛桥 is noted as a calque of "Oxbridge".
  - The other 12 are null.
- **Classifiers:**

  | Word | Classifiers |
  |---|---|
  | 普通楼燕 | 只 |
  | 毒刺 | 根 |
  | 毒鸡汤 | 碗, 篇 |
  | 汤剂 | 副, 剂 |
  | 汤面 | 碗 |
  | 燕子 | 只 |
  | 燕雀 | 只 |
  | 登机桥 | 座 |
  | all others | none |
- **Answer fixes:**
  - Two long definitions over 200 characters (毒鸡汤 and 燕雀处堂) were compressed.
  - The Tongariro gloss was re-answered.
- **§3c drops:** none.
- **Usage at end:** weekly_all 29% (resets 2026-12-07T01:00Z).
