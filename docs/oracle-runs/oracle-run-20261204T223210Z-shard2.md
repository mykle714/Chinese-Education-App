# Oracle run 20261204T223210Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T223219Z-20261204T223210Z-shard2-new.sql.gz`, taken at round start. It is no longer on disk: `DET_BACKUP_KEEP` pruned it after a later shard took its own backup. |
| Batch | 注音法, 试验, 赛义迪, 超验主义, 转注字, 迪化, 迪斯可, 追上, 追思, 追新, 追求, 追补, 追随者, 那不勒斯, 那个, 那提, 那是, 那曲市, 那样, 那维克, 错怪, 阴阳怪气, 陈, 陈伯达, 陈兵 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Corpus | 37,610 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress. |
| Content-policy drops | none |
| Usage | weekly_all is at 44% at the end. |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0**
- Batch: 25/25 discoverable. The only null required-looking field is 陈 `breakdown`. 陈 is a single character, so `dictionary-breakdown` does not apply to it, and the promoter accepted the row.

## Step outcomes
| Step | Result |
|---|---|
| parts-of-speech, word-forms, HSK, frequency-score | 25 each |
| cluster-definitions | 25 done |
| long-definitions | 25 done |
| longdef-citations | 0 prompts; apply run |
| example-sentences | 25 done. A 追上 sentence was flagged and repaired. The seg audit fixed splits for 本字, 的话, 书写, 都会 ("她都会一个人追思父亲") and 个人 ("这个人有点阴阳怪气"). |
| breakdown-senses | 23 updated |
| breakdown-elaboration | The validator accepted 15 notes. The other 9 words have no note. |
| superposition-groups | 0 prompts; apply run, 24/24 complete |
| classifier | 25 rows processed. 6 have a classifier: 注音法 种, 试验 次/项, 转注字 个, 追补 笔, 追随者 个/名/位, 那提 杯. |

## For a human to double-check
- **Wrong 追 gloss in breakdowns**: the 追 component gloss reads "musical instrument (old)". 追 has no "to chase / pursue" cluster, so every 追- word in this batch (7 of them) points at the wrong sense of 追 in its breakdown. The fix is to re-cluster 追 so it gains a chase sense, then run `--reconcile`.
- **阴阳怪气 is missing a sense**: the cedict source lacks the modern "sarcastic / passive-aggressive" sense. The cluster review note says so. In its breakdown, 气 was tagged as "manner".
- **追补 glosses**: the clusters carry noun-only glosses even though the word is mostly used as a verb (see the cluster review note).
- **Transliterations** (赛义迪, 迪斯可, 那不勒斯, 那提, 那曲市, 那维克): their breakdown senses are placeholders, and review notes say so. 主义, 转注, 迪化 and 陈伯达 also carry breakdown review notes.
- **Tagger sense picks**: in 直说, 直 was first tagged "continuously" and corrected to "frank / upright" before apply.

## Oracle disclosure
Every answer in this run was authored by the oracle (Claude, in this session), not by the API. The oracle also reviewed its own seg-audit and validator answers, so no independent reviewer checked them. All writes went through the scripts' own validators, and promotion used `promote-discoverable.js`.
