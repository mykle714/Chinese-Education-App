# Oracle run 20261205T073232Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch> --full` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation; no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T073232Z-20261205T073232Z-shard2-new.sql.gz` (taken at round start; **already pruned** by the shared KEEP=1 at report time) |
| Batch | 初小, 初期, 初等, 初级中学, 初赛, 反赤道流, 命薄, 单薄, 如初, 年初, 浮薄, 脸皮薄, 薄利, 薄地, 薄明, 薄板, 薄田, 赤, 赤口日, 赤翅沙雀, 赤足, 赤金, 起初, 轻薄, 黄赤色 |
| Content-policy drops | none |
| Promote | 25 considered, 25 promoted, 0 not ready |
| Corpus | 38,450 / 114,701 zh rows discoverable. This is a moving subset: the backfill is still in progress and other shards are promoting. |
| Usage | weekly_all 53% at end of round, no override |

## Promoted (id → difficulty)
初小 13806→5 · 初期 13814→5 · 初等 13826→5 · 初级中学 13830→4 · 初赛 13838→5 · 反赤道流 18354→6 · 命薄 21046→6 · 单薄 22746→5 · 如初 30006→6 · 年初 37654→4 · 浮薄 64626→6 · 脸皮薄 90498→5 · 薄利 94966→6 · 薄地 94970→6 · 薄明 94978→6 · 薄板 94982→6 · 薄田 94990→6 · 赤 103130→5 · 赤口日 103134→6 · 赤翅沙雀 103166→6 · 赤足 103194→6 · 赤金 103202→6 · 起初 103410→4 · 轻薄 105210→6 · 黄赤色 122770→6

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `classifier` or `difficulty`. The only NULL `breakdown` is 赤, which is correct for a single character.
- Orphaned-sense drift: **0**

## Step outcomes
| Step | Result |
|---|---|
| parts-of-speech, word-forms, hsk-level, frequency-score | done; converged |
| cluster-definitions | done (see the cluster review lines below) |
| long-definitions + citations | done. 赤口日 and 赤足 needed one retry each. Citations had 0 prompts; apply was run and stamped them. |
| example-sentences | 25/25. The validator rejected 3 sentences and all 3 rewrites were accepted: 薄明, 如初, 薄利. 赤足 got a POS top-up sentence for its noun sense: 她的【赤足】踩在冰凉的地板上。 **Seg-audit fixes** (straddling segments): 人家 (in 别人家), 下个星期, 准备好了, 别说, 成了, 没有什么, 什么样, 上学 (in 课上学过), 到现在 |
| classifier | 25 updated; 9 got a classifier: 初小 所, 初级中学 所, 初赛 场, 薄地 块/片, 薄板 块/张, 薄田 亩/块, 赤翅沙雀 只, 赤足 双, 赤金 块 |
| breakdown-senses | 24 updated, 0 failed |
| breakdown-elaboration | The validator accepted 9 notes: 初小, 命薄, 单薄, 浮薄, 脸皮薄, 薄明, 赤口日 (kind origin), 赤翅沙雀, 轻薄. 赤金's draft ("pure gold glows redder") was rejected as unsupported, and the repair was no note. 15 words got no note. |
| superposition-groups | 0 prompts; apply was run and 24/24 rows are complete |

## For a human to double-check
- **CLUSTER REVIEW:**
  - 单薄: the split between thin/flimsy and weak/frail could be merged.
  - 赤: bare/naked is kept as a cluster separate from red.
  - 轻薄: "disrespectful" is grouped under frivolous; the "philanderer" sense is rare and not split out.
- **SHORT GLOSS REVIEW** lines were self-flagged on 初小, 初等, 反赤道流, 年初, 赤口日 and 赤翅沙雀.
- **BREAKDOWN SENSE REVIEW:**
  - 赤金: 赤 was tagged "red", but in this word it arguably means pure/unalloyed. No candidate label fits.
  - 赤口日: 口 was tagged "mouth", standing in for speech/quarrels.
  - 反赤道流: 赤 was tagged "red" (赤道 is literally "red road").
  - 赤翅沙雀: 沙 was tagged "sand" (the bird's desert habitat).
- **Tagger senses without an exact fit:**
  - 吵完架: 架 was given no sense, because no candidate fits.
  - 天这么冷: 天 was given "the sky", the closest candidate; "weather" is missing.
