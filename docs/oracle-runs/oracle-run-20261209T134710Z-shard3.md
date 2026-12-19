# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r1347

**Batch (25; 24 promoted):** 扣扣, 童花头, 童话, 累及, 累心, 累积, 累进, 经闭, 紧闭, 罗圈腿, 脸厚, 兴隆, 解扣, 触动, 触手, 触控笔, 触景伤情, 触法, 触发引信, 触目惊心, 触角, 贝斯吉他, 跑腿儿, 采声, 扣眼

**Backup:** `server/backups/det-20261209T134710Z-shard3-r1347.sql.gz`. Another shard's KEEP=1 backup has **already pruned** this file. To restore, use the newest `det-*` file in `server/backups/`: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

**Scripts run (oracle export/apply), in planner order:**
- Every manifest step for the batch, through cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration and superposition-groups.
- cluster-definitions: Updated 25.
  - Sense splits: 解扣 has "to unbutton" (3) and "to resolve a dispute" (2). 触动 has "to move emotionally" (4), "to touch" (3) and "to stir up" (3).
  - 触动's scoring needed a tied-group ranker answer.
- long-definitions: Updated 25.
  - 童话 and 跑腿儿 were trimmed to stay under 200 characters.
  - 兴隆 originally cited 生意兴隆, which contains the headword. It was replaced.
  - I rejected my own drafts for 触法 (comments_on_register) and 采声 (elaborates_regional). The adjudicator picked the revised (opus) versions.
- longdef-citations: no prompts. Apply reported "Nothing to translate" for all 25, with 0 errors.
- example-sentences: 72 sentences, all accepted by the reviewer. Final apply: Updated 24.
  - Seg-audit flagged three mis-splits in sentence 3: 不觉|得 (累心), 所|有的 (紧闭) and 吃|完了 (脸厚).
- classifier: 童话 [个,篇,部], 罗圈腿 [双], 触手 [条,根], 触控笔 [支,根], 触角 [根,对], 贝斯吉他 [把], 采声 [阵], 童花头/触发引信/扣眼 [个]. Every other row got [].
- breakdown-senses: Updated 23. 扣扣 stalls as expected (扣 has no clusters). Review notes:
  - 花 in 童花头 is figurative.
  - 罗 in 罗圈腿 means a sieve frame.
  - 信 and 引 in 触发引信 mean a fuse.
  - 贝, 吉 and 他 in 贝斯吉他 are transliteration placeholders.
  - 采 in 采声 stands for 彩.
- breakdown-elaboration: 16 notes and 8 nulls. 贝斯吉他 is a "sound" note.
  - The validator rejected 扣眼 ("Fasten hole") as restates_definition. The repair, "Button eye", was accepted.
- superposition-groups: 0 prompts. All 45 characters were already current; apply reported 24 of 24 complete.

**Convergence:** the planner over the batch (`--shard=3/4`) left a residue of 1 prompt: backfill-breakdown-senses for 扣扣, the known all-unclustered stall. Promotion: "Considered: 25 | Promoted: 24 | Already discoverable: 0 | Not ready: 1".

**Verification:**
- validations touched: 0.
- discoverable_without_level: 0.
- Null enrichment fields in the batch: 0.
- Orphan drift: 0.
- weekly_all was 69% at the end.
- Corpus discoverable count: 47042. This is a moving subset.

**For human review:**
- ⚠ CLUSTER REVIEW 罗圈腿: the source glosses are adjectival ("bow-legged"), but the word is a noun.
- ⚠ CLUSTER REVIEW 触动: "to stir up" overlaps the emotional sense. The two were kept separate.
- ⚠ CLUSTER REVIEW 触景伤情: the source gloss "mixed feelings" is loose.
- 触控笔 sentence 3: 有了 was left as one segment. Neither of its candidate senses ("I've got it!" / "to be pregnant") fits, so it was tagged with no sense.
- 扣扣 stays non-discoverable until 扣 gets definition clusters.
