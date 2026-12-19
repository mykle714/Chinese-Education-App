# Oracle run 20261204T163213Z — shard 2/4, zh `--new`

**Outcome:** converged (the planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts). All **25/25 were promoted** to discoverable. This is the end of the round; it was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T163213Z-20261204T163213Z-shard2-new.sql.gz` (taken at round start; no longer on disk when this report was written, presumably pruned by retention). Restore: `gunzip -c <file> \| docker exec -i cow-postgres psql -U cow_user -d cow_db` |
| Batch | 同心协力, 外显性, 大英国协, 实参, 专控, 川党参, 微控制器, 应天承运, 手控, 承做, 承包, 承受力, 承建, 承想, 承当, 承运人, 承销人, 承销商, 承顺, 接力赛跑, 控, 控制台, 控球后卫, 控股公司, 检控 |
| Promote | Considered 25, Promoted 25, Already discoverable 0, Not ready 0 |
| Difficulty | 5: 同心协力, 承包, 承受力, 接力赛跑, 控, 控制台 · 6: the other 19 |
| Corpus | 37,013 of 114,701 zh rows are discoverable after this round |
| Content-policy drops | none |
| Usage | weekly_all 37% at the start and the end (resets 2026-12-07T01:00Z); five_hour read `null` from the endpoint at the end |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0** at the end, so no rise
- Batch rows missing `partsOfSpeech` / `longDefinition` / `exampleSentences` / `frequencyScore` / `classifier` / `difficulty`: **0**. `breakdown` is NULL only on 控, which is expected because it is single-char and the step does not apply.

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, HSK, frequency | done |
| cluster-definitions | done. `⚠ CLUSTER REVIEW` was raised on 应天承运, 承销人 and 控. |
| long-definitions | done. The first 承包 draft was 304 chars and was rejected; the shortened version was stored. The critic needs a JSON object, not a bare string. |
| longdef-citations | done |
| example-sentences | converged to 0 after several tagger ↔ seg-audit links. The reviewer accepted the retries for 应天承运, 承顺, and 控 ("被控欺诈"). Seg splits: "他用" in the 微控制器 sentence; "女的" in 做儿女的要承顺… (the segmenter re-merged it as 儿女). |
| classifier | 9 with a classifier: 微控制器 个/块, 川党参 根, 承运人 家/个, 承销人 个/位, 承销商 家, 接力赛跑 场/次, 控制台 个/台, 控球后卫 名/个, 控股公司 家. 16 without. |
| breakdown-senses | Updated 24. `BREAKDOWN SENSE REVIEW` was raised on 川党参 党, 应天承运 承, 承想 承, 承当 当, 承顺 承 and 控股公司 司. There were also notes on 大英国协 协, 实参 参 and 专控 专. |
| breakdown-elaboration | 7 notes, all accepted by the validator: 同心协力, 外显性, 实参, 川党参 (origin), 应天承运 (origin), 接力赛跑, 控球后卫. The other 17 have no note. |
| superposition-groups | 0 prompts; the apply step was still run, 24/24 complete |

## Sample content
- **承包** (long def): "To take full charge of a job, project or piece of land under an agreement, for an agreed fee or share. It recalls the 1980s reforms, when farmers began working state land under contract."
- **同心协力**: "To join forces with others toward one shared goal, with everyone pulling in the same direction. It is often said of a team, a family or a whole country facing a hard task."
- **控** clusters: to control · to accuse; to sue · enthusiast; -phile · to tip out (a container)
- **承顺** sentence: 他从小就很承顺父母。 — "He has always been very obedient to his parents since childhood."
- **接力赛跑** sentence: 我们班赢了运动会的接力赛跑。 — "Our class won the relay race at the sports meet."

## For a human to double-check
- **控 "to tip out (a container)"**: this is a real but rare sense (控 = turn upside down to drain). It got a SHORT GLOSS REVIEW flag. Check whether it should be kept as a learner-facing cluster.
- **应天承运 / 承销人**: CLUSTER REVIEW. 应天承运 is a single imperial-edict formula; 承销人 overlaps with 承销商.
- **Pronunciation diacritic placement (pre-existing data)**: 承受力 is stored as `chéng shoù lì` and 控球后卫 as `kòng qiú hoù wèi`. The tone mark sits on the **u** instead of the **o** (it should be shòu / hòu). This round did not write `pronunciation`. It looks like a corpus-wide cedict-conversion quirk for -ou finals and is worth a separate audit.
