# Oracle run 2026-12-09T08:48Z — shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (no `--discoverable` scope — owned by another worker).
- **Backup:** `server/backups/det-20261209T081713Z-shard1-r0817d9.sql.gz`
- **Batch (24):** 植物学, 植物状态, 荣昌区, 横加指责, 武昌区, 归依, 气盛, 河鲜, 油炸, 法律责任, 海鲜, 深水炸弹, 减贫, 潜入, 潜在, 潜山市, 潜望镜, 潜水器, 潜水者, 潜江市, 潜能, 潜质, 火德星君, 炸
- **Result:** converged (planner re-run: 0 prompts across 0 scripts); `promote-discoverable.js --apply` promoted **24/24**, 0 not ready. Verification: 24 discoverable, 0 missing longDefinition/exampleSentences/partsOfSpeech, 24 with difficulty 1–6.
- **Budget at end:** weekly_all 63% (resets 2026-12-14T01:00Z); five_hour null.
- **Content policy (§3c):** nothing dropped. Exclusion list unchanged this round (监禁 remains excluded: all-unclustered breakdown-senses stall).

## Flags for human review
- **CLUSTER REVIEW 归依** — possible merge of the "take refuge / convert" and "rely upon / mainstay" senses.
- **CLUSTER REVIEW 炸** — tone mix-up and tied senses. **A1.5 reading note:** the row's pinyin is zhá (deep-fry); the explode/bomb senses are read zhà in cedict. Clusters carry both.
- **Segmentation audit splits:** 弄清, 真的, 海里, 才能 were reported as wrong merges in example sentences. 武汉 segmented as 武+汉 (segmenter quirk, left as is).
- **Breakdown-senses review notes** (best-available label, no exact candidate): 荣昌区 荣 (place name), 横加指责 指 (figurative), 归依 归 ("return" for "turn to"), 法律责任 任 ("take a post" — no "duty/burden" cluster for 任), 潜望镜 镜 (mirror vs lens), 潜能 能 (no "ability" cluster). Missing clusters for 任 "responsibility" and 能 "ability" are worth a re-cluster of those characters.
- **Breakdown elaboration:** 横加指责's first draft rejected (invented imagery) and repaired; 潜水器 rejected (restates definition) → no note.

## Classifiers
深水炸弹 枚/颗 · 潜望镜 个/台 · 潜水器 台/艘 · 潜水者 名/个/位 · 火德星君 位; others none.
