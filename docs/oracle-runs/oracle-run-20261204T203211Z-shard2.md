# Oracle run 20261204T203211Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T203211Z-20261204T203211Z-shard2-new.sql.gz`, taken at round start. It has already been pruned: `DET_BACKUP_KEEP=1` kept only the 21:02Z shard-0 dump. Restore with `gunzip -c <dump> \| docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`. |
| Batch | 形象大使, 怪人, 怪味, 怪样, 怪异, 怪罪, 爱迪生, 推陈出新, 摩加迪沙, 有怪莫怪, 未熟, 本那比市, 校验, 树上熟, 检验, 比亚迪, 水陆师, 注射针, 注意力, 注视, 注音, 海陆空, 满场一致, 熟人熟事, 熟女 |
| Promote | Considered 25, Promoted 25, Already discoverable 0, Not ready 0 |
| Difficulty | 4: 注意力 · 5: 形象大使, 怪人, 怪味, 怪样, 怪异, 怪罪, 爱迪生, 检验, 比亚迪, 注射针, 注视, 注音, 熟女 · 6: the other 11 |
| Corpus | 37,410 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress. |
| Content-policy drops | none. 熟女 was kept with a neutral "mature woman" sense. |
| Usage | weekly_all is at 41% at both start and end. The five_hour field was null. |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0**, so no rise
- Batch rows with a null required field: **0** (25/25 discoverable)

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, breakdown, process-definitions-array, parts-of-speech, word-forms, HSK, frequency-score | done. Pronunciations of 爱迪生 and 海陆空 were corrected per A1.5. |
| cluster-definitions | 25 done. |
| long-definitions | 25 done. The 怪味 draft was over the cap and was shortened. Reviewer rejections were repaired and re-applied. |
| citations | done |
| example-sentences | 25 updated |
| classifier | 8 words have a classifier: 形象大使 位/个, 怪人 个, 怪味 股/种, 怪样 副/个, 比亚迪 辆, 水陆师 支, 注射针 根/支, 熟女 位/个. The other 17 have none. |
| breakdown-senses | 25 updated (see the caveats below). |
| breakdown-elaboration | 17 drafts went to the validator: 13 were accepted, 4 rejected and then answered "no note" (形象大使, 怪罪 restated the definition; 比亚迪 "spells out BYD" was backwards, because BYD abbreviates the pinyin; 满场一致 used invented imagery). The final state is 13 notes and 12 words with no note. |
| superposition-groups | 0 prompts; apply run, 25/25 complete. |

## Sample content
- **推陈出新** (long def): "To take what is old and outdated and turn it into something fresh and new. It is often said of art, food, culture or ideas that build on tradition."
- **有怪莫怪** (long def): "Said before or after a blunt remark or an odd request to ask the listener not to be upset. It works like a polite apology in advance."
- **水陆师** (long def): "The land and water forces of the Qing dynasty, taken together. It treats the army and the navy as one fighting force."
- **熟人熟事** (long def): "To be familiar with the people and the ways of doing things in a place, so things go smoothly."
- **树上熟** note: "“Tree on ripe”: ripened while still on the tree, rather than picked green and ripened later in a box."
- **注视** note: "“Pour look”: pouring your gaze onto something, keeping your eyes fixed on it."
- **熟女** note: "“Ripe woman”: a woman at her mature, fully developed stage, in the way fruit is ripe."

## For a human to double-check
- **Breakdown sense for 水陆师**: 师 is tagged "army division". The better sense is "troops". No closer cluster exists on 师.
- **Missing 注 cluster**: 注 has no "pour / concentrate" sense cluster, which affects 注射针, 注意力 and 注视. Their breakdowns use the nearest available sense. A re-cluster of 注 would fix this, but it would need `--reconcile` afterwards.
- **Missing 致 cluster**: 致 has no "consistent / in agreement" sense, so the 致 in 满场一致 is tagged "to cause".
- **Transliterations** (爱迪生, 摩加迪沙, 本那比市, 比亚迪): review notes were raised on their character-level clusters and breakdowns, because the characters carry no meaning there.
