# Oracle run 20261208T053210Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The --discoverable scope was skipped (NEW-role worker).
- **Backup:** `server/backups/det-20261208T053210Z-shard2-4.sql.gz`
- **Batch (25):** 钟楼区, 钟表, 双输, 难分难舍, 雪鞋, 鞋带, 盐井, 点钟, 龙井区, 上菜秀, 不禁, 主序带, 人潮, 倒序, 候审, 候虫, 候选, 候鸟, 传习, 全球气候, 初潮, 口络, 古气候学, 喜不自禁, 严了眼儿
- **Content policy (§3c):** no drops. 初潮 (menarche) is clinical vocabulary, kept.
- **Result:** the planner converged at 0 prompts across 0 scripts. **25/25 promoted**, 0 not ready.

## Steps
These steps ran export → oracle answer → apply in planner order:
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions
- long-definitions
- longdef-citations
- example-sentences
- breakdown-senses
- breakdown-elaboration
- superposition-groups
- classifier, which the planner named on the re-run

superposition-groups had 0 prompts (all 47 characters were already current), and its apply stamped 25/25.

## Review items
- ⚠ **Malformed pronunciation `hoù`** (misplaced tone mark; should be `hòu`) on 候审, 候虫, 候选, 候鸟, 全球气候 and 古气候学. These were not hand-fixed (no hand UPDATEs to det); they need a pipeline or validator fix. Same class of defect as 逆来顺受 `shoù` in the 043219Z run, so it looks like a systematic `ou` tone-placement bug.
- 严了眼儿 is a dialectal (northern colloquial) word.
- **Example sentences:**
  - 候选 and 古气候学 were rewritten through the repair link ("1 repaired").
  - The seg-audit split these segments: 带大, 里人, 近海, 中的 (主序带), 后坐 (双输), 穿过 (雪鞋), 百年 (盐井), 多年 (难分难舍).
  - These proper nouns were split during segmentation: 常州, 四川自贡, 拉斯维加斯.
  - In the 上菜秀 sentence, the 拉/维/加 fragments of 拉斯维加斯 were tagged n with no sense. This raised NOSENSE warnings, which are non-fatal.
  - In the tagger, duplicated keys (一代 ×2, 辆 ×2) needed one token each.
- ⚠ **BREAKDOWN SENSE REVIEW:** 上菜秀, 候选, 全球气候, 严了眼儿, 钟楼区, 龙井区.
- **Classifiers:** 9 of 25 got one, the other 16 got [].
  - 上菜秀: 场
  - 人潮: 股
  - 候虫: 只
  - 候鸟: 只/群
  - 口络: 个
  - 钟表: 块/座
  - 雪鞋: 双/只
  - 鞋带: 根/条/副
  - 盐井: 口/眼
- **Breakdown-elaboration:**
  - Image notes (12): 上菜秀 (秀 = loan of English "show"), 不禁, 主序带, 人潮, 候虫, 候选, 候鸟, 初潮, 口络, 喜不自禁, 严了眼儿, 钟楼区.
  - The other 13 are null.
  - The validator accepted all 12 notes.

## Verification
- `discoverable_without_level` = 0.
- In the batch, all 25 rows are discoverable and have non-null POS, longDefinition, exampleSentences, frequencyScore, breakdown and difficulty.
- Reviewed-field guard: 0 hits.
- Breakdown orphans (corpus-wide) = 0.
- Usage at the end: weekly 33%. five_hour is null.
