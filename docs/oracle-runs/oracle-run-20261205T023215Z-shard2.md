# Oracle run 20261205T023215Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T023219Z-20261205T023215Z-shard2-new.sql.gz`, taken at round start. It had **already been pruned** from `server/backups/` when this report was written. Restore command, had it survived: `gunzip -c <file> \| docker exec -i cow-postgres psql -U cow_user -d cow_db` |
| Batch | 聚合, 聚合体, 聚少离多, 聚散, 聚谈, 聚变武器, 聚头, 聚点, 能效, 跳价, 跳动, 跳楼机, 跳票, 跳脱, 跳进, 跳马, 转轮圣帝, 惊跳, 高效, 高烧, 齐聚一堂, 一夜爆红, 不若, 丹凤县, 位移 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Corpus | 37,983 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress and other shards are promoting too. |
| Content-policy drops | none |
| Usage | weekly_all was at 47.1% (shown as 48%) at the end. The five-hour window is not reported (null). |

## Promoted (id → difficulty)
一夜爆红 494→5 · 不若 2786→6 · 丹凤县 3878→6 · 位移 7106→5 · 聚合 88478→5 · 聚合体 88482→6 · 聚少离多 88486→5 · 聚散 88490→6 · 聚谈 88510→6 · 聚变武器 88514→6 · 聚头 88522→5 · 聚点 88526→6 · 能效 89642→5 · 跳价 104190→6 · 跳动 104194→4 · 跳楼机 104206→5 · 跳票 104210→6 · 跳脱 104214→6 · 跳进 104230→4 · 跳马 104238→6 · 转轮圣帝 105586→6 · 惊跳 120170→6 · 高效 120618→4 · 高烧 120682→4 · 齐聚一堂 123658→5

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable, and none of partsOfSpeech / longDefinition / exampleSentences / frequencyScore / breakdown / classifier / difficulty is null.
- Orphaned-sense drift: **0** corpus-wide. The previous round's 6 orphans from the 烧 split have been reconciled, and this round created none (no SENSE SPLIT lines).

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | done; converged |
| clusters | 25 done. A short gloss was added: 聚散 → "ebb and flow". |
| long-definitions + citations | 25 accepted; citations had 0 prompts and apply was run. |
| example-sentences | 25 done; converged. The reviewer repaired 跳价 #2 (taxi phrasing was unnatural) and 跳脱 #2 (the word was misused as an adjective). The seg audit fixed these splits: 上去 (马上去), 个数 (这个数列), 不觉 (不觉得), 画画 (壁画画), 好多 (最好多). |
| breakdown-senses | 25 updated, 0 failed |
| breakdown-elaboration | 11 notes accepted by the validator: 一夜爆红, 聚少离多, 聚变武器, 聚头, 跳楼机, 跳票, 跳脱, 跳马, 惊跳, 齐聚一堂, plus an `origin` note on 转轮圣帝 (a calque of Sanskrit chakravartin). The other 14 are transparent compounds or names and got no note. |
| superposition-groups | 0 prompts; apply run, 25/25 complete |
| classifier | Unblocked once POS landed. 6 have a classifier: 聚变武器 种/件; 聚合体 种; 聚点 个; 跳楼机 台/座; 转轮圣帝 位; 高烧 场. The other 19 have none. |

## For a human to double-check
- **⚠ CLUSTER REVIEW** notes on 聚散, 跳动 and 跳脱 (whether their senses are split correctly).
- **Breakdown-senses REVIEW** on 丹凤县, 聚合体, 跳票 (票 = cheque in the finance sense), 跳马 and 转轮圣帝.
- 丹凤县 has no elaboration note. The origin of the place name was not certain enough to state.
