# Oracle run 20261206T023213Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (another worker owns the discoverable refresh scope) |
| Batch (25) | 共刺激, 切激, 到府服务, 刺激剂, 创, 创世, 创世论, 创伤, 创制, 创投, 创新精神, 创业者, 创立, 创举, 创设, 创办人, 创造力, 北洋政府, 反政府, 土拍, 地府, 多嘴多舌, 套马杆, 小舌, 布兰森 |
| Backup | `server/backups/det-20261206T023213Z-20261206T023213Z-shard2-new.sql.gz` (taken at round start; already pruned by another shard's backup, because KEEP=1 is shared across shards) |
| Planner at start | 340 prompts across 14 scripts |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 73% (resets 2026-12-07 01:00 UTC) |

## Steps run
- A1.5 (cedict most-popular reading): 创 (id 14710) was stored as chuāng. It was corrected to **chuàng / chuang4 / tone 4** and its definitions were merged. The wound sense keeps chuang1 at cluster level.
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score.
- cluster-definitions (25).
  - 创 has three clusters: create/initiate (chuang4), achieve a first (chuang4), wound (chuang1).
  - ⚠ CLUSTER REVIEW:
    - 切激 (fiercely kept with impassioned)
    - 套马杆 (杆 read gan3)
    - 多嘴多舌 (gossip/meddle kept together)
  - No SENSE RENAMED or SENSE SPLIT.
  - ⚠ SHORT GLOSS: 创世 "creation of world", 多嘴多舌 "to talk out of turn", 布兰森 "Branson", 创投 "venture capital", 创办人 "founder", 北洋政府 "Beiyang government", 反政府 "anti-government", 套马杆 "lasso pole".
- long-definitions (25); longdef-citations stamped all 25.
- example-sentences (25/25), three sentence links (generate → review → seg-audit → tag).
  - 创 received a 4th sentence for the wound sense (敌军遭到重创，只好撤退了。) after the reviewer pass.
  - Seg-audit flags: 多民族, 家小, 年前 ×2, 一个人, 多年 ×2, 抓马, 才能, 新政.
- breakdown-senses (24). ⚠ review notes:
  - 布兰森: 布 and 兰 are transliteration placeholders.
  - 土拍: 拍 is short for 拍卖 and has no auction label, so it was given "to pat / clap".
  - 到府服务: 服 was given "to serve (a term)", the nearest available label.
  - 共刺激 / 刺激剂: 刺 was given "to stab / to pierce".
  - 切激: 切 was given "eager".
  - 创新精神: 精 was given "vitality / energy".
  - 创举: 创 was given "achieve a first".
  - 北洋政府: 洋 was given "ocean".
  - 地府: 府 was given "residence".
- breakdown-elaboration (24): 9 notes, 15 null.
  - Sound: 布兰森.
  - Image: 到府服务, 创投, 北洋政府, 地府, 多嘴多舌, 套马杆, 小舌.
  - Rejected → null: 切激 (invented imagery), 创业者 and 创举 (both only restated the definition), 土拍 (invented gavel image).
  - 地府's first draft ran over the 100-character cap. The retry fits within it and was accepted.
- superposition-groups: 0 prompts; applied to stamp; 24/24 complete.
- classifier (25; it became applicable only on the planner re-run): 8 with a classifier. 刺激剂 [种], 创伤 [处,道], 创业者 [位,个], 创举 [项], 创办人 [位], 北洋政府 [届], 土拍 [场], 套马杆 [根]. The rest are [].

## Levels
| Level | Words |
|---|---|
| 5 | 创, 创伤, 创新精神, 创业者, 创立, 创办人, 创造力, 反政府 |
| 6 | 共刺激, 切激, 到府服务, 刺激剂, 创世, 创世论, 创制, 创投, 创举, 创设, 北洋政府, 土拍, 地府, 多嘴多舌, 套马杆, 小舌, 布兰森 |

## §5 verification
- Validations created since the run started: **0**.
- discoverable_without_level (corpus-wide): **0**.
- Batch null check: only 创 has a null `breakdown`. That is expected: dictionary-breakdown applies only to multi-character words.
- Orphaned senses: breakdownSenseOrphan **0**, including 0 rows pointing at 创 after its reading fix. sentenceSenseOrphan (corpus-wide) stayed flat at **137** across the round. Nothing in this round reconciles it, because that drift is owned by the discoverable worker.
- Corpus discoverable: 40,245 / 114,701. Other shards also promoted during the round, and this is a moving subset.

## Data-quality notes (not fixed by this round)
- 拍 has no "auction (short for 拍卖)" sense. Any word built on 拍卖 (土拍, 网拍, 司法拍) will get a placeholder breakdown sense.
- 服 has no plain "to serve" sense, so every 服务 compound gets "to serve (a term)".
