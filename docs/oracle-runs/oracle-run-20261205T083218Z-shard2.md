# Oracle run 20261205T083218Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch> --full` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation; no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T083229Z-20261205T083218Z-shard2-new.sql.gz` (taken at round start; **already pruned** by the shared KEEP=1 at report time) |
| Batch | 不像话, 不可救药, 事略, 二十世纪, 倒像, 像样, 像素, 图像处理, 地震区, 地震带, 地震速报, 境地, 境由心生, 大环境, 家境, 强震, 影像处理, 得救, 从略, 情境模型, 成像, 战略家, 战略要点, 救, 救主 |
| Content-policy drops | none |
| Promote | 25 considered, 25 promoted, 0 not ready |
| Corpus | 38,549 / 114,701 zh rows discoverable. This is a moving subset: the backfill is still in progress and other shards are promoting. |
| Usage | weekly_all 54% at end of round, no override |

## Promoted (id → difficulty)
不像话 2170→5 · 不可救药 2278→6 · 事略 4650→6 · 二十世纪 4694→4 · 倒像 8598→6 · 像样 9970→5 · 像素 9974→5 · 图像处理 24522→6 · 地震区 25038→6 · 地震带 25042→6 · 地震速报 25046→6 · 境地 26322→6 · 境由心生 26326→6 · 大环境 28054→5 · 家境 32586→6 · 强震 39158→6 · 影像处理 39486→6 · 得救 39942→5 · 从略 40042→6 · 情境模型 41906→6 · 成像 43402→6 · 战略家 43718→6 · 战略要点 43722→6 · 救 50226→3 · 救主 50230→6

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `classifier` or `difficulty`. 救 is a single character, so its breakdown check does not apply.
- Orphaned-sense drift: **0**

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin through long-definitions + citations | done; converged |
| example-sentences | 25/25. It took three generations of links: 75 sentences, each seg-audited and then tagged. **Seg-audit fixes** (straddling segments): 得很 (twice), 出钱, 来得, 的话, 个人. 7 segment exceptions were stored. In 送来得很及时, 得很 was kept as a segment and tagged as a particle. |
| breakdown-senses | 24 updated |
| breakdown-elaboration | The validator accepted all 5 notes: 不像话 ("Not like words"), 不可救药 ("Cannot be saved by medicine"), 像样 ("Like the pattern"), 像素 ("Image element", a calque of pixel), 境由心生 ("Circumstances born from the heart"). The other 20 words got no note. |
| superposition-groups | 0 prompts; apply was run and 24/24 rows are complete |
| classifier | 7 got a classifier: 事略 篇, 地震带 条, 地震速报 条, 强震 次, 战略家 位/个, 战略要点 个, 救主 位. The other 18 got `[]`. |

## For a human to double-check
- **CLUSTER REVIEW:**
  - 境由心生: its POS is tagged noun, but it is really a saying (a set phrase).
  - 救: "to assist" is split off as its own cluster, separate from "to save/rescue".
- **SHORT GLOSS REVIEW:** 倒像 "inverted image", 境由心生 "mind shapes reality", 从略 "to omit".
- **BREAKDOWN SENSE REVIEW:**
  - 境地: 地 was tagged "land, place".
  - 境由心生: 生 was tagged "to give birth / be born", used here in the sense "arise".
  - 从略: 从 was tagged "to follow; to obey".
  - 救主: 主 was tagged "God / the Lord".
