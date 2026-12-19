# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r1647

**Batch (25; 24 promoted):** 扣扣, 供物, 供称, 供花, 供认, 供电, 供体, 修理厂, 修造厂, 兵工厂, 出厂价, 出访, 别苗头, 利益冲突, 到访, 友邦保险, 反问句, 古尔邦节, 句型, 句式, 句群, 句首, 唐突, 向往, 国事访问

**Backup:** `server/backups/det-20261209T154709Z-shard3-r1647.sql.gz`. Another shard's KEEP=1 backup may have pruned this file. To restore, use the newest `det-*` file.

**Concerns check:** none. Nothing was dropped and nothing was added to `oracle-excluded-words.json`.

**Scripts run (oracle export/apply), in planner order:**
- Upstream steps, then cluster-definitions (25).
  - The cluster review flagged 别苗头 and 句群.
- long-definitions: 25 updated.
  - 供物, 反问句 and 古尔邦节 were shortened after the length assert.
- longdef-citations: no work.
- example-sentences: converged (22 + 1 + 1 across chain links). The rewrite of 到访 #0 was accepted.
  - Seg-audit splits:
    - 的话 (打断了老人的话)
    - 三国 (欧洲三国 = "three countries"; this corrected my own earlier [] answer)
    - 人们 (工人们)
    - 字句 (把字句)
    - 现在 (出现在)
    - 才能 (才能放 → 才 + 能)
    - 坏了
- classifier: 12 rows with a classifier and 6 with none.
- breakdown-senses: 22 updated. 扣扣 is skipped (see below).
- breakdown-elaboration: converged.
  - Image notes: 供称, 供认, 供体, 修造厂, 兵工厂, 出厂价, 出访, 别苗头, 反问句, 唐突, 向往
  - Sound note: 古尔邦节
  - No note: 供物, 供花, 供电, 修理厂, 利益冲突, 到访, 句型, 句式, 句群, 国事访问, 句首, 友邦保险
  - Validator rejections:
    - 句首: restates the definition, so nulled.
    - 友邦保险: unsupported story about the company name, so nulled.
    - 供称 and 唐突: sense correction, so rewritten.
    - 别苗头: invented "sprouts" image, so rewritten as "Compare prospects".
- superposition-groups: 4 prompts (突, 苗, 访, 邦). 24 of 24 rows are complete.

**Convergence:** the planner over the batch (`--shard=3/4`) left only `backfill-breakdown-senses --words=扣扣`. This is the known all-unclustered stall: its components have no clusters, so the row is never stamped. It was not looped on. Promotion: "Considered: 25 | Promoted: 24 | Not ready: 1 (扣扣)".

**Verification:** 24 of 24 promoted rows have non-null longDefinition, exampleSentences and definitionClusters. weekly_all was 72% at the end. Corpus discoverable count: 47238 (a moving subset).

**For human review:**
- Breakdown gloss defects in the data:
  - 供 is glossed "(bound form) offerings" even in gōng words (供电, 供体).
  - 厂 is glossed as the "cliff" radical instead of "factory" (修理厂, 修造厂, 兵工厂, 出厂价).
- ⚠ BREAKDOWN SENSE REVIEW:
  - 别 in 别苗头
  - 反 in 反问句
  - 尔 in 古尔邦节 (transliteration)
  - 唐 in 唐突 (meaning "rash"; no candidate fits)
- Cluster gap: 签 has no "to sign" cluster, so the sense was omitted in one est tagger answer.
- 扣扣: undiscoverable until its component characters get clusters.
