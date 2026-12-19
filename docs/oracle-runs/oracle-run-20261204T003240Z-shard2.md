# Oracle run 20261204T003240Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so no `--discoverable` run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T003240Z-20261204T003240Z-shard2-4.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 游园, 配送者, 重犯, 长新冠, 门吸, 开展, 阿尔盖达, 顶盖, 体细胞, 麦盖提, 一念之差, 七彩, 下旋, 不错, 丹彩, 仙丹, 仙去, 仙女, 仙女星座, 仙居, 仙岛, 仙王座, 仙贝, 仙乡, 伊斯曼
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 (unchanged) |
| Corpus after | 35,422 discoverable of 114,701 zh. This is a moving subset; see CLAUDE.md |
| Usage | weekly_all 20% (19.2); weekly_scoped 0%; no five_hour window reported |

## Promoted (id · level)
一念之差 578 L6 · 七彩 1090 L5 · 下旋 1942 L6 · 不错 2926 L2 · 丹彩 3846 L6 · 仙丹 6214 L6 · 仙去 6222 L6 · 仙女 6226 L4 · 仙女星座 6230 L6 · 仙居 6238 L6 · 仙岛 6242 L6 · 仙王座 6250 L6 · 仙贝 6258 L5 · 仙乡 6262 L6 · 伊斯曼 6742 L6 · 游园 107326 L5 · 配送者 109102 L6 · 重犯 109786 L6 · 长新冠 111986 L6 · 门吸 112186 L6 · 开展 112450 L4 · 阿尔盖达 113546 L6 · 顶盖 117418 L6 · 体细胞 120418 L6 · 麦盖提 122402 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, pre-cluster steps, cluster-definitions | 25/25 |
| long-definitions + citations | 25/25; 7 revised after review |
| example-sentences | 25/25. The reviewer rejected 一念之差 s2, 七彩 s1 (彩虹有七彩) and 游园 s0 (去公园游园), all for `unnatural_phrasing`. All three were rewritten and accepted. The segmentation audit split 空中 (天空中), 得很, 得了 (她得了长新冠), 上装 (墙上装), 几乎不 and 才能 (怎么才能) |
| classifier | 25 updated: 9 with a classifier, 16 `[]` |
| breakdown-senses | 24/24, 0 failed. Ten review notes, listed under the flags below |
| breakdown-elaboration | 17 notes. The validator accepted 16 on the first pass. 七彩 was repaired to null (restated the definition). 体细胞 was repaired to “Body fine sac” (the quoted literal skipped characters). Sound notes: 仙贝 (Japanese *senbei*), 伊斯曼, 阿尔盖达, 麦盖提. The other 8 are null, including 七彩 |
| superposition-groups | 0 prompts; applied to stamp all 25 |

## Flags for human review
- **Pinyin defects (not hand-fixed):**
  - 阿尔盖达 is stored as `a ěr gài dá` / `a er3 gai4 da2`, with no tone on 阿. 225 zh rows start with "a ", and 51 of them are discoverable.
  - 麦盖提 is stored as `mài gě tí` / `mai4 ge3 ti2`. Cedict has Mai4 gai4 ti2, so the reading is likely gài.
- **Cluster review (8):**
  - 重犯 is missing the "reoffend" sense.
  - 开展's develop/launch split is uncertain.
  - 七彩 and 不错 have uncertain cluster splits.
  - 丹彩: the literary sense.
  - 仙去: the euphemism sense is listed first.
  - 仙女星座: constellation vs. galaxy.
  - 伊斯曼: named individuals.
- **Short lead glosses:** 4, including 麦盖提.
- **Segmenter limits:** in example sentences, place names are split (浙/江, 新/疆) and so is 星/系. The audit cannot merge segments.
- **Breakdown-sense gaps:**
  - 胞 still has no "cell / sac" sense, and 细 has no "tiny" sense, so 体细胞 shows 胞 = placenta.
  - 配 has no "distribute" sense; 配送 uses "to allocate".
  - 伊, 曼, 尔, 盖, 达, 提 and 麦 have no transliteration sense, although they are phonetic in 伊斯曼, 阿尔盖达 and 麦盖提.
  - 贝 in 仙贝 is phonetic but is tagged "shellfish / cowrie".
  - 冠 in 新冠 is tagged "crown / hat". This is defensible as etymology, since 新冠 abbreviates 冠状病毒.
