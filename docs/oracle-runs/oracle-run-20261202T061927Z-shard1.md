# Oracle run 20261202T061927Z — shard 1/2, NEW (zh)

- **Scope:** §3b `--new`, `--shard=1/2`, zh only (refresh scope owned by another worker).
- **Backup:** `server/backups/det-20261202T054712Z-shard1-new.sql.gz` (may already be rotated out by later dumps)
- **Usage at end:** 36% session / 58% weekly
- **Result:** 25/25 promoted; planner re-run over the batch → 0 prompts across 0 scripts.

## Batch
加演, 大专, 天演, 专一, 专人, 专八, 专利, 专利权, 专利药品, 专制主义, 专区, 专名, 专员, 专家, 专属, 专征, 专心一意, 专意, 专政, 专有, 专案, 专案组, 专业, 专业性, 专业教育

## Review flags
- CLUSTER REVIEW: 专员 ('assistant director' kept with commissioner); 专属 ('personal'/'private' kept with 'exclusive to'); 专业性 (specialization vs professionalism kept in one cluster).
- Clustering: 1 tiebreak (专业). Multi-sense words: 加演, 专人, 专利, 专区, 专业 (3), 专业教育.
- Long definitions: 大专 over cap → fixed; 专征 self-rejected, adjudicator picked the opus draft.
- Drops (§3c): none.

## Example-sentence validator rejections (all repaired, re-validation accepted)
| Word | Sentence | Rules | Fix |
|---|---|---|---|
| 专案 | s0 | unnatural_phrasing | rewritten |
| 专有 | s2 | unnatural_phrasing | rewritten |
| 专业教育 | s1 | unnatural_phrasing | rewritten toward the "specialized education" sense |

Segmentation exceptions stored: 一个人, 好去, 种花, 个人, 多年, 一个 (in 第一个).

Imperfect tagger output to look at:
- 专八 sentence 「专八比专四难多了」: 专四 is not a det headword, so the gsa leaves 专 + 四. 专 is tagged noun with no number.
- 一家 tagged "a school or group" because none of its candidates means "a (company)". 一家 needs a measure-phrase sense.
- After the 一个人 flag, the re-segmenter produced 一 + 个人, which is still imperfect.

## Breakdown senses
22 updated (3 needed no prompt). Picks worth a glance: 大 in 大专 is an abbreviation of 大学; 天 = nature in 天演; 一 in 专一; 主义 as a suffix; 业 = course of study in 专业/专业性.

## Breakdown elaboration
- 10 notes written, 15 null.
- Validator accepted 9. 大专 was rejected as wrong_literal_translation (“Big special” — 大 abbreviates 大学). Repaired to “College specialized”: short for a college’s specialized-course track, a three-year diploma.
- 天演 note cites Yan Fu's 1898 coinage (天演论, his translation of Huxley).

## Classifiers
大专 所; 专人 名/位; 专利 项; 专利权 项; 专利药品 种; 专员 名/位; 专家 位/名; 专业 门; all others [].

## Superposition groups
All 31 characters were already current. 0 prompts; apply stamped 25/25.

## Verification (§5)
- Reviewed fields moved since run start: 0
- discoverable_without_level: 0
- Required fields missing on the 25 rows: 0
- Breakdown sense drift (corpus-wide): 0
- Planner's `sentenceSenseOrphan` corpus-wide count: 226 → 225 during the round. That count belongs to the refresh worker's scope (`--reconcile`), not this round.
- Discoverable zh rows after promotion: 32,742. This is a moving subset while the backfill continues.
