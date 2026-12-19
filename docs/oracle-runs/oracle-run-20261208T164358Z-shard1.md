# Oracle run 20261208T164358Z — shard 1/4 (zh, NEW)

- **Scope:** `--new`, zh only, shard 1/4. Worker role NEW (no `--discoverable` refresh).
- **Backup:** `server/backups/det-20261208T161711Z-shard1-r1617d8.sql.gz` (the shared KEEP=1 may have pruned it since)
- **Batch (22):** 好评, 专家评价, 径, 径流, 暴利税, 有增无减, 激增, 生猪, 田径赛, 直径, 社评, 税制, 税官, 税收, 税负, 税关, 置评, 羊肠小径, 莱猪, 行不由径, 行人径, 评
- **Result:** 22/22 promoted (dry run 22 would promote; apply promoted 22; 0 not ready). Re-running the planner over the batch gives **0 prompts across 0 scripts**.
- **Drops/exclusions:**
  - 白皮猪 and 欧猪 dropped as slurs (§3c). Added to `shared/oracle-excluded-words.json` (uncommitted) and logged in `server/logs/oracle-concerns.md`.
  - 监禁 excluded (known breakdown-senses all-unclustered stall).
- **Usage at end:** weekly_all 45%; five_hour n/a.

## Verification (§5)
- Batch: 22 total, 22 discoverable, 22 oracle-stamped.
- 0 discoverable batch rows are missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, definitionClusters or difficulty.
- Corpus `discoverable AND difficulty NOT BETWEEN 1 AND 6` → 0.
- 0 validations rows on the batch, so no protected field was touched.
- Total zh discoverable: 44,981. This is a moving subset of the corpus.
- The planner prints `⚠ drift [breakdownSenseOrphan] — 9 row(s)` (corpus-wide). That is outside this NEW worker's scope and was left for the refresh worker's `--reconcile`.

## Notes for review
- **cluster-definitions (CLUSTER REVIEW):**
  - 径: the diameter sense is mostly bound; "straight/directly" are grouped together.
  - 有增无减: two senses that could merge.
  - 社评: cross-reference gloss.
  - 税官: split into taxman vs customs officer.
  - 税关: historical sense.
  - 置评: mostly heard in 不予置评.
  - 行不由径: the literal sense is split off.
  - 评: "criticize" is merged into "comment".
- **process-definitions (SHORT GLOSS REVIEW):** 有增无减 → "to get worse"; 行不由径 → "taking no shortcuts" (fits the 20-char cap).
- **long-definitions:** 羊肠小径 and 莱猪 were shortened to fit under the 200-char cap.
- **example-sentences:**
  - The 径 sentence "这个圆的径" was rejected and replaced with 这根水管的内径是多少毫米？
  - Seg-audit flags: 新政 (inside 新政策), 路上 (马路上), 假期 (放假期间), 就要 (就要交税).
  - 径's source definitions now include "diameter", which closes the previous round's flag.
- **breakdown-senses (nearest-fit):** 专家评价 价 = price/value; 径流 径 = path; 暴利税 暴 = sudden; 生猪 生 = life; 田径赛 径 = path; 社评 社 = organization; 税关 关 = mountain pass.
- **breakdown-elaboration:** 10 notes kept, 12 null.
  - The review rejected 有增无减 and 激增 (restates_definition); both were repaired to null.
  - 莱猪 = sound note; 行不由径 = origin note (Analects), shortened to the 100-char cap.
- **classifier:** 径 [条], 生猪 [头], 田径赛 [场], 社评 [篇], 税官 [个, 名], 税关 [座, 个], 羊肠小径 [条], 行人径 [条]. The rest are [].
