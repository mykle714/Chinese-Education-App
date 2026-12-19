# Oracle run 2026-12-14T01:17:11Z — shard 0/2 (REFRESH role, zh only)

## Session budget
| Window | Before | After | Rounds |
|---|---|---|---|
| single window | `seven_day` 1.0% | `five_hour` read null; `seven_day` 1.0% (precise 0.4) | 1 |

How the round ended: **§6c convergence**. `oracle-plan.js --words=<batch>` printed **0 prompt(s) total across 0 script(s)**.

Flat-usage note: the readings stayed flat. `seven_day` was early in the week (it resets 2026-12-21 01:00Z), and on Ultra a single 25-word round has read about 0% before (§6b). Every answer came through the shard-0-2 oracle files, so I accepted the flat reading.

## Backup
`server/backups/det-20261214T011711Z-shard02-refresh.sql.gz`. To restore: `gunzip -c <path> | psql …` (see `backup-det.sh`).

## Scope
- `--discoverable` (unsharded) printed "Nothing pending".
- The round fell through to `--new --shard=0/2`, which returned 25 words.
- No content-policy drops (§3c).

## Words promoted (25/25, Not ready 0)
探囊取物 47424 (L6), 数伏 50748 (6), 旅大市 51956 (6), 旅居车 51960 (5), 旅社 51964 (5), 旅行者 51972 (4), 旅游城市 51980 (4), 旅游热点 51984 (5), 旅顺 51988 (6), 旅馆 51992 (3), 时间胶囊 53076 (5), 月琴 54364 (6), 月饼 54388 (3), 有影响 54492 (4), 林琴南 56252 (6), 欢 59808 (5), 欢喜 59812 (5), 欢心 59820 (6), 欢乐 59828 (4), 欢聚一堂 59836 (6), 归还 60424 (4), 杀灭 60776 (6), 毛囊 61124 (6), 气囊 61464 (5), 永寿 62032 (6).

Corpus after the round: 48,404 discoverable out of 114,701 zh rows.

## Per script (late links)
- **Example sentences**: complete. 24 rows updated, then 欢喜 in a second pass.
  - Seg-audit split 「得了」 in one sentence.
  - 欢喜 s0 was regenerated as 「看到孩子平安回家，妈妈心里十分欢喜。」.
- **Classifier**: Updated 25 (11 with a classifier, 14 without).
  - 旅居车 辆; 旅社 家; 旅行者 位/名; 旅游城市 座/个; 旅游热点 个/处; 旅馆 家/间; 时间胶囊 个; 月琴 把; 月饼 块/个/盒; 毛囊 个; 气囊 个.
- **Breakdown senses**: Updated 24, Failed 0. Eight BREAKDOWN SENSE REVIEW lines:
  - 探囊取物 探 "to stretch forward"
  - 旅大市 nominal labels
  - 旅社 社 "organization"
  - 旅顺 nominal
  - 时间胶囊 胶 glue
  - 有影响 影/响 literal
  - 林琴南 nominal
  - 永寿 nominal
- **Breakdown elaboration**: 10 notes drafted. The validator accepted 9 and rejected 1:
  - `⚠ BREAKDOWN ELABORATION REVIEW 欢聚一堂: validator flagged [restates_definition]`.
  - The retry answered `{"kind": null}`, so the word has no note.
  - Accepted notes (examples):
    - 月饼 "“Moon cake”: round like the full moon and eaten at the Mid-Autumn moon festival."
    - 旅顺 "“Smooth travel”: named in 1371 after a Ming army crossed the sea and landed here safely."
    - 旅大市 "“Lü-Da city”: a blend of the first syllables of Lüshun and Dalian…"
- **Superposition groups**: 0 prompts (all 46 characters were already current). Apply reported 24/24 rows complete.

## Content sample
- 月饼 long definition: "A round pastry with a sweet or savory filling such as lotus seed paste or salted egg yolk. Families share them and give them as gifts at the Mid-Autumn Festival, under the full moon."
- 欢喜 has two senses:
  - adj "happy / delighted"
  - verb "to like": "…It often describes how older people feel about a child."
- 旅馆: "A place where travelers pay to stay the night… more like an inn or guesthouse."

## Guardrail evidence (§5)
- discoverable_without_level = **0**.
- Validations-overwrite query (example-sentences ranAt > run start) returned **0 rows**.
- Batch completeness: 0 of 25 rows have a null POS, longDefinition, exampleSentences, frequencyScore or breakdown.
- Breakdown-sense orphan drift (corpus-wide) = **0**.
- No CLUSTER REVIEW flags.

## Uncertain / needs a human
- **永寿 tone mark misplaced**: stored as "yǒng shoù" (numberedPinyin is correct). The same defect affects about 2,289 zh rows (678 of them discoverable). Not fixed. Candidate for docs/DEFERRED_WORK.md.
- Unmergeable segmenter mis-splits seen in example sentences:
  - 大/连, 桂/林, 陕/西/咸/阳, 西/安
  - 全/家人, 大连市/区, 馅/儿, 茶花/女, 很/快
- The 探囊取物 s1 sentence uses the idiom loosely.
- Oracle mode means the same model authored the drafts and judged them as validator. That is inherent to this mode and disclosed here.
