# Oracle run: shard 1/2, zh, NEW (遗/楼/京/硬 batch)

- **Budget at end:** session 81%, weekly_all 68%
- **Backup:** `server/backups/det-20261202T164714Z-20261202T164712Z-shard1-new.sql.gz`
- **Convergence:** I re-ran the planner over this batch with `--shard=1/2`. It reports only `backfill-breakdown-senses --words=皇恩` (1 prompt). That is the same structural block as the previous rounds (the script skips 皇恩 without stamping it), so the run converged. The run is not parked.
- **§5:** 24 of 25 rows were promoted, and all 24 have POS, long definition, 3 example sentences, clusters and difficulty. Discoverable rows without a level: 0. Validations rows touched: 0. No breakdown-sense drift was printed.
- **§3c drops:** none.

## Promoted (24)
- 要害 98641
- 亲北京 98929
- 观景台 99051
- 角楼 99099
- 变硬 101479
- 软硬不吃 104985
- 办公楼 105731
- 近水楼台 106001
- 进京 107141
- 过硬 107583
- 遗 108183
- 遗传 108185
- 遗传学 108187
- 遗传性 108189
- 遗传物质 108191
- 遗失 108197
- 遗容 108203
- 遗属 108205
- 遗教 108211
- 遗书 108213
- 遗物 108219
- 遗产 108221
- 遗男 108223
- 遗腹子 108229

## Not promoted (1)
- 皇恩 76443 — blocked on `backfill-breakdown-senses`. See the 20261202T144713Z report.

## Per-script results
| Step | Result |
|---|---|
| cluster-definitions | Updated 25. 7 CLUSTER REVIEW notes (要害, 角楼, 过硬, 遗, 遗教, 遗书, 遗男). 2 SHORT GLOSS REVIEW lines: 近水楼台 → "waterside pavilion", 遗容 → "portrait of the dead" |
| long-definitions | Updated 25 after 3 self-rejected retries (近水楼台, 遗男, 亲北京) |
| longdef-citations | 25 stamped |
| example-sentences | 24 updated. The validator rejected 2 sentences for 遗 (0 and 2), and both rewrites were accepted. Segmentation audits caught wrongly glued segments: 要是 (in 主要是), 奶奶的, 楚楚 (in 清清楚楚), 人们 (in 老人们), 都会, 家的 (in 搬家的), 真是 (in 借书真是) |
| classifier | Updated 24 (10 with a classifier, 14 with none) |
| breakdown-senses | Updated 23 (皇恩 skipped). Reviews: 过 in 过硬, 质 in 遗传物质, 教 in 遗教 |
| breakdown-elaboration | 12 notes accepted. 角楼, 遗属 and 遗教 were rejected as restating the definition, and their repairs became null. 8 null on the first pass. There is an origin note for 近水楼台 (the Song couplet 近水楼台先得月) |
| superposition-groups | 23/23 stamped (0-prompt export, then apply) |

## Review notes
- **Word-forms for 软硬不吃:** verb forms were generated for an adjectival idiom ("unmovable"). The output is plausible but should be checked.
- **遗 as a standalone verb is literary.** The validator rejected two generated sentences as unnatural. The accepted rewrites use 遗下 ("死后遗下的东西", "祖上遗下来的"), which is still bookish. A human should look at whether the standalone card 遗 is worth shipping as-is.
- **Forced breakdown-sense labels:**
  - 过 in 过硬: tagged "excessively / too", but it arguably means "pass (a test)".
  - 质 in 物质: tagged "quality / nature" (no "matter" cluster exists).
  - 教 in 遗教: tagged "to teach" (nominal "teachings").
- **皇恩:** still the perpetual breakdown-senses block. Its 皇 gloss is wrong ("surname Huang").
