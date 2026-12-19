# Oracle run 20261204T233215Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T233215Z-20261204T233215Z-shard2-new.sql.gz`, taken at round start |
| Batch | 陈胜, 陈建仁, 陈情, 陈方安生, 陈桥兵变, 陈米, 陈云, 陆劳, 陆客, 陆战, 陆架, 陆港, 陆西星, 陆路, 随堂测验, 难怪, 灵验, 非致命, 验光, 验明, 验算, 验货, 验关, 麦地那, 三官大帝 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Corpus | 37,710 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress. |
| Content-policy drops | none |
| Usage | weekly_all (seven_day) is at 45% at the end. |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift: **0** (the batch planner re-run reported no drift work)
- Batch: 25/25 discoverable, and none of longDefinition / exampleSentences / definitionClusters / partsOfSpeech / frequencyScore / breakdown is null.

## Step outcomes
| Step | Result |
|---|---|
| A1.5 reading check | 陈方安生's pinyin was corrected. 三官大帝's short gloss was shortened to "Three Officials". |
| cluster-definitions | 25 done. Each word has one cluster except 灵验, which has two (efficacious / accurate, of a prediction). Clusters for 陆架, 验货 and 麦地那 were written directly. |
| long-definitions | 25 accepted on the first pass. Two drafts were over 200 chars and were shortened before they were submitted. |
| longdef-citations | 陈胜 cites 王侯将相宁有种乎. 陈桥兵变's 黄袍加身 was skipped because it is a det headword. The other rows are `[]`. |
| example-sentences | 25 done, 75 sentences, 0 flagged. The seg audit fixed these splits: 来台 (→ 来 / 台湾), 书写 ("这本书写的是…"), 教学 ("道教学者"), 的话 ("说的话"), 地和 ("天、地和水"), 在台 ("在台湾"), 十分 ("六十分"). |
| breakdown-senses | 24 updated |
| breakdown-elaboration | 9 notes accepted by the validator: 陈情, 陆劳, 陆客, 陆港, 陆架, 随堂测验, 难怪, 验光, 验关. The other 16 words (personal names, transliterations, transparent compounds) have no note. |
| superposition-groups | 0 prompts; apply run, 25/25 complete |
| classifier | 25 updated, 5 with a classifier: 陈米 袋/斤, 陆劳 名/个, 陆客 名/位, 陆路 条, 随堂测验 次/个 |

## For a human to double-check
- **CLUSTER REVIEW 灵验**: the prediction-accuracy sense is kept apart from the efficacy sense.
- **SHORT GLOSS REVIEW 三官大帝**: the gloss was shortened to "Three Officials".
- **Breakdown sense placeholders**: names and transliterations have no fitting labels, so literal senses were chosen with review notes. These are 陈胜, 陈建仁, 陈方安生 (方 is her husband's surname), 陈云, 陆西星, 麦地那, and 陈桥兵变 (陈 is part of a place name). 验关 uses 关 = "mountain pass", read as a checkpoint.
- **陆劳 / 陆客 / 陆港**: 陆 was tagged "land". The elaboration notes explain that it is short for 大陆, the mainland.

## Oracle disclosure
Every answer in this run was authored by the oracle (Claude, in this session), not by the API. The oracle also reviewed its own seg-audit and validator answers, so no independent reviewer checked them. All writes went through the scripts' own validators, and promotion used `promote-discoverable.js`.
