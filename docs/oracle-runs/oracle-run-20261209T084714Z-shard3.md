# Oracle run 2026-12-09T08:47:14Z — shard 3/4 (zh, NEW worker)

Single autonomous cron round. zh only. NEW role: §3 refresh was skipped, and this round ran `--new` only.

## Session budget

| Window | Start → end (UTC) | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| (five_hour not reported) | 08:47 → 09:20 | weekly_all 63% → 64% (weekly_scoped 0%) | 1 | none |

**What ended the run:** the §6c convergence gate. Re-running the planner over this batch's word list (`--shard=3/4`) returned **0 prompts across 0 scripts**. The round stopped after one batch as instructed.

## Backup

`server/backups/det-20261209T084714Z-shard3-4-new-r0847.sql.gz`

Restore: `gunzip -c server/backups/det-20261209T084714Z-shard3-4-new-r0847.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Words (`--new`, batch of 23)

**Promoted (23 of 23):** 谢世 · 谢天谢地 · 谢拉 · 谢病 · 谢罪 · 谢赫 · 谢里夫 · 谢顶 · 豆科植物 · 负有责任 · 负责任 · 贫乳 · 贫嘴薄舌 · 贫富 · 贫民 · 贫油 · 贫相 · 贫血症 · 贫道 · 责任 · 责任制 · 责备 · 责成

**Levels:**
- HSK4: 负责任, 责任
- HSK5: 谢天谢地, 负有责任, 责备, 贫富, 贫民
- HSK6: all other words

**Not promoted:** none.

**Content drops:** none. 贫乳 ("flat-chested") is anatomical slang, not explicit, so I kept it and wrote its content neutrally.

**Corpus:** 46,577 zh rows are now discoverable. This is a moving subset, because the backfill is still running.

## Per script

| Script | Rows updated | Notes |
|---|---|---|
| process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | all applicable | Frequency 5: 责任. 4: 负责任, 谢天谢地. 1: 谢拉, 谢病, 谢赫, 贫道. 2 or 3: all the rest. |
| cluster-definitions | all applicable | Each word has one cluster except 责任 (duty / blame). 谢里夫 and 贫相 have review notes. |
| long-definition | 23 | 责任制 went over the cap and was shortened. For 谢世, 贫乳 and 贫道, the adjudicator picked the retry draft. |
| longdef-citations | 0 | Nothing to translate. |
| example-sentences | 23 | The 贫油 sentence 1 was repaired. Seg-audit fixes covered 7 tokens in 7 of 66 audited sentences: 个人 ×2, 上来, 了事, 在地, 得很, 种花. |
| classifier | 23 | 豆科植物 [种, 株]. The other 22 have none. |
| breakdown-senses | 23 | See Review flags. |
| breakdown-elaboration | 10 notes | 谢世, 谢天谢地, 谢拉 (sound), 谢病, 谢里夫 (sound), 谢顶, 负责任, 贫嘴薄舌, 贫相, 贫道. The reviewer rejected 3 drafts. 贫嘴薄舌 was rewritten (贫 here means garrulous, not poor) and then accepted. 责备 (folk_etymology) and 责成 (restates_definition) ended with no note. The other 11 words got no note. |
| superposition-groups | 23/23 | 0 prompts. Apply stamped the rows. |

## Review flags

- **Phonetic transliterations:** 谢拉 (Zerah), 谢赫 (surname / Sheikh) and 谢里夫 (Sharif) were tagged in breakdown-senses with review notes.
- **任 in 责任 / 负责任 / 负有责任 / 责任制:** it is mapped to "to appoint / take a post" because 任 has no "charge / burden" cluster. That cluster is worth adding.
- **Sense fits that are only approximate:** 谢 = wither in 谢顶, 谢 = decline in 谢世, 地 = ground in 谢天谢地.
- **Tagger senses left out:** 得了 (got an illness), 有了 (having) and 王 (surname, in 小王) have no fitting candidate cluster, so the tagger answers omit "sense". This is allowed.
- **Pinyin tone-mark placement (pre-existing, not fixed):** 豆科植物 is stored as "doù kē zhí wù". Corpus-wide, 5,770 zh rows match `[aeiou][ùúǔū]`, and 2,048 of those are discoverable. This is a numbered→marked pinyin conversion bug in the importer or normalizer, and it needs a code fix plus a repair pass.

## Incidents

- **Mid-round PPE deploy:** migration 212-add-free-swap-move-kind ran with `docker-compose down` / `up --build` at about 09:14Z. One apply hit ECONNREFUSED. I waited for `pg_isready` and re-ran it, and nothing was lost. The deploy's commit 8775c29b changed no backfill scripts.

## Verification (§5)

- Batch rows missing POS, long-def, examples, frequency, breakdown, classifier or difficulty: **0**.
- Approved or flagged validations on rows touched since 08:47Z: **0**.
- Discoverable rows without a level 1–6: **0**.
- Corpus-wide breakdown-sense drift: **0** rows.
- Batch rows discoverable: **23 / 23**.
