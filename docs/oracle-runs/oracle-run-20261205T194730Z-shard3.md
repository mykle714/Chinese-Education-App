# Oracle run 20261205T194730Z (shard 3/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 3/4 (id % 4 = 3) |
| Batch (24) | 至, 至理名言, 至高无上, 旧唐书, 兰章, 规章制度, 负, 负值, 负心汉, 负面, 走马章台, 军功章, 通信负载, 连接至, 野甘蓝, 长至, 降下, 降价, 降息, 降格, 降温费, 降福, 降血压药, 降雨 |
| Backup | `det-20261205T194730Z-20261205T194730Z-shard3-new.sql.gz`. The surviving copy is in `/tmp/s34/`, because the shared KEEP=1 pruned the server/backups copy. |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | **24/24 promoted**, 0 not ready |
| Content-policy drops | none. 走马章台, a literary brothel idiom, was kept because it is not explicit. |
| Usage | weekly_all 66% at the last check (resets 2026-12-07 01:00 UTC) |

## Steps run
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions (24 words, 26 clusters)
- long-definitions
- longdef-citations
- example-sentences:
  - Ran generator → reviewer → seg-audit → tagger for each of the 3 sentences.
  - 2 sentences were flagged and repaired (长至 and 降下).
  - Result: 24 updated, Failed 0.
- classifier (9 got a classifier, 15 got none)
- breakdown-senses (22 updated)
- breakdown-elaboration (9 notes, all accepted)
- superposition-groups (0 prompts; applied to stamp)

## §5 verification
- discoverable_without_level: **0**
- Validations created or touched since the run started: **0**
- Batch rows missing POS / longDef / examples / frequency / breakdown, or not discoverable: **0**
- Cross-row drift: the planner printed none.
- Corpus: 39,621 zh rows discoverable. This is a moving subset.

## Clusters
- Multi-cluster words:
  - 至: "to/until", "most/extremely" and "to arrive"
  - 负: "bear/carry", "negative", "be defeated" and "betray"
  - 降格: "downgrade" and "degrading"
- The other 21 words have one cluster each.

## Classifiers
- 至理名言: 句
- 旧唐书: 部, 本
- 兰章: 篇
- 规章制度: 项, 套
- 负心汉: 个
- 军功章: 枚
- 野甘蓝: 棵
- 降温费: 笔
- 降血压药: 片, 粒
- The other 15 words got none.

## Breakdown elaboration
- **Notes written (9), all accepted by the validator:**
  - Image: 至理名言, 至高无上, 旧唐书, 兰章, 负心汉, 长至, 降温费, 降福
  - Origin: 走马章台 (Zhangtai Street in Han-era Chang'an)
- **No note (13):** the rest.

## Items for human review
- **CLUSTER REVIEW:** 2 reviewNotes from clustering:
  - 负's 4-way split. The tiebreak ordered bear/carry ahead of negative.
  - 降格's verb/adjective split.
- **Breakdown-senses closest-label picks:**
  - 兰 → "orchid": used figuratively.
  - 走马章台: 走 → "to move / run" (no riding label); 台 → "platform, stage" (章台 is a place name).
  - 通信负载: 信 → "a letter, mail" (no "message/signal" label).
  - 野甘蓝: 蓝 → "the indigo plant" (甘蓝 = cabbage).
  - 长至: 至 → "to arrive" (no "solstice/extreme" label).
- **Tagger:** in 降下's third sentence (…观众鼓起掌来), 鼓起 got the "to puff up" sense. Neither candidate fits the 鼓掌 + 起来 split.
- **Seg-audit split these segments:** 的话, 得很, 家里 (一个国家里), 年中 (一年中), plus earlier-link splits in the first sentences.
- **Classifiers:** 负心汉 个 and 规章制度 项/套 are borderline.
