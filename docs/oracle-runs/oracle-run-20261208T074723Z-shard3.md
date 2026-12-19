# Oracle run — shard 3/4 (zh, --new), 2026-12-08 (fifth round)

**Batch (25, all promoted):** 升调, 升降, 口欲期, 口腹之欲, 古玩店, 呼之欲出, 大可不必, 工矿, 底特律, 律动, 律所, 心律失常, 必, 必然结果, 必要, 性欲高潮, 情欲, 欲, 承认, 探矿, 新浪微博, 明升暗降, 格律, 乐律, 欲仙欲死

**Backup:** `server/backups/det-20261208T074723Z-20261208T074723Z-shard3-new.sql.gz` (restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`)

**Initial plan:** 334 prompts across 14 scripts. A mid-round re-plan found 163 prompts across 7 scripts.

**Scripts run (oracle export/apply):** the pre-cluster steps, then cluster-definitions (25), long-definitions (25), longdef-citations (0 prompts, applied), example-sentences (25 written), classifier (25: 3 with a classifier), breakdown-senses (23), breakdown-elaboration (23 drafts: 15 notes, 8 null), superposition-groups (2 prompts: 浪, 玩).

**Convergence:** the planner over the batch (`--shard=3/4`) returned 0 prompts across 0 scripts. Promote: the dry run found 25/25 ready, then `--apply` promoted 25/25 with 0 not ready.

**Levels / frequency / classifier (id · difficulty · freq · clf):** 升调 16655·6·2·个; 升降 16659·5·3; 口欲期 18647·6·2; 口腹之欲 18687·6·3; 古玩店 18819·5·3·家; 呼之欲出 20959·6·3; 大可不必 27591·5·4; 工矿 36195·6·2; 底特律 38003·6·3; 律动 39659·6·3; 律所 39663·5·3·家; 心律失常 40519·6·3; 必 40723·4·3; 必然结果 40743·5·3; 必要 40747·3·5; 性欲高潮 41291·6·2; 情欲 41923·6·2; 欲 42863·5·2; 承认 44915·4·5; 探矿 47451·6·2; 新浪微博 51543·5·4; 明升暗降 52511·6·2; 格律 57059·6·2; 乐律 58511·6·2; 欲仙欲死 59535·6·3.

**Verification (§5):**
- validations touched since run start: 0.
- Discoverable rows without a 1–6 difficulty: 0.
- Batch rows with a null required field: 0. The only null `breakdown` values are on the single characters 必 and 欲, where the step does not apply.
- Corpus-wide orphaned breakdown senses: 0.
- Corpus discoverable: 44,149. This is a moving subset.

**Usage:** weekly_all 35% at start → 36% at end (resets 2026-12-14T01:00Z). No five_hour window was returned. Not parked, no resume note.

**Content:** no slur or explicit-sexual drops. 性欲高潮, 情欲 and 欲仙欲死 are standard dictionary vocabulary. Their example sentences and notes were kept clinical and non-explicit.

## Review lines
- **CLUSTER REVIEW splits:** 呼之欲出, 必, 承认. 欲 needed the tiebreak.
- **SHORT GLOSS:** 升调 → "to promote". This is the rare "promote to a higher post" sense, so a learner may see it ahead of "rising tone".
- **Long definitions:** 性欲高潮 was retried; the adjudicator chose opus.
- **Example sentences:**
  - The drafts for 乐律, 必 and 欲 were rewritten so the headword does not appear only inside a compound.
  - The 欲 sentence was replaced with 人不能被【欲】所控制。
- **Seg-audit flags:** 后进, 大会, 才学.
- **Tagger compromise:** in the 律所 sentence, no candidate sense fit 一家, so "a school or group" was used as the least-wrong label.
- **BREAKDOWN SENSE REVIEW:** 13 words were noted. The main problems are missing candidate senses:
  - 乐 in 乐律: the yuè "music" reading is not offered. The breakdown shows "happy".
  - 欲 in 呼之欲出 / 欲仙欲死: the "about to / as if" auxiliary sense is not offered.
  - 承 in 承认: there is no "accept / bear" option.
  - 工 in 工矿: there is no "industry" option.
  - 底特律: the characters are a transliteration, so placeholder labels were used.
- **Breakdown-elaboration:** 15 notes were drafted and the validator accepted all 15. The 8 nulls are 升调, 升降, 工矿, 律所, 必然结果, 必要, 情欲 and 探矿. 底特律 got a "sound" note.

## Data-quality issues found (not fixed this round)
- **Classifier for 升调 is 个.** The classifier prompt discourages the generic 个, so this is a minor quality concern.
- **乐 has no yuè "music" cluster.** Every 乐-as-music word (乐律, 音乐, 乐器 …) will get the wrong breakdown sense until 乐 is re-clustered with that reading.
- **欲 has no "about to" auxiliary cluster.** This affects the idioms built on 欲 = "about to" (呼之欲出, 摇摇欲坠 …).
