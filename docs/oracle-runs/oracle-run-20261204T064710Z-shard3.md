# Oracle run 20261204T064710Z — shard 3/4, zh `--new`

- **Scope:** shard 3/4, zh only, worker role NEW (no `--discoverable` scope).
- **Backup:** `server/backups/det-20261204T064710Z-shard3-4-new.sql.gz`. **It is gone:** a later shard dump rotated it out (shared `DET_BACKUP_KEEP=1`), and this round kept **no `/tmp` copy**. The round has no surviving pre-write backup of its own; the nearest is whichever shard dump is current.
- **Batch (25):** 十七孔桥,半桥,及早,及时雨,及物动词,可编程,在编,天燕座,宫,宫保鸡丁,宫城,宫调,布施,带刺,引桥,张春桥,后宫,心灵鸡汤,击刺,料及,新婚燕尔,新都桥,施加,施工,施打
- **Promoted:** 25 of 25.
- **Convergence:** the planner re-run over the batch (`--shard=3/4`) returns 0 prompts across 0 scripts.

## Steps
| Step | Result |
|---|---|
| cluster-definitions | converged (see CLUSTER REVIEW) |
| long-definitions | 25/25. Several were trimmed to 200 characters or fewer. 施加 and 料及 went through the adjudicator |
| longdef-citations | stamped |
| example-sentences | 25/25, 3 sentences each. 宫 S0 was rejected (宫 appeared inside 宫殿) and replaced with a palace sentence. 在编 S2 was rejected (ambiguous 在编吗) and replaced. Segmentation splits: 他用, 空中, 种花, 一一, 才能, 人们 (工+人们), 准备好了, 一个 (第一个) |
| classifier | 25 processed, 5 with a classifier: 十七孔桥 座, 及时雨 场, 宫 座, 宫保鸡丁 道/份, 引桥 座 |
| breakdown-senses | 23 updated, with review notes |
| breakdown-elaboration | 16 notes, 8 null (半桥, 可编程, 张春桥, 击刺, 新都桥, 施加, 施工, 施打). The validator rejected 宫保鸡丁 as `folk_etymology` (“loved the dish”). The repaired note keeps only the Ding Baozhen title |
| superposition-groups | 4 characters: 施, 桥, 燕, 编 |

## §5 checks
- 25/25 of the batch are discoverable, and every column is populated.
- `discoverable_without_level` = 0.
- The reviewed-field guard query returns 0 rows.
- Orphaned breakdown senses corpus-wide: 0.
- Corpus: 36,039/114,701 zh discoverable. This is a moving subset.
- Usage: five_hour none, weekly_all 27% (26.2), resets 2026-12-07T01:00Z.

## Flags for human review
- **CLUSTER REVIEW:**
  - 及时雨: literal vs figurative split
  - 击刺: stab and hack merged
  - 料及: noun glosses merged into the verb cluster
  - 宫: temple vs palace
- **Short-gloss review:** 半桥, 在编, 宫城, 布施, 张春桥, 心灵鸡汤, 新婚燕尔, 施加, 施打, 十七孔桥, 宫调, 新都桥, 宫 (its note sense is “first note of scale”)
- **Wrong breakdown glosses on unclustered characters** (the same corpus defect as the last round):
  - 刺 = “(onom.) whoosh” on 带刺 and 击刺
  - 燕 = “Yan, a vassal state” on 天燕座 (should be swallow) and 新婚燕尔 (燕 = 宴, feast)
  - 施 = “(bound form) to put into effect” on the 施- words
  - 及 = “and” on 及早, 及时雨, 及物动词, 料及
  - 编 = “to weave” on 可编程 and 在编
- **Forced breakdown-sense picks:**
  - 张 in 张春桥: a surname, but no surname candidate exists
  - 后 in 后宫: “behind” rather than “empress”
  - 尔 in 新婚燕尔: chose “thus”
  - 打 in 施打: chose the light-verb sense
  - 布 in 布施: chose “to spread”
  - 宫城 / 新都桥: character senses for place names are only etymological
- **Segmenter gap:** 西藏 is split as 西 / 藏 (藏 was tagged “Tibet”).
- **桥 superposition:** 乔's top sweep is a forced single tile, because the detected 大 part stays closed.
- No content-policy drops.
