# Oracle run 2026-12-02T20:17Z (shard-0-2, REFRESH worker, zh only)

- **Scope:** `--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2`. It took 25 zh words (the 景/害/楼/望 cluster): 景, 景区, 景山, 景教, 景气, 景泰, 景泰蓝, 景物, 景县, 景色, 景象, 景点, 暗害, 有害, 服硬, 望京, 望楼, 木瓜, 东京塔, 格恩西岛, 楼上, 楼主, 楼市, 楼板, 楼盘.
- **Backup:** `server/backups/det-20261202T201712Z-shard0-refresh.sql.gz`. The shard-1 worker's 20:47Z backup pruned it from `server/backups/` mid-round (`backup-det.sh` keeps 1, as designed). It was restored from the `/tmp` copy, but the next backup by either worker will prune it again.
- **Pipeline:** the full zh manifest ran, in this order:
  - numbered-pinyin
  - dictionary-breakdown
  - process-definitions-array
  - parts-of-speech
  - word-forms
  - hsk-level
  - frequency-score
  - cluster-definitions
  - long-definitions (25 updated)
  - longdef-citations (0 prompts; applied)
  - example-sentences
  - classifier (9 with a measure word, 16 without)
  - breakdown-senses (24/24)
  - breakdown-elaboration (9 notes, 15 null, all 9 notes accepted by the validator)
  - superposition-groups: 0 prompts (all 33 characters were already current); its apply stamped 24/24 multi-character rows.
- **Convergence:** `oracle-plan.js --words=<batch>` returned 0 prompts across 0 scripts (§6c case 1).
- **Promotion:** 25/25 promoted, 0 not ready. zh discoverable is now 33334, a moving subset.
- **Content-policy drops:** none.

## Verification (§5)
- Batch: 25/25 discoverable. Every row has POS, longDef, examples, frequency and difficulty. Every multi-character row has a breakdown.
- `discoverable_without_level` = 0.
- Validator-reviewed rows touched: 0.
- Orphaned breakdown senses, corpus-wide: 0. No `SENSE SPLIT` lines were printed.

## Flags for human review
- **CLUSTER REVIEW:** the clusterer flagged 暗害, 楼盘 and 景泰.
- **Example sentences:**
  - The reviewer rejected 景 sentence 3. Its replacement, "好【景】不长，没过两年，他的公司就倒闭了。" (sense: situation / circumstance), was accepted.
  - The reviewer rejected 暗害 sentence 2. Its replacement, "他表面上对你好，心里却想【暗害】你。" (sense: to stab in the back), was accepted.
  - The segmentation audit split these glued segments: 后退, 不好, 上去, 得很, 新政, 古城, 下一个, 才能, 出戏 (in 这出戏), 你好 (in 对你好).
  - The segmenter split 甘肃 into 甘/肃 and 河北 into 河/北; the province names seem to be missing from its dictionary. The audit can only split segments, not merge them, so the pieces were tagged with their nearest senses (甘 "surname Gan", 河 "river").
  - Some segment tags had no good candidate sense: 老 was tagged "outdated" (there is no "old (of things)" sense), and 吃 in 不吃软的 was tagged "to absorb, soak up".
- **Breakdown senses:** the nearest available label was used in several places, each with a review note:
  - 景气's 气 is "air / gas"; the real sense is "climate / atmosphere".
  - 景教/景泰/景泰蓝's 景 is "sunlight (literary)"; the real sense is "bright".
  - 服硬's 硬 is "resolutely / forcibly".
  - 楼盘's 盘 is "market prices".
  - 格恩西岛 is a phonetic transliteration, so its characters carry no meaning there.
- **Proper-noun names:** 景山 and 景县 have no breakdown note. 望京 also has none, because its naming story is disputed.
