# Oracle run 20261204T123219Z — shard 2/4, zh `--new`

**Outcome:** converged (the planner re-run returned 0 prompts across 0 scripts). All **25/25 were promoted** to discoverable.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T123221Z-shard2-new.sql.gz` (since removed by backup-det.sh retention) |
| Batch | 核设施, 枪刺, 乐施会, 桥, 桥接, 桥牌, 桥镇, 母汤, 比及, 汤力水, 汤种, 汤类, 燕, 燕京大学, 燕麦, 目之所及, 硬编码, 立交桥, 红桥, 统编, 编列, 编印, 编年史, 编班考试, 编结业 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Difficulty | 3: 桥 · 5: 汤类, 燕, 燕麦, 汤力水, 编班考试, 立交桥, 桥牌 · 6: the other 17 |
| Content-policy drops | none |
| Usage | weekly_all 32% at the start, 33% (32.4) at the end |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0** at the end, so no rise
- Batch rows missing `partsOfSpeech` / `longDefinition` / `exampleSentences` / `frequencyScore`: **0**

## Step outcomes
| Step | Result |
|---|---|
| word-forms, hsk-level, frequency-score | 25 updated each |
| cluster-definitions | 25 updated |
| long-definitions | 25 updated; 8 needed a retry, settled by the adjudicator |
| longdef-citations | 0 prompts |
| example-sentences | 25 written, over about 3 audit+tag rounds |
| breakdown-senses | 23/23 tagged (the single-char 桥 and 燕 are not applicable) |
| breakdown-elaboration | 14 notes, all accepted by the validator; 9 null (核设施, 桥接, 比及, 汤类, 燕麦, 红桥, 编列, 编印, 编结业) |
| superposition-groups | 0 prompts (43 characters already current); the apply step was still run, 23/23 complete |
| classifier | 25 updated: 11 with a classifier, 14 without |

- **Classifiers:**
  - 座: 核设施 (座/处), 桥, 立交桥
  - Others: 枪刺 把, 桥牌 局/副, 汤力水 瓶/杯, 燕 只, 燕麦 粒, 统编 个, 编年史 部, 编班考试 场/次
- **Sound notes:** 母汤 (Taiwanese "m̄-thang") and 汤力水 ("tonic").
- **Origin note:** 燕京大学 (燕京 is the old name of Beijing).

## Review flags
- **燕 (A1.5):** the reading was changed to yàn. Its short glosses include "state of Yan" and "feast"; check the short gloss.
- **Cluster review:** 母汤, 比及, 编列, 燕.
- **Example sentences:**
  - The segmentation audit split 开发, 都会, 顶上, 个人, 里加 and 一个人.
  - The 一个人 split left an odd 个人/影 segmentation in one sentence; check it.
  - ⚠ 光 was tagged with the sense "light", which is not an exact candidate label. That occurrence's tag was probably dropped.
- **Breakdown-sense review notes:** these are nominal sense picks with no matching candidate:
  - Transliterations: 母汤 (from 毋通), 汤力水 ("tonic")
  - Literary or abbreviated senses: 比及 (比 = "by the time"), 立交桥 (立 = 立体)
  - Nearest-label picks: 汤种 (种 = starter), 燕京大学 (学 = school), 枪刺 (刺 = the blade)
