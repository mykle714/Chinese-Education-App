# Oracle run 20261205T013214Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T013214Z-20261205T013214Z-shard2-new.sql.gz`, taken at round start. It had **already been pruned** from `server/backups/` when this report was written. Restore command, had it survived: `gunzip -c <file> \| docker exec -i cow-postgres psql -U cow_user -d cow_db` |
| Batch | 浮选, 浮云朝露, 浮点数, 火烧云, 无效社交, 烧, 烧包, 烧死, 烧火, 烧纸, 烧菜, 烧录, 烧鸟, 物以类聚, 特效, 玉帝, 相聚, 眼跳, 积聚, 红烧, 经气聚集, 经济有效, 罗马帝国, 聚, 聚光 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Corpus | 37,908 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress and other shards are promoting too. |
| Content-policy drops | none |
| Usage | weekly_all was 46% at the start and 46.2% (shown as 47%) at the end. The five-hour window is not reported (null). |

## Promoted (id → difficulty)
浮选 64634→6 · 浮云朝露 64638→6 · 浮点数 64642→5 · 火烧云 68390→5 · 无效社交 69314→5 · 烧 70302→3 · 烧包 70306→6 · 烧死 70314→5 · 烧火 70318→5 · 烧纸 70334→6 · 烧菜 70342→4 · 烧录 70346→5 · 烧鸟 70354→5 · 物以类聚 71106→6 · 特效 71242→4 · 玉帝 72234→6 · 相聚 77318→5 · 眼跳 77830→6 · 积聚 81150→6 · 红烧 83854→4 · 经气聚集 85166→6 · 经济有效 85190→6 · 罗马帝国 86946→5 · 聚 88470→5 · 聚光 88474→6

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable, and none of partsOfSpeech / longDefinition / exampleSentences / frequencyScore / breakdown / classifier / difficulty is null.
- **Orphaned-sense drift ROSE from 0 to 6.** This round re-clustered 烧, and the clusterer reported a `⚠ SENSE SPLIT` for the old label "to cook; to stew; to bake; to roast". Six already-discoverable rows outside this batch still point at that label: 红烧肉 83855, 照烧 69819, 烧制 70343, 铁板烧 111667, 日式烧肉 52160, 烧味 70307. The planner also reports `sentenceSenseOrphan` on 5 rows corpus-wide. Both are refresh-worker scope (this was a NEW worker):
  - `backfill-breakdown-senses.js --reconcile --words=红烧肉,照烧,烧制,铁板烧,日式烧肉,烧味`
  - `reconcile-sentence-senses.js` / `backfill-example-sentences.js --reconcile --segments=烧` for the sentence hosts

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | done; converged |
| clusters | 25 done. Four words have several clusters: 烧 has 7; 火烧云, 特效 and 聚 have 2 each. |
| long-definitions + citations | 25 accepted. 玉帝 was trimmed from 222 chars to under the cap. |
| example-sentences | 25 done, 75 sentences; converged to 0 prompts. The seg audit fixed these splits: 多年, 真是 (×2), 小的, 来得, 有人, 有点, 十九, 雨天, 这就. Follow-up sense sentences were added for 烧 (noun "fever": 吃了药以后，他的烧终于退了) and 聚 ("poly-": 这种塑料袋是用聚乙烯做的). |
| classifier | 4 with a classifier: 浮点数 个; 火烧云 片; 烧纸 张/沓; 烧鸟 串. The other 21 have none. |
| breakdown-senses | 23 multi-char rows updated (22 via prompts, 1 without a prompt), 0 failed |
| breakdown-elaboration | 12 notes accepted by the validator: 浮选, 浮云朝露, 浮点数, 火烧云, 烧纸, 烧录, 烧鸟, 物以类聚, 玉帝, 红烧, 经气聚集, plus a `sound` note on 罗马帝国. The draft for 烧包 was rejected as `folk_etymology` and repaired to no note. The other 10 are transparent compounds with no note. |
| superposition-groups | 0 prompts; apply run, 23/23 complete |

## For a human to double-check
- **⚠ CLUSTER REVIEW:**
  - 浮云朝露 has pos noun for a chengyu.
  - 烧包 and 烧纸 have noun pos.
  - The poly- pos on 积聚 and 聚 was a guess.
- **⚠ SHORT GLOSS REVIEW:**
  - 火烧云 → "volcanic ash cloud". That cedict sense (nuée ardente) looks dubious for this word.
  - 烧 → "to get big-headed".
- **⚠ SENSE SPLIT on 烧:** see the drift item above.
- **Example sentences:**
  - The 聚 "poly-" sentence uses 聚 inside 聚乙烯, tagged as a prefix, so its segmentation is unusual.
  - "你在家谁烧菜" is slightly unnatural but was accepted.
- **Breakdown sense review lines:**
  - 烧包: 包 is tagged "bag / package".
  - 物以类聚: 以 is tagged "according to".
  - 经济有效: 经/济 carry approximate literal senses.
  - 罗马帝国: 罗/马 are phonetic.
- **Elaboration facts to spot-check:**
  - 浮选 is described as ore sorted by flotation.
  - 烧录 is described as a laser burning a dye layer.
  - 烧鸟 is said to be borrowed from the Japanese yakitori.
  - 玉帝: jade is said to mark the supreme ruler.
- **Long-definition samples:**
  - 烧纸 (Qingming / Ghost Festival offerings)
  - 眼跳 (the folk belief about the left versus the right eye)
  - 物以类聚 (cites 人以群分)

## Oracle disclosure
Every answer in this run was authored by the oracle (Claude, in this session), not by the API. The oracle also reviewed its own seg-audit and validator answers, so no independent reviewer checked them. All writes went through the scripts' own validators, and promotion used `promote-discoverable.js`.
