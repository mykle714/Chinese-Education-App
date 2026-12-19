# Oracle run 20261208T074359Z (shard 1/4, zh, NEW)

**Scope:** `--new --shard=1/4`, zh only. The batch had 24 words: 选秀节目, 钢刀, 钢条, 钢制, 钢铁工业, 防潮, 陈规旧习, 电视秀, 青秀区, 题序, 风习, 黑潮, 七情六欲, 不必, 不落俗套, 世俗, 主旋律, 交换律, 低俗之风, 低头认罪, 俗世, 俗名, 俗气, 俗话说. 监禁 was excluded because of its known all-unclustered breakdown-senses stall.

**Backup:** `server/backups/det-20261208T071714Z-shard1-r0717d8.sql.gz`. A later shard's backup may prune it, because KEEP=1 is shared across shards.

**Scripts run (oracle export/apply):**
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech
- word-forms, hsk-level, frequency-score, cluster-definitions
- long-definitions, longdef-citations
- example-sentences: 72 sentences across 24 words, all tagged.
  - The segment audit stored 13 exception tokens on 13 of the 72 sentences. The split tokens included 得很 (three times), 做自己, 种花, 人们, 分钱, 小的, 中的, 有人, 不觉, 手拿 and 到手.
  - 答题卡 was segmented as 答/题/卡, and 金光闪闪 as 金/光/闪闪. 冲向 was left unsplit.
- breakdown-senses: 21 updated, 0 failed.
- breakdown-elaboration: 9 notes kept and 15 null.
  - 低俗之风: the validator rejected the note because its literal translation skipped 之. It was repaired to no note, because with 风 read as "style" the literal is just the definition.
- superposition-groups: 1 prompt, for the character 欲 (groups 八 / 人 / 口 / ⺈ / 人). All 24 of 24 are complete.
- classifier: the first convergence re-plan found this step newly applicable (nounPos). 5 words got a classifier and 19 got `[]`.
  - 俗名: 个
  - 选秀节目: 档/个
  - 钢刀: 把
  - 钢条: 根/条
  - 电视秀: 档/个

**Convergence:** the planner over the batch (`--shard=1/4`) returned 0 prompts across 0 scripts. Promote: 24/24, with 0 not ready.

**Verification (§5):**

| Check | Result |
|---|---|
| Rows in the batch missing an enrichment column | 0 |
| Validations touched | 0 |
| Discoverable rows without a 1–6 difficulty | 0 |
| Rows with an orphaned breakdown sense (corpus-wide) | 0 (1 at the previous round) |

**Budget:** weekly_all was 35% at the end of the round.

**Content policy:** no words were dropped.

**Notes for review:**
- 俗话说 is tagged as a verb, so its word-forms are odd phrase forms.
- 防潮 is tagged both verb and adjective, but its word-forms give only the adjective.
- The clusterer logged CLUSTER REVIEW notes for 不必, 世俗, 钢刀 and 题序.
- 主旋律, 俗名, 防潮 and 题序 have several clusters each. In 防潮, "to guard against tides" was rejected at 22 characters.
- These breakdown-senses assignments carry reviewNotes because the chosen sense is only the closest candidate:
  - 不落俗套: 套 = "to copy a model"
  - 主旋律: 旋 = "to revolve / spin"
  - 交换律: 交 = "to hand over / pay"
  - 俗气: 气 = "air / gas"
  - 选秀节目: 节 = "classifier for segments"
- 秀 still has no "show" sense. The 电视秀 note explains it as a sound loan of English "show". The 选秀节目 note uses 秀 in its "outstanding person" sense (as in 新秀).
- Sample notes:
  - 主旋律: “Main melody”: the leading tune of a piece, extended to the dominant theme of an era or an official message.
  - 黑潮: “Black tide”: the Kuroshio current's water looks unusually dark blue.
