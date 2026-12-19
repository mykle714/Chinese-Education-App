# Oracle run 20261205T093244Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation; no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T093244Z-20261205T093244Z-shard2-new.sql.gz` (taken at round start; may already be pruned by the shared KEEP=1 by report time) |
| Batch | 救出, 救国, 救急, 救生圈, 救护, 本纪, 标准像, 武略, 求救, 洋紫苏, 活像, 深源地震, 爆震, 王震, 环境因素, 生产自救, 略去, 略带, 略知一二, 略举, 略读, 略阳, 目无法纪, 省略, 破纪录 |
| Content-policy drops | none |
| Promote | 25 considered, 25 promoted, 0 not ready |
| Corpus | 38,648 / 114,701 zh rows discoverable. This is a moving subset: the backfill is still in progress and other shards are promoting. |
| Usage | weekly_all 55% at end of round, no override |

## Promoted (id → difficulty)
救出 50234→5 · 救国 50238→6 · 救急 50242→6 · 救生圈 50262→5 · 救护 50270→5 · 本纪 55314→6 · 标准像 58654→6 · 武略 60218→6 · 求救 62150→5 · 洋紫苏 63878→6 · 活像 64198→6 · 深源地震 65602→6 · 爆震 70538→6 · 王震 72402→6 · 环境因素 73214→6 · 生产自救 73834→6 · 略去 74506→6 · 略带 74510→6 · 略知一二 74514→6 · 略举 74518→6 · 略读 74522→6 · 略阳 74526→6 · 目无法纪 77002→6 · 省略 77402→5 · 破纪录 78794→5

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences` (3 each), `frequencyScore`, `breakdown`, `classifier` or `difficulty`.
- Orphaned-sense drift: **0**

## Step outcomes
| Step | Result |
|---|---|
| frequency-score, cluster-definitions, long-definitions, longdef-citations | 25/25 each; citations had 0 prompts and were applied to stamp them |
| example-sentences | 25/25: 75 sentences, each seg-audited and then tagged. **The validator rejected 2 sentences**, both repaired and accepted (救急 #2, 略举 #0); their replacements went back through the seg audit and tagger. **Seg-audit fixes** (straddling segments): 要有, 傅说, 细看, 上都, 得很, 书写, 人们, 才能. |
| breakdown-senses | 25 updated |
| breakdown-elaboration | The validator accepted all 9 notes: 救生圈 ("Save life ring"), 本纪 ("Root annals", origin), 标准像 ("Standard image"), 洋紫苏 ("Foreign purple perilla"), 活像 ("Vividly resemble"), 爆震 ("Explode shake"), 生产自救 ("Produce, save oneself"), 略知一二 ("Slightly know one or two"), 目无法纪 ("Eyes without law and discipline"). The other 16 words got no note. |
| superposition-groups | 0 prompts; apply was run and 25/25 rows are complete |
| classifier | The planner's convergence re-run named it (12 noun rows). 7 got a classifier: 救生圈 个, 本纪 篇, 标准像 张/幅, 洋紫苏 棵/株, 深源地震 次/场, 爆震 次, 环境因素 个/种. The other 18 got `[]`. |

## For a human to double-check
- **CLUSTER REVIEW:**
  - 救护: "rescue" and "first aid" were kept together as one sense.
  - 略去: "to neglect" was kept with "to omit".
  - 略举: its awkward cedict glosses ("to highlight; some cases picked out as example") were kept as one sense.
  - 目无法纪: "in complete disorder" was kept with the lawless sense.
- **BREAKDOWN SENSE REVIEW:**
  - 略阳: a place name, so its characters carry no meaning here. The first candidate senses were used as a fallback (略 "slightly").
  - 王震: a personal name. 王 was tagged "king" because no surname candidate exists.
  - 活像: 活 means "vividly" here and has no exact candidate, so it was tagged "to live / alive".
  - 标准像: 准 was tagged "accurate", the closest candidate to 标准 "standard".
- **SEGMENTATION:** the segmenter splits some place names into single characters (陕西 → 陕/西, 新疆 → 新/疆, 汉中 → 汉/中), and the seg audit cannot repair this. The tagger then gave odd senses to the pieces (e.g. 新 "new / newly").
- **洋紫苏:** cedict glosses it as "sage (herb)", but the elaboration note frames it as a cousin of perilla. Both are in the mint family. Worth a glance.
