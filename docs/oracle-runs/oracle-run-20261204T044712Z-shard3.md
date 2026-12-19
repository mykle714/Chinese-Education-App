# Oracle run 20261204T044712Z — shard 3/4, zh `--new`

- **Scope:** shard 3/4, zh only, worker role NEW (no `--discoverable` scope).
- **Backup:** `server/backups/det-20261204T044712Z-20261204T044712Z-shard3-new.sql.gz`. Shard 1's 05:17Z dump rotated it out (shared `DET_BACKUP_KEEP=1`). It was restored from the /tmp copy, and `gzip -t` passes.
- **Batch (25):** 谈谈,永登县,独具,百端待举,直言命题,看待,社交才能,等待时间,索具装置,才然,考题,自不待言,莫三比克,莫不闻,莫吉托,莫拉莱斯,莫测高深,莫达非尼,虎将,虚位以待,试题,识才,议题,变化莫测,身才
- **Promoted:** 24 of 25. 谈谈 is still blocked on breakdown-senses, a structural residual: 谈 has no definitionClusters.
- **Convergence:** the planner re-run over the batch returns only 谈谈's single breakdown-senses prompt.

## Steps
| Step | Result |
|---|---|
| frequency-score | 24 updated |
| cluster-definitions | converged. 等待时间 split into “waiting time” and “latency (computing)” |
| long-definitions | converged. 虎将 was over the cap and was shortened |
| longdef-citations | 0 prompts, stamped |
| example-sentences | 24/24. The reviewer rejected both 莫不闻 sentences, and the replacements were accepted |
| breakdown-senses | 23 updated |
| breakdown-elaboration | 10 notes, 14 null. Validator rejections for 索具装置 (restates_definition) and 身才 (sense_correction) were repaired to null |
| superposition-groups | 0 prompts, 55 characters current |
| classifier | 24 stamped, 6 with a classifier: 考题/试题 道, 议题 个/项, 虎将 员/名, 索具装置 套, 莫吉托 杯 |

## §5 checks
- 24/24 of the batch are discoverable. `discoverable_without_level` = 0 corpus-wide.
- Corpus: 35,841/114,701 zh discoverable. This is a moving subset.
- Usage: five_hour none, weekly_all 25%.

## Flags for human review
- 独具's gloss was corrected to “to uniquely possess”.
- Breakdown senses for transliteration characters are best guesses, with reviewNotes: 莫三比克 克/比, 莫吉托 吉, 莫拉莱斯 拉, 莫达非尼 达/非.
- Segmentation audits split these: 有的/都会, 人们, 少放, 南边, 短多, 期末考, 的话/听清, 里人.
- 身才 is a variant spelling of 身材, and its breakdown gloss shows 才 = ability. The elaboration note is null.
