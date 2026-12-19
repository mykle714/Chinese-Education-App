# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r1047

**Batch (24, all promoted):** 他杀, 他者性, 付之度外, 付印, 付现, 克隆, 免去职务, 免得, 免提, 免礼, 免谈, 利他, 利他行为, 则步隆, 卡他, 卡扣, 厚底鞋, 厚爱, 厚死薄生, 厚礼, 厚道, 吉隆县, 基隆市, 外小腿

**Backup:** `server/backups/det-20261209T104720Z-shard3-4-new-r1047.sql.gz`. Another shard's KEEP=1 backup may since have pruned it. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

**Scripts run (oracle export/apply), in order:**
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech
- word-forms, hsk-level, frequency-score
- cluster-definitions: 24 rows. CLUSTER REVIEW flags: 克隆 (the figurative "copy" sense is grouped with "clone"), 卡扣 (qiǎ reading; clip and buckle are one sense), 厚死薄生 (the literal and figurative senses are kept together).
- long-definitions: 24 rows. Seven went through reviewer → retry → adjudicator for comments_on_register: 他者性, 免去职务, 免得, 利他, 卡他, 厚爱, 厚死薄生.
- longdef-citations: stamped; there was nothing to translate.
- example-sentences: 24 words written, 3 sentences each. The reviewer rejected two drafts as unnatural, 克隆 ("是一个克隆") and 免去职务; both rewrites were accepted. Three tagger answers carry no sense: 书 ×2 and 盖子.
- classifier: 24 rows, 5 with a classifier.
- breakdown-senses: 24 rows. Review notes cover the transliterations (克隆, 则步隆, 卡他, 吉隆县, 基隆市), plus 付现's 现 (= 现金, which has no cash candidate) and 免得's bound 得.
- breakdown-elaboration: 24 drafts. 18 got a note and 6 were null; the validator accepted all 18. The sound notes are 克隆, 则步隆, 卡他 and 吉隆县. 基隆市 got an origin note about its 1875 rename from "chicken cage" (鸡笼).
- superposition-groups: 2 characters, 厚 and 隆.

**Convergence:** the planner over the batch (`--shard=3/4`) returned 0 prompts across 0 scripts. Promotion: the dry run found 24/24 ready, then `--apply` promoted 24/24, with 0 not ready.

**Verification:** 0 discoverable zh rows are missing a level. 0 batch rows carry a validations entry, so no validated field moved. Drift probes reported nothing in-batch. Corpus discoverable is 46773, up from 46675; the count includes other shards' promotions and covers a moving subset. weekly_all was 66% at the end.

**Levels, frequency and classifier** (word id · difficulty · freq · clf):
- 他杀 6167·6·3
- 他者性 6171·6·1
- 付之度外 6191·6·2
- 付印 6195·6·2
- 付现 6203·5·3
- 克隆 10807·5·3·个
- 免去职务 10827·6·2
- 免得 10831·5·4
- 免提 10835·5·3
- 免礼 10847·6·2
- 免谈 10851·5·4
- 利他 13947·6·2
- 利他行为 13951·6·2·种
- 则步隆 14263·6·1
- 卡他 17307·6·1
- 卡扣 17351·6·3·个
- 厚底鞋 17743·5·3·双只
- 厚爱 17747·6·3
- 厚死薄生 17751·6·1
- 厚礼 17755·5·3·份
- 厚道 17763·5·4
- 吉隆县 19835·6·2
- 基隆市 25763·6·3
- 外小腿 26959·6·2

**Sample long definitions:**
- 基隆市: "A port city at the northern tip of Taiwan, next to Taipei. It is known for its harbor, rainy weather and busy night market."
- 免得: "Introduces something you want to avoid, so you do the first thing to prevent it. You might bring an umbrella so you will not get wet."

**For human review:**
- 卡扣 is stored with the reading qiǎ koù. Check that it was not meant to be kǎ.
- 外小腿's cedict gloss is "shin", but the word names the outer side of the lower leg.
- A sentence-1 seg-audit flagged 除了 (split as 排除 + 了), 中的 and 美的.
