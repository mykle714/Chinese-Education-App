# Oracle run 20261202T031604Z — shard 1/2, zh, NEW

- **Scope:** zh `--new`, shard 1/2 (id % 2 = 1). The `--discoverable` scope was skipped by role.
- **Backup:** `server/backups/det-20261202T024714Z-shard1-new.sql.gz`
- **Batch (25):** 丹巴, 丹心, 丹沙, 丹田, 丹麦, 于丹, 仁丹, 伊势丹, 个人隐私, 内丹, 切切私语, 南丹县, 反走私, 吉兰丹州, 外丹, 太子丹, 官私合营, 山丹, 山丹县, 志丹, 拉马丹, 根由, 案由, 乌鸟私情, 理由
- **Outcome:** every script ran to 0 pending, the planner re-run reports **0 prompts across 0 scripts**, and **25/25 were promoted** (dry run first, then `--apply`; 0 not ready).
- **Usage at end:** session 2% (the window reset mid-round), weekly 56%.
- **§3c drops:** none.

## §5 verification
| Check | Result |
|---|---|
| Newly discoverable rows missing a required field | 0 |
| Reviewed field moved | 0 |
| `discoverable_without_level` | 0 |
| `rows_with_orphaned_sense`, corpus-wide | 0 (no rise) |

## Defects for human review (not fixed)
- **Cluster review flags:**
  - 丹田: "pubic region" was kept in the dantian cluster.
  - 根由: "the detailed story" was kept with "root cause".
  - 案由: "brief" and "summary" are read in the legal sense.
- **Breakdown senses:** transliteration and name characters were forced onto semantic senses because no phonetic label exists. Every one carries a reviewNote.
  - 丹巴, 丹麦, 伊势丹, 吉兰丹州 and 拉马丹 (phonetic)
  - 于丹 (surname and given name)
  - 丹田: 丹 was tagged "pellet" where the Daoist elixir sense is meant.
  - 切切私语: 切 was glossed "definitely", but in this word it means a soft, hushed sound.
- **Segmentation:** province and place names are under-segmented into single characters in sentences (广/西, 甘/肃, 陕/西, 延/安). The audit can only split, not merge. The audit split these segments:

  | Sentence | Split segment |
  |---|---|
  | 他用一片丹心报效国家 | 他用 |
  | 把手放在丹田上 | 把手 |
  | 写明了案由 | 明了 |

- **Superposition:** 私 keeps 禾's top 丿 as a forced single-stroke tile. 木 and 厶 are closed natural parts, so the stroke cannot join a neighbour without crossing a component boundary.

## Reviewer rejections
- **Long definition:** 丹心 was rejected by the critic. The rewrite followed, and the adjudicator chose the opus draft.
- **Example sentences:** 官私合营 #0 was rewritten to "五十年代，很多商店实行了【官私合营】。", and the critic accepted it.
- **Breakdown elaboration:** the validator accepted all 13 notes on the first pass.
  - Three were "sound" notes: 丹麦, 吉兰丹州 and 拉马丹.
  - 12 words got no note: names and place names (including 丹巴 and 伊势丹), plain compounds, 根由 / 案由 / 理由, and 官私合营.

## Classifiers
| Word | Classifiers |
|---|---|
| 丹心 | 片 |
| 仁丹 | 粒 |
| 山丹 | 朵 / 株 |
| 理由 | 条 / 个 |

The other 21 words got none.
