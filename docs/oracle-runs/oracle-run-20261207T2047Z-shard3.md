# Oracle run 2026-12-07T20:47Z (shard 3/4, worker NEW, zh)

- **Backup:** `server/backups/det-20261207T204712Z-20261207T2047Z-shard3-new.sql.gz`
- **Batch (25, all promoted):** 餐前酒, 餐车, 龙湾区, 三瓦两舍, 上钟, 上鞋, 井口, 井然, 井号, 传输服务, 传输设备, 内宾, 化敌为友, 印度斯坦, 取舍, 可压缩, 吊钟花, 哈希, 回墨印, 国子监, 国宾, 坐井观天, 坦白, 墨守成规, 墨斗
- **Convergence:** planner over the batch → 0 prompts across 0 scripts. Promote: 25 promoted, 0 not ready.
- **Drops:** none.

## Review flags
- `⚠ CLUSTER REVIEW 坐井观天 (id=25147)`: the literal gloss is kept in the same cluster as the figurative sense (one idiom). It could arguably be split.
- `⚠ CLUSTER REVIEW 坦白 (id=25255)`: the verb "to confess" is split from the adjective "honest/candid". The two are close and could be merged.
- No `SENSE SPLIT` / `SENSE RENAMED` lines.

## Example sentences
- Seg-audit splits: 他用 (他 | 用), 人们 (工人 / 们), 放不下 (放 / 不 / 下去).
- Rejected by review and rewritten:
  - 上鞋 → 你会上鞋吗？
  - 井然 → 会议安排得井然有序，大家都很满意。

## Breakdown senses — notes
- 印度斯坦 and 哈希 are phonetic transliterations. Their characters got the nearest cluster.
- 墨斗: 斗 is read dǒu, "dipper", here. That sense is missing from 斗's clusters, so it was assigned "to fit together". 斗 needs to be clustered again.
- Other judgement calls: 上钟, 上鞋, 井号, 传输服务 (服), 墨守成规 (成). No character was omitted.

## Breakdown elaboration
- Origin: 三瓦两舍, 坐井观天, 墨守成规 (Mozi).
- Sound: 印度斯坦, 哈希.
- No note: 12 words.
- The other 8 got image notes. All 13 non-null notes were accepted on review.
- 上钟 was trimmed to the 100-character cap.

## Superposition
- Groupings authored for 坦, 墨 and 缩.
- 坦's base stroke (旦's 一) is a forced single-stroke tile.

## §5 verification
- Validations touched: 0
- discoverable_without_level: 0
- Breakdown sense orphans (corpus): 0
- Null enrichment columns among the promoted rows: 0
- Corpus zh discoverable: 43,054. This is a moving subset while the backfill continues.
- weekly_all: 19% → 20%
