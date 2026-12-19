# Oracle run 20261208T043219Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The --discoverable scope was skipped (NEW-role worker).
- **Backup:** `server/backups/det-20261208T043219Z-20261208T043219Z-shard2-new.sql.gz`
- **Batch (25):** 轻狂, 输入法, 输出品, 输家, 输水管, 输液, 输精管, 输送, 输电, 逆来顺受, 逆反, 逆向工程, 逆境, 逆定理, 逆流而上, 逆产, 逆行, 逆运, 通敌, 运动鞋, 运输网, 金钟, 钱钟书, 钟爱, 钟室
- **Content policy (§3c):** no drops. 输精管 (vas deferens) is clinical vocabulary, kept.
- **Result:** the planner converged at 0 prompts across 0 scripts. **25/25 promoted**, 0 not ready.

## Steps
All manifest steps ran export → oracle answer → apply in planner order: clusters, long definitions, citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration. superposition-groups had 0 prompts (all 42 characters were already current), and its apply stamped 25/25.

## Review items
- ⚠ **Malformed pronunciation:** 逆来顺受 is stored as `nì lái shùn shoù` (misplaced tone mark; should be `shòu`). Not hand-fixed (no hand UPDATEs to det); needs a pipeline or validator fix.
- ⚠ **SHORT GLOSS REVIEW:** 输家, 逆定理, 通敌, 钱钟书, 钟室.
- ⚠ **CLUSTER REVIEW:** 逆反 (keeps the cryptic cedict gloss "ob-"), 逆流而上.
- **Multi-cluster words:** 逆反, 逆产 (breech delivery / traitor's property).
- **Example sentences:** the seg-audit flagged 上装 (电脑上装了), 都会 (鱼都会逆流而上), 有人 (没有人相信), 我去 (我去陪她), 个人 (这个人为什么). The tagger ran in three links plus one retry link for 逆反.
- **Classifiers:** 8 of 25 got one, the other 17 got [].
  - 输入法, 输出品: 种
  - 输家: 个
  - 输水管, 输精管: 根/条
  - 运动鞋: 双/只
  - 逆定理: 条/个
  - 钟室: 间
- ⚠ **BREAKDOWN SENSE REVIEW:** 逆产, 通敌, 金钟, 钱钟书, 钟爱. In 钟爱 and 钱钟书 the character 钟 only has a "bell" cluster, but here it means "to concentrate (feelings)" (the traditional 鍾). 钟 needs a cluster for that sense.
- **Breakdown-elaboration:**
  - Image notes (7): 轻狂, 逆来顺受, 逆反, 逆流而上, 逆产, 通敌, 钟爱.
  - Origin note: 钱钟书 (named 钟书 after grabbing a book at his first-birthday 抓周 ceremony).
  - The other 17 are null.
  - The validator accepted all 8 notes.

## Verification
- `discoverable_without_level` = 0.
- In the batch, all 25 rows are discoverable and have non-null POS, longDefinition, exampleSentences, frequencyScore, breakdown and difficulty.
- Reviewed-field guard: 0 hits.
- Breakdown orphans (corpus-wide) = 0.
- Usage at the end: weekly_all 32% (31.1%). five_hour is null.
