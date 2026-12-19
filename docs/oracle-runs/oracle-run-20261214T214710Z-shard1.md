# Oracle run — 2026-12-14T21:47:10Z (shard 1/2, role NEW, zh only)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-14 21:47Z → 22:24Z | 12% → 12% (11.8% precise) | 1 | none |

`five_hour` reads null on the Ultra plan, so only the weekly limit is reported. The flat weekly reading is consistent with recent Ultra rounds, where a 25-word round moved the gauge by about 0–1 point. The answer path was the oracle: every prompt was exported to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`.

**What ended the round:** the batch converged except for the known stall trio. Planner re-run over the batch's own word list (`--shard=1/2`):
```
3  backfill-breakdown-senses  (v1, multiChar)  --words=扣扣,融融,霍霍
3 prompt(s) total across 1 script(s).
```
This residue is permanent. These three reduplicated words have component characters with no clusters, so `backfill-breakdown-senses` never stamps them (see the run notes). Looping on it is pointless, so the round ends here.

## Backup
`server/backups/det-20261214T214710Z-shard1-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (22)
| Word | id | Level |
|---|---|---|
| 倒买倒卖 | 8683 | 6 |
| 八分音符 | 11545 | 6 |
| 冬 | 12497 | 2 |
| 冬令 | 12499 | 5 |
| 冬夏 | 12501 | 5 |
| 冬奥会 | 12503 | 4 |
| 冬山 | 12507 | 6 |
| 冬月 | 12509 | 6 |
| 冬残奥会 | 12511 | 5 |
| 冬瓜 | 12513 | 4 |
| 冬至点 | 12521 | 6 |
| 冬菜 | 12523 | 6 |
| 冬虫夏草 | 12527 | 6 |
| 冬运会 | 12529 | 5 |
| 冬青 | 12533 | 6 |
| 利兹 | 14021 | 6 |
| 创口贴 | 14733 | 4 |
| 加兹尼 | 15213 | 6 |
| 化学治疗 | 16033 | 6 |
| 化疗 | 16059 | 5 |
| 千帕 | 16559 | 6 |
| 千赫兹 | 16585 | 6 |

**Not ready (3):** 扣扣 (44655), 融融 (96535), 霍霍 (116221). Each is blocked on `backfill-breakdown-senses`; this is the known all-unclustered stall.

**Corpus:** 48,941 of 114,701 zh rows are discoverable after this round.

## Scripts
| Script | Result |
|---|---|
| dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions | done |
| long-definitions | 22 updated |
| longdef-citations | stamped (0 prompts) |
| example-sentences | 0 failed; 3 flagged and 3 repaired |
| classifier | 22 updated, 0 errors |
| breakdown-senses | 19 updated, 3 skipped (the trio), 0 failed |
| breakdown-elaboration | 0 failed; one over-cap retry |
| superposition-groups | 2 characters (帕, 疗); 21 of 21 rows complete |
| icons | 冬残奥会 → Wheelchair, 冬瓜 → Melon, 倒买倒卖 → Sell |

**Example-sentence repairs for 冬:** all three flagged 冬 sentences were replaced:
- 这里冬暖夏凉，很适合住人。
- 这里夏热冬冷，温差很大。
- 从去年冬到今年春，这里一直没下雨。

The segmentation audit split 术后, 有的 and 十二.

**Elaboration retry:** the first 冬瓜 note was 112 characters, over the 80-character cap. The rewrite (77 characters) was accepted.

**Classifiers:**

| Word | Classifier |
|---|---|
| 八分音符 | 个 |
| 冬奥会 | 届 |
| 冬残奥会 | 届 |
| 冬瓜 | 个 |
| 冬虫夏草 | 根 |
| 冬运会 | 届 |
| 冬青 | 棵 |
| 创口贴 | 片, 张 |

**Superposition groups:**
- 帕: [0,1,2] [3] [4,5,6,7]. The lone stroke is forced, because all its neighbours are closed parts.
- 疗: [0,1,2] [3,4] [5,6]. 疒 was split along 广 and 冫.

## A1.5 pronunciation
- 冬奥会 (id 12503) was changed to dōng ào huì.
- **Finding, not fixed:** 1,514 discoverable rows have toneless syllables in their pinyin.

## Cluster review
`⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept together (其乐融融 = happy and harmonious); could be split.`

No SENSE SPLIT lines were printed.

## Breakdown-sense review (closest available sense; a human should check)
| Word | Character | Sense used | Note |
|---|---|---|---|
| 冬至点 | 至 | "most / extremely" | |
| 冬运会 | 运 | "to transport / move" | Here 运 abbreviates 运动; no sports sense exists |
| 冬运会 | 会 | "a meeting" | |
| 利兹 | 利 | — | phonetic use; no phonetic sense exists |
| 加兹尼 | 加 | — | phonetic use; no phonetic sense exists |
| 创口贴 | 口 | "mouth" | |
| 八分音符 | 分 | — | flagged |
| 冬奥会, 冬残奥会 | 会 | — | flagged |
| 冬山 | 山 | — | flagged |

## Guardrails (§5)
- discoverable_without_level = 0.
- The validated-field overwrite query returned 0 rows.
- Orphaned-sense drift is 0 → 0.
- Content-policy drops: none.

## Content samples
- **冬瓜** (dōng guā), long definition: "A large, mild melon with waxy green skin and white flesh, cooked in soups and stews. It ripens in summer; the name comes from the frost-like white powder on its skin."
  Elaboration: "“Winter melon”: it keeps all winter, and its skin is dusted white like frost."
- **化疗**, long definition (noun): "Cancer treatment using powerful drugs that kill fast-dividing cells, usually given in repeated cycles and known for side effects like nausea and hair loss."
- **创口贴**, example sentence: 我切菜时划破了手，贴了一个创口贴。 — "I cut my hand while chopping vegetables, so I put on a band-aid."
- **千赫兹**, elaboration: "“Thousand hertz”: a thousand, plus characters chosen for sound to spell “hertz”."

## Disclosure
In oracle mode, one session writes every answer and also answers the reviewer and audit prompts for them. The validators are the only independent check.
