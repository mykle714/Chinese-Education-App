# Oracle run — shard 3/4 (zh, --new), 2026-12-08 (sixth round)

**Batch (23, all promoted):** 欲求, 欲绝, 民俗学, 求知欲, 流浪, 流浪者, 浪, 浪子回头, 浪船, 浮力定律, 为所欲为, 玩儿花招, 玩味, 玩火, 玩者, 玩转, 相认, 破浪, 磁铁矿, 矿场, 矿床, 矿油精, 矿灯

**Backup:** `server/backups/det-20261208T084716Z-20261208T084714Z-shard3-4.sql.gz` (restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`)

**Scripts run (oracle export/apply):** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions (1 tiebreak), long-definitions, longdef-citations (0 prompts by design), example-sentences (23 written), classifier (23: 10 with a classifier), breakdown-senses (22), breakdown-elaboration (22 drafts: 9 notes, 13 null), superposition-groups (0 prompts, applied).

**Convergence:** the planner over the batch (`--shard=3/4`) returned 0 prompts across 0 scripts. Promote: the dry run found 23/23 ready, then `--apply` promoted 23/23 with 0 not ready.

**Levels / frequency / classifier (id · difficulty · freq · clf):** 欲求 59543·6·2; 欲绝 59547·6·2; 民俗学 61295·6·2; 求知欲 62159·5·3; 流浪 64403·5·4; 流浪者 64407·5·3·个名; 浪 64547·4·4·个层道; 浪子回头 64551·6·3; 浪船 64559·6·2·艘只; 浮力定律 64583·6·2·条; 为所欲为 68791·6·3; 玩儿花招 72439·6·3; 玩味 72443·6·2; 玩火 72459·5·3; 玩者 72467·5·2·个名位; 玩转 72475·5·4; 相认 77335·6·3; 破浪 78775·6·2; 磁铁矿 79291·6·1·块; 矿场 79495·6·2·个座; 矿床 79499·6·2·个处; 矿油精 79503·6·1·瓶桶; 矿灯 79507·6·2·盏个.

**Verification (§5):**
- validations touched since run start: 0.
- Discoverable rows without a 1–6 difficulty: 0.
- Batch rows with a null required field: 0.
- Corpus-wide orphaned breakdown senses: 0.
- Corpus discoverable: 44,246. This is a moving subset.

**Usage:** weekly_all 36% at start → 37% at end (resets 2026-12-14T01:00Z). Not parked, no resume note.

**Content:** 2 content drops (欲女, 狗玩儿的), per §3c. No other slur or explicit-sexual content.

## Review lines
- **CLUSTER REVIEW:**
  - 流浪: the verb was split from the adjective.
  - 浪: "to stroll" was kept separate from "unrestrained".
  - 相认: "to identify" was kept with "to recognize".
- **Example sentences:** 1 flagged and repaired. The 欲求 verb sentence was replaced with 他生活简单，对物质没有太多【欲求】。
- **BREAKDOWN SENSE REVIEW:**
  - 浪子回头: 回 was tagged "to turn around / revolve", and 子 was tagged "noun suffix" (in 浪子 it could also be read as "son").
  - 玩转: no 转 candidate fits the figurative "master" sense, so "to turn / change direction" was used.
  - 玩儿花招: 花 was tagged "patterned, ornate".
- **Breakdown-elaboration:** the validator rejected 3 drafts:
  - 为所欲为 (restates_definition) → null.
  - 玩转 (invented_imagery) → null.
  - 矿床 (invented_imagery) → repaired to “Ore bed”: ore lying in a flat layer underground, a bed in the rock. The repair was accepted.

## Data-quality issues found (not fixed this round)
- **欲 has no "about to" auxiliary cluster** (recurring). In 欲绝, 欲 shows "desire" while the true in-word sense is "about to". The elaboration note uses the correct sense silently.
