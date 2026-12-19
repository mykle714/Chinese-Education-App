# Oracle run 20261204T213220Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T213220Z-20261204T213220Z-shard2-new.sql.gz`, taken at round start. It has already been pruned: `DET_BACKUP_KEEP=1` kept only the 21:47Z shard-3 dump. |
| Batch | 熟料, 熟知, 熟菜, 熟语, 熟铁, 特使, 生米熟饭, 登陆月球, 直陈, 眼熟, 米纳尔迪, 精怪, 致, 美洲大陆, 致冷剂, 致命伤, 致意, 致死剂量, 致病菌, 致词, 致电, 着陆场, 盖亚那, 见怪不怪, 注脚 |
| Promote | Considered 25, Promoted 25, Already discoverable 0, Not ready 0 |
| Difficulty | 5: 登陆月球, 熟知, 熟菜, 致电, 美洲大陆, 致, 眼熟 · 6: the other 18 |
| Corpus | 37,510 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress. |
| Content-policy drops | none |
| Usage | weekly_all is at 42% at the end. The five_hour field was null. |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0**, so no rise
- Batch rows with a null required field: **0** (25/25 discoverable)

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, breakdown, process-definitions-array, parts-of-speech, word-forms, HSK, frequency-score | done |
| cluster-definitions | 25 done. 生米熟饭 and 见怪不怪 were first answered with pos "idiom", which is invalid. They were re-answered as noun and verb respectively. |
| long-definitions, citations | done |
| example-sentences | 25 done. Coverage sentences were added for 致意 (the "devote attention" sense), 致词 (noun) and 致 ("consequently"). The seg audit split 里加, 个人, 看书, 结了, 有一点, 吃的, 就是, 老铁. |
| classifier | 12 words have a classifier: 注脚 个/条, 熟菜 道/盘, 熟语 条/个, 熟铁 块, 特使 位/名, 着陆场 个/处, 米纳尔迪 支, 精怪 个/只, 致冷剂 种, 致命伤 处/个, 致病菌 种, 致词 篇/段. The other 13 have none. |
| breakdown-senses | 24 updated (see the caveats below). |
| breakdown-elaboration | 12 drafts went to the validator and 11 were accepted. The 致命伤 draft “Cause death wound” was rejected because 命 = life. It was rewritten as “Cause life wound” and the rewrite was accepted. The final state is 12 notes (two of them "sound": 米纳尔迪, 盖亚那) and 12 words with no note. |
| superposition-groups | 0 prompts; apply run, 24/24 complete. |

## Sample content
- **生米熟饭** note: "“Raw rice, cooked rice”: once raw rice is cooked, you can't make it raw again. What's done can't be undone."
- **熟料** note: "“Cooked material”: clay already fired once in a kiln, then ground up to strengthen new ceramics."
- **致电** note: "“Send electric”: from the telegraph era, when a message was sent along an electric wire."
- **注脚** note: "“Note foot”: an explanatory note placed at the foot of the page."

## For a human to double-check
- **Stale review notes on the "idiom" pos**: 生米熟饭 and 见怪不怪 still carry review notes that mention pos "idiom". That was the rejected first answer; the stored pos is noun and verb respectively.
- **Coverage gap for 致 "fine; delicate"**: this bound-form sense was answered null, so no example sentence covers it.
- **Forced tagger senses**: 签 ("to sign") and 王 (surname) have no matching cluster, so they were tagged without a sense. 待 "to stay" was mapped to "to wait". One early 致 target tag carried sense "to cause" even though no candidate list was shown.
- **Missing 熟 cluster**: 熟 has no "processed / worked" sense. 熟料 and 熟铁 are tagged "cooked / done" as the nearest sense.
- **Transliterations** (米纳尔迪, 盖亚那): their breakdown senses are placeholders, with review notes saying so.
