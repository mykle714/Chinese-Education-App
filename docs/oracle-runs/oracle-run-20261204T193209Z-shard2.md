# Oracle run 20261204T193209Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T193214Z-20261204T193209Z-shard2-new.sql.gz`, taken at round start. It has already been pruned from disk: `backup-det.sh` keeps only the newest dump (`DET_BACKUP_KEEP=1`), and the 20:02Z shard-0 backup replaced it. |
| Batch | 使得, 使然, 使用条款, 使尽, 使者, 信使, 备注, 伤心致死, 光怪陆离, 内陆河, 加注, 半熟, 半生不熟, 古怪, 吉迪恩, 和平特使, 哈迪斯, 好使, 实验室, 实验组, 尾注, 展陈, 巴拉迪, 平陆, 引人注意 |
| Promote | Considered 25, Promoted 25, Already discoverable 0, Not ready 0 |
| Difficulty | 4: 使得, 实验室 · 5: 使用条款, 使者, 引人注意, 使尽, 半熟, 古怪, 备注, 好使 · 6: the other 15 |
| Corpus | 37,311 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress. |
| Content-policy drops | none |
| Usage | weekly_all is at 40% at the end; weekly_scoped 0 |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0**, so no rise
- Batch rows with a null required field: **0** (25/25 discoverable)

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, breakdown, process-definitions-array, parts-of-speech, word-forms, HSK, frequency-score | done |
| cluster-definitions | 25 done. See the CLUSTER REVIEW items below. The "Failed 20" line in the summary counted chained follow-up prompts, not rejected rows. |
| long-definitions | 25 done. Repairs for 使得, 使然, 展陈, 好使 and 信使 were adjudicated; the adjudicator chose opus each time. |
| citations | 0 prompts; apply run to stamp. |
| example-sentences | converged (15 + 10 updated, 0 captured on the final pass). The seg audit re-segmented 得了 (in 获得了), 得很 (in 设计得很), 较好 (in 比较好), 后加 (in 最后加), 婆家 (in 外婆家), plus 把门 and 个人 earlier in the chain. One generator loop hung and was stopped; the re-run converged. |
| classifier | 25 updated. 9 words have a classifier: 使用条款 条/项, 使者 位/名/个, 信使 名/位/个, 备注 条, 内陆河 条, 和平特使 位/名, 实验室 间/个, 实验组 个, 尾注 条/个. |
| breakdown-senses | 25 updated. |
| breakdown-elaboration | 10 notes drafted, all accepted by the validator on the first pass (`Validator accepted: 10`). 15 words have no note. |
| superposition-groups | 0 prompts; apply run, 25/25 complete. |

## Sample content
- **内陆河** (long def): "A river that never reaches the ocean. Its water ends in an inland lake or dries up in the desert. Many rivers in western China, such as the Tarim, are like this."
- **光怪陆离** (long def): "Describes a scene full of strange, flashing, ever-changing sights and colors, such as a city at night or a wild dream. It suggests something dazzling and hard to take in all at once."
- **信使** (long def): "A person whose job is to carry letters or messages from one place to another, such as a rider in old times or a courier sent between two leaders."
- **使者** note: "“Sent one”: a person a ruler sends abroad to speak and act in their name."
- **内陆河** note: "“Inner land river”: a river deep inside a continent that never makes it out to the sea."
- **引人注意** note: "“Draw people to pour their mind”: attention pictured as the mind poured onto something."

## For a human to double-check
- **CLUSTER REVIEW 使得**: the shi3 de5 ("cause; make") reading is the main sense; the usable "workable / can be used" sense (shi3 de2) is kept as an adjective cluster.
- **CLUSTER REVIEW 好使**: "so that" is kept as a low-frequency second cluster (conjunction).
- **Seg misses I did not flag (stored as-is):**
  - "他的帮助使得我们提前完成了工作": segmented as 完 + 成了 rather than 完成 + 了.
  - "引用别人的话时": 的话 was stored as one token; here it is 的 + 话.
  - 白大褂 was left as 白 + 大 + 褂 in its sentence.
  A `--words=使得,引人注意,…` re-audit is not something the planner will trigger; these need a manual look.
- **BREAKDOWN SENSE REVIEW**:
  - 使得 得: verbal suffix; the particle sense was the closest label.
  - 使者 使, 备注 备: closest label used.
  - 光怪陆离 离: part of the binome 陆离; the label is a placeholder.
  - 吉迪恩 吉/恩, 哈迪斯 哈, 巴拉迪 巴/拉: phonetic transcriptions ("surname Ba" used for 巴).
  - 平陆 平: place name.
  - 引人注意 注/意: no fitting candidate label.
- **光怪陆离 note** cites the Qu Yuan origin; worth a glance for accuracy.
