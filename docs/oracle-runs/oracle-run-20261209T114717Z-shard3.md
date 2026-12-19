# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r1147

**Batch (25; 24 promoted):** 闪闪, 多累, 多点触控, 大长腿, 女童, 安非他明, 宽免, 小腿, 尼采, 布隆伯格, 得天独厚, 应付自如, 成千累万, 托付, 扣住, 扣问, 扣带回, 扣扣, 扣杀, 扣发, 拖后腿, 拖累症, 采, 采取, 采景

**Backup:** `server/backups/det-20261209T114717Z-shard3-4-new.sql.gz`. This file has **already been pruned** by another shard's KEEP=1 backup, so no file from this round can be restored. The nearest surviving dump is the newest `det-*` file in `server/backups/`. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

**Scripts run (oracle export/apply), in order:**
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech
- word-forms, hsk-level, frequency-score
- cluster-definitions: CLUSTER REVIEW flag on 扣问.
- long-definitions: the reviewer rejected 女童, and the adjudicator chose the opus draft.
- longdef-citations: stamped.
- example-sentences: all words written.
  - 扣扣's gloss was set to "QQ messenger".
  - The 采 compound sentence was replaced.
  - 采景 sentence 0 was rewritten to 导演带着团队去山里采景 because the seg-audit split 云南 into 云 + 南. The stale tagger prompt for it was not answered.
  - The reviewer rejected 采景 sentence 2 ("采景了三天"). The rewrite 导演带着摄影师去海边采景 was accepted.
- classifier: 24 rows, 3 with a classifier.
- breakdown-senses: 22 updated, 1 skipped (扣扣). Review notes cover:
  - the transliterations 安非他明, 尼采 (采) and 布隆伯格
  - 多累
  - 应付自如 (付 and 如)
  - 成千累万 (成)
  - 扣带回 (回 = gyrus)
  - 拖累症
  - 闪闪, tagged "a flash of light"
- breakdown-elaboration: 23 drafts.
  - Null: 大长腿, 女童, 托付 and 采取, plus 采景, whose note the validator rejected as restates_definition and which was then nulled.
  - Sound notes: 安非他明, 尼采, 布隆伯格 and 扣扣.
  - 扣问's note was rejected for sense_correction. Its rewrite ("knock ask", picturing asking as knocking at someone's door for an answer) was accepted.
  - The validator accepted all the other notes.
- superposition-groups: 2 characters, 童 and 采. Apply stamped 24 of 24 rows.

**Convergence:** the planner over the batch (`--shard=3/4`) left 1 prompt: breakdown-senses for 扣扣. This is the known all-unclustered stall: its component 扣 has no clusters, so the script always skips the word. An export confirmed "Skipped 1" with 0 prompts, so the round is treated as converged. Promotion: the dry run found 24 ready and 1 not ready (扣扣, id 44655, blocked on backfill-breakdown-senses), then `--apply` promoted 24.

**Verification:**
- All 24 promoted rows are discoverable with no null enrichment fields.
- 0 validations entries since the round started (11:47Z).
- 0 discoverable zh rows are missing a level.
- The drift probes found 0 rows with an orphaned sense.
- Corpus discoverable is 46871, up from 46773. The count includes other shards' promotions and covers a moving subset.
- weekly_all was 67% at the end (resets 2026-12-14).

**Levels, frequency and classifier** (word id · difficulty · freq · clf):
- 多累 27287·5·2
- 多点触控 27351·5·2
- 大长腿 28339·4·3·双条
- 女童 29735·4·3·个名
- 安非他明 31947·6·2
- 宽免 33391·6·2
- 小腿 34471·4·4·条
- 尼采 34919·6·3
- 布隆伯格 36903·6·2
- 得天独厚 39927·5·3
- 应付自如 43031·5·3
- 成千累万 43415·6·2
- 托付 44575·5·3
- 扣住 44643·5·3
- 扣问 44647·6·2
- 扣带回 44651·6·1
- 扣扣 44655·4·3 (not promoted)
- 扣杀 44659·5·3
- 扣发 44663·5·2
- 拖后腿 45995·5·4
- 拖累症 46019·6·2
- 采 47367·4·3
- 采取 47371·4·4
- 采景 47379·6·2
- 闪闪 112319·5·3

**Sample long definitions:**
- 得天独厚: "Describes a place or person with natural advantages that others lack, like rich soil, a great location or a rare talent. The gifts come from nature or luck, not hard work."
- 拖后腿: "To slow down or get in the way of someone or a group trying to move ahead. It often means being the weak link that drags others down."

**For human review:**
- 扣扣 is still unpromoted. It will stay that way until 扣 gets clusters or the stall is fixed in the script.
- Check 扣问's clusters; the clusterer raised a CLUSTER REVIEW flag on it.
- Pinyin tone-mark placement is wrong on some rows: "koù" and "hoù" have the mark on the o, where it belongs on the u ("kòu", "hòu"). This bug predates this round.
- The segmenter has a gap for 云南: the seg-audit split it into 云 + 南.
- 采景's sentences 0 and 2 are near-duplicates (the director takes the team to the mountains, or the photographer to the seaside, to scout locations).
- 老 in 老民歌 was tagged "old (of people)" because no better sense exists.
- No content was dropped.
