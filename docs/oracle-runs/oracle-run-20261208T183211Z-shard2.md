# Oracle run 20261208T183211Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4` (zh only; the refresh scope belongs to another worker).
- **Backup:** `server/backups/det-20261208T183211Z-20261208T183211Z-shard-2-4.sql.gz`. It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--shard=2/4 --full` returned **0 prompts across 0 scripts**.
- **Batch:** 报税单, 增值税, 增多, 增年, 增持, 增生, 增益, 增补, 增资, 增量, 增长率, 大口径, 孔径, 专家评论, 对口径, 小径, 市政税, 影评, 径向, 径直, 径路, 控评, 文物径, 新增, 日益增加
- **Verification (§5):**
  - All 25 batch rows are `discoverable`, with 0 required-field NULLs.
  - Discoverable rows without a level = 0.
  - Validator overwrites since the round started = 0.
  - Corpus-wide `breakdownSenseOrphan` = **0**. The planner's `--full` re-run printed no cross-row drift.
  - There are 15/15 classifier rows on the nouns, and the batch has no `frequencyScore` drift.
  - Corpus discoverable zh count after the round: 45,177.
- **Usage at end:** weekly_all 47%.

## Steps run
The planner named the zh manifest, and the steps ran in manifest order:
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions (25)
- long-definitions (25)
- longdef-citations (25)
- example-sentences (25, 0 failed)
- breakdown-senses (24)
- breakdown-elaboration (25)
- superposition-groups: 0 prompts. It was applied anyway, and all 25 rows are complete.

After those steps, the planner re-run surfaced classifier (15 nouns). After that apply, the planner re-run returned 0.

## Items for human review
- **⚠ Malformed pinyin (reported, not fixed):** every 构-bearing word stores 构 as `goù`. This is the same corpus-wide defect reported in the earlier rounds.
- **⚠ CLUSTER REVIEW:**
  - 小径: "trail" and "alley" were kept as one "narrow path" sense.
  - 增益: "buff (gaming)" was split out from "gain (electronics)" and "to increase".
  - 新增: split into a verb sense ("to add (new)") and an adjective sense ("newly added").
  - 报税单: cedict's "to declare to customs or to the taxman" gloss belongs to 报税, not to the form.
- **SHORT GLOSS REVIEW:** 增生's Ming-scholar sense got "unstipended scholar".
- **Long definitions:** the reviewer rejected 8 first drafts for register, regional or other-sense content. All 8 were fixed by the opus retry.
- **⚠ BREAKDOWN SENSE REVIEW:**
  - 口径 (in 大口径 and 对口径): 口 got "mouth" (a barrel's muzzle) and 径 got "diameter".
  - 径向: 径 got "diameter", the nearest label to "radius".
  - 专家评论: 专 got "expert" and 家 got the specialist suffix.
- **Example sentences:**
  - The reviewer rejected 3 sentences and all 3 were rewritten:
    - 增年: 增年益寿 read as unnatural.
    - 增生: the translation did not match the sentence.
    - 对口径: the sentence used a split form.
  - Seg-audit splits stored: 多功能 (新增 S1), 要看 (增量 S2), 就是 (控评 S2), 有一点 (增生 replacement).
  - Quality wart: 增益 S3 "打boss之前…" segments "boss" as single Latin letters.
- **§3c drops:** none.

## Samples
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 报税单 | 张 / 份 |
  | 小径, 径路, 文物径 | 条 |
  | 专家评论, 影评 | 篇 |

  The other 9 nouns take no classifier. These are tax names, measurements, rates and abstract amounts.
- **Elaborations:** 2 were written and both were accepted by the validator. The other 23 got no note: nearly every word in the batch is a transparent compound whose literal reading is the definition (增多, 增资, 影评, 控评, 径直 …).
  - 大口径: “Big mouth diameter”: the barrel's mouth is the muzzle, and its width is the gun's caliber.
  - 对口径: “Match caliber”: a gun's caliber is used figuratively for the line one takes, so matching it means telling the same story.
