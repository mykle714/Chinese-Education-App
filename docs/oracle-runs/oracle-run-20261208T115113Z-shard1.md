# Oracle run 2026-12-08T11:17Z → 11:51Z (shard 1/4, zh, NEW worker)

**Scope:** zh only. This was the NEW worker, so it ran `oracle-plan.js --new --shard=1/4`. The `--discoverable` scope was skipped as instructed. The round covered one batch of 24 words. 监禁 was left out of the batch because its components have no clusters, so the breakdown-senses step can never finish for it (see the memory note on the all-unclustered stall).

**Ended by:** §6c convergence. Re-running the planner on the batch's own word list returned 0 prompts across 0 scripts. This was a single round, as instructed.

**Backup:** `server/backups/det-20261208T111712Z-shard1-r1117d8.sql.gz`. To restore it: `gunzip -c <file> | psql`, following the `backup-det.sh` header.

## Words promoted (24 of 24)

| id | word | pronunciation | level |
|---|---|---|---|
| 2129 | 不休 | bù xiū | 6 |
| 3921 | 主席台 | zhǔ xí tái | 5 |
| 4645 | 事无巨细 | shì wú jù xì | 6 |
| 6313 | 代数结构 | dài shù jié goù ⚠ | 6 |
| 100153 | 认人 | rèn rén | 5 |
| 100157 | 认可 | rèn kě | 5 |
| 100161 | 认定 | rèn dìng | 5 |
| 100169 | 认清 | rèn qīng | 5 |
| 100177 | 认知战 | rèn zhī zhàn | 6 |
| 100181 | 认罪协商 | rèn zuì xié shāng | 6 |
| 100185 | 认亲 | rèn qīn | 6 |
| 100189 | 认识论 | rèn shi lùn | 6 |
| 100197 | 认鸡作凤 | rèn jī zuò fèng | 6 |
| 100445 | 说着玩 | shuō zhe wán | 4 |
| 106661 | 通俗 | tōng sú | 5 |
| 106665 | 通俗科学 | tōng sú kē xué | 6 |
| 106913 | 造岩矿物 | zào yán kuàng wù | 6 |
| 107389 | 运动定律 | yùn dòng dìng lǜ | 6 |
| 110217 | 金矿 | jīn kuàng | 5 |
| 112577 | 开矿 | kāi kuàng | 6 |
| 118249 | 风俗 | fēng sú | 5 |
| 118493 | 飞升 | fēi shēng | 6 |
| 122377 | 麦浪 | mài làng | 6 |
| 122793 | 黄铁矿 | huáng tiě kuàng | 6 |

**Corpus after the round:** 44,491 of 114,701 zh rows are discoverable.

## Per script

Every apply finished with Failed 0.

| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | All applicable rows updated. 不休's part of speech was corrected to verb. |
| cluster-definitions, long-definitions, longdef-citations | All rows updated. |
| example-sentences, with the seg-audit, tagger, validator and rewrite chains | All 24 rows. One 认亲 sentence was rejected as `translation_mismatch`: it used 回娘家, a bride returning to her own family, for the "visit new in-laws" sense. It was rewritten as 结婚以后，新郎第一次去女方家【认亲】。 The seg-audit flagged these glue errors: 管家, 书写, 得很, 想来, 家的, 真的, 人们, 的话 (twice), 不见了. |
| classifier | 24 rows updated, 9 of them with a classifier: 主席台 个; 代数结构 种/个; 认知战 场; 认识论 种; 造岩矿物 种; 运动定律 条; 金矿 座/个; 风俗 种; 黄铁矿 块. |
| breakdown-senses | 23 rows updated. Every listed character was assigned a sense. 飞升 needed no prompt. |
| breakdown-elaboration | 24 prompts. 12 answered no note. 12 drafts went to the validator: 10 were accepted, and 认定 and 认罪协商 were rejected as `restates_definition` and repaired to no note. |
| superposition-groups | 0 prompts. The apply still ran, and all 24 rows are complete. |

## Content samples

- **认识论 long definition:** "The branch of philosophy that studies knowledge itself. It asks what we can know, how we come to know it, and how we can tell true beliefs from false ones."
- **麦浪 long definition:** "The wave-like movement of a wheat field when the wind blows across it. It is a common image of a rich harvest in poems and songs."
- **风俗 long definition:** "The habits and traditions that people in a place or group have followed for generations, such as how they marry, hold funerals, or celebrate festivals."
- **认亲 example sentence:** 通过DNA检测，失散多年的兄弟俩终于认亲了。 Note that the sentence contains the non-Han token "DNA".
- **飞升 example sentence:** "This singer's popularity soared overnight." It is tagged with the sense "to rise / increase".
- **Breakdown notes:**
  - 认鸡作凤: “Take a chicken for a phoenix”: mistaking a barnyard bird for the most exalted one.
  - 飞升 (origin): “Fly up”: in Daoist lore, a perfected adept rises bodily into heaven as an immortal.
  - 代数结构: “Substitute-number structure”: algebra lets letters stand in for numbers; this is the framework built on them.

## For a human to double-check

- **代数结构 pronunciation:** it is stored as "jié goù", a typo for "gòu". This was not fixed because it is pre-existing source data.
- **认定 glosses:** two glosses are near-duplicates, "to firmly believe" and "to believe firmly".
- **通俗 clusters:** the glosses (common, everyday, average) miss the "popular, accessible" sense, which 通俗科学 relies on.
- **Low-confidence breakdown senses:**
  - 主 in 主席台 was given "owner / master" (the host who presides) rather than "main / primary".
  - 结 in 代数结构 was given "to tie / a knot".
  - 通 in 通俗 was given "to go through / connect".
- **HSK levels:** 说着玩 got HSK4; 主席台, 认人, 认可, 认定, 认清, 通俗, 金矿 and 风俗 got HSK5; the rest got HSK6.

## Verification (§5)

| Check | Result |
|---|---|
| Batch rows that are discoverable with part of speech, long definition, example sentences, frequency score, breakdown and difficulty filled | 24 of 24, none missing |
| Approved or flagged validations on rows whose example sentences were written after 11:17Z | 0 |
| Discoverable rows without a 1–6 difficulty | 0 |
| Rows with an orphaned breakdown sense, corpus-wide | 0 |

## Budget and policy

- **Budget:** weekly_all was 39% at the start and 39% at the end (it resets 2026-12-14). The five-hour window was not open. No override was in place.
- **Content-policy drops (§3c):** none.
