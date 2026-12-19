# Oracle run 20261209T173221Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh belongs to another worker and was skipped.
- **Backup:** `server/backups/det-20261209T173221Z-shard2-20261209T173221Z.sql.gz`. It has **already been pruned** by shard 1's 18:17Z backup, because KEEP=1 is shared across shards. The only surviving dump is `det-20261209T181708Z-shard1-4-new.sql.gz`, which was taken after this batch was promoted.
- **Batch (25):** 朱厚照, 李隆基, 果实累累, 毛腿沙鸡, 河童, 深情厚意, 汉他病毒, 无精打采, 玉普西隆, 皮带扣, 积累毒性, 积金累玉, 童便, 童婚, 童床, 童玩, 笔触, 管他, 累加总数, 累犯, 经年累月, 维他命, 罪行累累, 腿玩年, 腿号
- **§3c drops:** none. 腿玩年 ("sexy legs" slang) is mildly suggestive but not explicit, so it was kept.
- **Result:** 25/25 promoted. The planner re-run over the batch reports **0 prompts across 0 scripts**.

## Steps run (planner order)
1. hsk-level, then frequency-score
2. cluster-definitions. ⚠ CLUSTER REVIEW / SHORT GLOSS lines were printed for 果实累累, 积金累玉, 笔触, 管他, 累犯.
3. long-definitions. The validator rejected 汉他病毒 and 童玩 (elaborates_regional). Their rewrites won at the adjudicator.
4. longdef-citations (0 to do)
5. example-sentences (review → seg-audit → tagger links)
   - One 累犯 sentence ("他出狱后又累犯", redundant) was rejected and rewritten to "他三年内两次偷东西，构成了【累犯】，所以被判得更重。"
   - In that sentence, seg-audit flagged 年内 and 成了. It was re-segmented as 三|年|内 and 构成|了.
6. classifier. 10 of 25 got a measure word:
   - 毛腿沙鸡 只
   - 河童 只/个
   - 汉他病毒 种
   - 玉普西隆 个
   - 皮带扣 个
   - 童床 张
   - 童玩 件/个
   - 累犯 个/名
   - 维他命 种/颗
   - 腿号 个
7. breakdown-senses. 24 prompts, all written. 童婚 needed no prompt, and the planner shows no residue.
8. breakdown-elaboration. 13 notes and 12 nulls.
   - **Notes:** 果实累累, 毛腿沙鸡, 河童, 深情厚意, 汉他病毒 (sound), 无精打采, 玉普西隆 (sound), 积金累玉, 笔触, 管他, 累犯, 经年累月, 维他命 (sound), 罪行累累, 腿玩年, 腿号.
   - **Review:** 无精打采's first draft was rejected (sense_correction, wrong_literal_translation). Its repair was accepted.
9. superposition-groups (0 prompts; applied to stamp)

## Verification (§5)

| Check | Result |
|---|---|
| Batch rows incomplete / discoverable | **0 / 25** |
| Validated rows overwritten since run start | **0** |
| Discoverable rows without a level | **0** |
| Orphaned breakdown senses (corpus-wide) | **0** |
| zh discoverable rows | **47,410** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 74% (73.2 precise), resets 2026-12-14T01:00Z |

## Review items

### Data defects
- **Malformed -ou tone marks:** 朱厚照 / 深情厚意 ("hoù") and 皮带扣 ("koù"). This is the same recurring defect.
- **李隆基** shows "lōng". It should be lóng.

### Cluster review
⚠ CLUSTER REVIEW / SHORT GLOSS lines were printed for these 5 words: 果实累累, 积金累玉, 笔触, 管他, 累犯.

### Breakdown senses
Review notes were left on characters that are only there for sound or as part of a name. Their nearest labels stand in:
- 朱, 照 and 基 in personal names
- 汉 and 他 in 汉他病毒
- 西 in 玉普西隆
- 他 and 命 in 维他命

Nearest-label picks were also used for:
- 采 in 无精打采 ("vigour")
- 便 in 童便 (a noun meaning urine)
- 玩 in 腿玩年

### Example sentences
- Seg-audit splits applied:
  - Sentence 0: 十位, 希腊字母, 表里, 个人, 多年, 上都
  - Sentence 1: 在内, 进水, 家用
  - The 累犯 repair: 年内, 成了
- In the 毛腿沙鸡 sentence, the re-segmentation is 在|内|蒙古. 内 is tagged as an adjective, and 蒙古 is left as its own noun. That is acceptable, but 内蒙古 is not a single segment.

### Process
- The apply summary prints "Failed: N" on every mid-chain link, because each row captures its next prompt. Only the final link reports "Updated".
