# Oracle run 20261204T173212Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T173212Z-20261204T173212Z-shard2-new.sql.gz`, taken at round start. It has already been pruned from disk: `backup-det.sh` keeps only the newest dump (`DET_BACKUP_KEEP=1`), and shard 3's 17:47Z backup replaced it. |
| Batch | 毒参, 气动控制, 氧化, 氧基, 海参, 牙齿, 甲氧基, 发脱口齿, 短跑, 硬顶跑车, 管控, 花旗参, 贝齿, 越野跑, 足球协会, 跑出, 跑味儿, 跑堂儿的, 跑步机, 跑神儿, 跑警报, 跑路, 跑题, 跑马场, 跑龙套 |
| Promote | Considered 25, Promoted 25, Already discoverable 0, Not ready 0 |
| Difficulty | 3: 牙齿, 跑出 · 4: 短跑, 跑步机 · 5: 氧化, 海参, 管控, 越野跑, 足球协会, 跑路, 跑题, 跑马场 · 6: the other 13 |
| Corpus | 37,111 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress. |
| Content-policy drops | none |
| Usage | weekly_all is at 38% at the end (resets 2026-12-07T01:00Z) |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0**, so no rise
- Batch rows with a null required field (`partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `classifier` or `difficulty`): **0**

## Step outcomes
| Step | Result |
|---|---|
| pinyin, dictionary-breakdown, process-definitions, POS, word-forms, HSK, frequency | done. Short glosses were flagged for review: 毒参 "hemlock", 越野跑 "cross-country run", 跑神儿 "mind wandering", 跑路 "to run off". |
| cluster-definitions | 25 updated. Two words have two senses: 贝齿 (pearly white teeth / cowry) and 跑路 (to abscond / to travel on foot). |
| long-definitions | 25 updated. 22 passed on the first try. 3 were retried after a `comments_on_register` rejection (牙齿, 跑神儿, 跑堂儿的), and the adjudicator chose opus for all 3. The first 海参 draft was 228 characters and was shortened before apply. |
| longdef-citations | nothing to translate. The apply step was still run. |
| example-sentences | converged after the generator → reviewer → seg-audit → tagger links. The reviewer rejected the 牙齿 sentence "刷牙齿" as unnatural, and its replacement was accepted. Seg splits: 雨天 (in 下雨天), 上山 (in 跑上山坡), and 多糖 (in 吃太多糖, re-tagged as 多 + 糖). The 跑龙套 draft "跑过龙套" split the target word and was replaced before export. |
| breakdown-senses | 25 updated |
| breakdown-elaboration | 11 notes accepted by the validator: 甲氧基 (origin), 海参, 硬顶跑车, 花旗参 (origin), 贝齿, 跑味儿, 跑堂儿的, 跑神儿, 跑警报 (origin), 跑路, 跑龙套 (origin). 跑题 was rejected as `restates_definition` and the repair left it with no note. The other 13 words have no note. |
| superposition-groups | 0 prompts. The apply step was still run, and all 25 rows are complete. |
| classifier | Unblocked after the first planner re-run. 12 words have a classifier: 毒参 株, 海参 只/条, 牙齿 颗/排, 短跑 场, 硬顶跑车 辆, 花旗参 根/支, 贝齿 颗, 越野跑 场, 足球协会 个, 跑堂儿的 个/位, 跑步机 台, 跑马场 个/座. 13 have none. |

## Sample content
- **海参** (long def): "A soft, sausage-shaped sea animal that lives on the ocean floor. Dried, it is a costly delicacy." It has a second paragraph on banquets and gifts.
- **跑龙套** (long def): "…It comes from Chinese opera, where extras in costume walk on stage as soldiers or servants."
- **贝齿** (long def): two senses, a literary phrase for pretty teeth and the cowry shell once used as money.
- **花旗参** note: "“Flowery-flag ginseng”: the flowery flag was an old Chinese name for the American flag, so America."
- **牙齿** sentence: 他小时候摔了一跤，摔掉了一颗牙齿。 ("When he was little, he fell down and knocked out a tooth.")

## For a human to double-check
- **CLUSTER REVIEW 贝齿**: "cowry" is kept as a separate low-frequency literary/zoological sense.
- **CLUSTER REVIEW 跑神儿**: tagged as a verb; "absent-minded" (adjective) was a judgment call.
- **BREAKDOWN SENSE REVIEW**: 花旗参 花 maps to "patterned, ornate" and 旗 to "flag / banner", because 花旗 = USA. 跑警报 报 maps to "to report / announce", the closest label since none says "alarm". 跑龙套 套 maps to "to cover / a cover", because 龙套 is the extras' costume. The flags on 越野跑 越 and 跑题 跑 were judged fine.
- **发脱口齿**: a rare 4-character term. Its breakdown glosses (发 = send out, 脱 = take off) are only approximate, so it was given no elaboration note.
- **毒参 classifier 株**: a plant classifier, which is reasonable but uncommon.
