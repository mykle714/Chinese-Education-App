# Oracle run 2026-12-07T21:47Z (shard 3/4, worker NEW, zh)

- **Backup:** `server/backups/det-20261207T214717Z-20261207T2147Z-shard3-new.sql.gz`
- **Batch (25, all promoted):** 墨江县, 墨粉, 墨西哥城, 墨西拿, 墨镜, 压缩包, 大有希望, 定时钟, 对敌者, 尼希米记, 巴勒斯坦, 希拉里, 希神, 几希, 座上宾, 情敌, 爱丽舍宫, 打井, 舍, 舍命, 舍身, 收缩压, 敌人, 敌对性, 敌探
- **Convergence:** planner over the batch → 0 prompts across 0 scripts. Promote: 25 promoted, 0 not ready.
- **Drops:** none.

## Review flags
- `⚠ CLUSTER REVIEW`: 定时钟, 几希, 舍.
- `⚠ SHORT GLOSS REVIEW`: 舍.
- `SENSE RENAMED` 舍: 4 labels were renamed. The clusterer carried 7 breakdown-sense rows forward to the new labels. There were no `SENSE SPLIT` lines.
- 舍 long definition: the first draft was rejected by its own review, and the adjudicator picked the opus draft.

## Possible bugs
- **`DIACRITIC_MAP` has no uppercase diacritic vowels.** 爱丽舍宫's capitalised pinyin exposed this. Proper nouns that start with an accented vowel may be normalised wrongly.
- **墨江县's example sentence splits 云南 into 云 / 南.** The seg-audit cannot repair this split.

## Example sentences
- Segmentation exceptions stored: 弄到手, 的话.
- Opus repairs ran. The final pass reported Flagged 1, Repaired 1.
- Rejected by review and rewritten:
  - 舍: a duplicate sentence.
  - 舍身: a sentence ending in a bare 了.
- 舍 has 5 sentences, covering "give up", "alms" and "house" (twice).

## Classifier
- 份 was tagged with the nearest available sense.

## Breakdown elaboration
- Sound notes: 墨西哥城, 墨西拿, 尼希米记, 巴勒斯坦, 希拉里, 爱丽舍宫.
- Image notes: 墨镜, 希神, 座上宾.
- Origin note: 几希 (from Mencius).
- No note: the rest, including 敌人, 敌对性 and 敌探.

## Superposition
- 0 prompts: all 49 characters were already current. Apply ran and stamped all 24 word rows.

## §5 verification
- Validations touched: 0
- discoverable_without_level: 0
- Breakdown sense orphans (corpus): 0
- Incomplete rows in the batch: 0
- Corpus zh discoverable: 43,154. This is a moving subset while the backfill continues.
- weekly_all: 20% → 21%
