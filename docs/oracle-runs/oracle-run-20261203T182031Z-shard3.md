# Oracle run 2026-12-03T17:47Z — shard 3/4, zh, worker role NEW

- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). The §3 `--discoverable` refresh was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261203T174712Z-shard3-new.sql.gz`. ⚠ It has already been rotated out by shard 1's 18:17Z dump, because all workers share `DET_BACKUP_KEEP=1`.
- **Batch (25):** 吸气器, 吸热, 吸盘鱼, 吸管, 吸着, 吸血, 吸门, 吸音, 呼吸, 呼吸系统, 商展, 单核细胞, 园区, 园林, 地心吸力, 女同胞, 定冠词, 宝盖草, 封盖, 小九九, 少年犯, 展出, 展台, 展销会, 展露
- **Result:** converged, with the planner re-run reporting 0 prompts across 0 scripts. Promoted **25/25** (`promote-discoverable.js --apply`).

## Scripts run (in planner order)
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions: 0 flagged for review
- long-definitions
- longdef-citations: 0 prompts, apply still run
- example-sentences: 75 sentences
- classifier: 25, of which 14 got a classifier
- breakdown-senses: 24
- breakdown-elaboration: 8 notes, 17 null
- superposition-groups: 1 character (盖)

## Flags for human review
- **Long definitions:**
  - 女同胞 was retried.
  - Its chooser link was first answered `{accept:true}`, which is the wrong schema (it wants `{"winner":…}`). The script then defaulted to the opus text, which was the right one.
- **Example sentences:**
  - The reviewer rejected 3 sentences, which were then rewritten:
    - 呼吸 #1 (空气很少 → 空气稀薄)
    - 女同胞 #0 (a redundant greeting)
    - 吸血 #2 (the translation did not match)
  - Segmentation-audit splits:
    - 上面镜 (上面)
    - 笑得很 (得很)
    - 试管里加了几滴水 (里加, 滴水)
    - 怎样才能 (才能)
  - 定冠词: the sentence “英语里的 the 是定冠词。” segments the Latin word “the” into the single letters t/h/e. This is cosmetic, and the segmentation audit cannot fix it.
- **Breakdown elaboration:**
  - 小九九: the first draft said the times table was named for its *last* line. I self-rejected that as a factual error, because the old chant *opened* with 九九八十一. The corrected note was accepted.
- **Breakdown senses, closest fit only:**
  - 吸着: 着 tagged “to touch / be affected by” (meaning: adhere).
  - 定冠词: 冠 tagged “crown / hat” (the “hat word” metaphor).
  - 地心吸力: 地 tagged “the ground, soil” (meaning: earth).

## Not done
- No content-policy drops.

## Verification (§5)
| Check | Result |
|---|---|
| Reviewed fields touched since run start | **0** |
| Discoverable without a level | **0** |
| Batch rows incomplete or not discoverable | **0** |
| Orphaned-sense rows, corpus-wide | **0** |

## Budget
At the end of the round, `seven_day` was 12%. The `five_hour` field was null.
