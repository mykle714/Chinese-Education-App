# Oracle run 2026-12-08T11:47Z — shard 3/4, zh, worker role NEW

- **Scope:** §3b `--new`, zh only, `--shard=3/4`. No `--discoverable` refresh.
- **Backup:** `server/backups/det-20261208T114709Z-shard3-new.sql.gz`
- **Batch (25):** 专门机构, 巨人, 巨嘴沙雀, 巨型, 巨石, 巨蛇座, 巨资, 巨量, 巨头, 己, 己未, 席, 席地而坐, 席德尼, 干休, 建构, 户限为穿, 手套箱, 打席, 舍己为公, 提箱, 收存箱, 斑翅朱雀, 暗箱操作, 末席
- **Outcome:** all 25 enriched through the full manifest and promoted (`promote-discoverable.js --apply`: 25 promoted, 0 not ready).

## Steps run (manifest order)
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions (25) → long-definitions (25) → longdef-citations → example-sentences (25) → breakdown-senses (23) → breakdown-elaboration (23: 11 notes, 12 null) → superposition-groups (朱) → classifier (25: 11 with, 14 without; this link appeared only in the convergence re-check).

## Review flags
- **Pinyin:** 'goù' was fixed to 'gòu' on ids 33799 and 38607. The corpus-wide misplaced 'où' diacritic is still unfixed.
- **Clusters:**
  - 建构: "architecture" is its own cluster.
  - 己: "hexa" is grouped with the sixth Heavenly Stem.
  - 席: the classifier sense is glossed "classifier for meals".
  - 己未: the gloss is "cycle year 1979".
- **Example sentences:**
  - Seg-audit flags: 得了, 空中, 地上, 成了, 年前, 市中心, 个人.
  - Re-segmentations still imperfect: 中的, 坐好|几个, 新|疆, 四|川.
- **Breakdown senses:**
  - 专门机构: no exact candidate for 机 or 门.
  - 席德尼: 席 and 德 are phonetic.
  - 干休: 干 is opaque.
  - 户限为穿: 为 is tagged "to become".
  - 打席: 席 is a calque from Japanese.
  - 席地而坐: 席 is tagged "woven mat".
- **Breakdown elaboration:** the validator accepted all 11 notes. 户限为穿 carries an origin note, the 智永 iron-threshold anecdote.

## Verification (§5)
| Check | Result |
|---|---|
| Validations touched since round start | 0 |
| `discoverable_without_level` | 0 |
| Batch rows with null required columns | 0 |
| Orphaned breakdown senses (corpus-wide) | 0 (unchanged) |
| Corpus discoverable zh (moving subset) | 44541 |

## Usage / disclosures
- `weekly_all` 39% → 40% (resets 2026-12-14T01:00Z). Not parked, so there is no resume note.
- No content-policy drops.
- Oracle mode means every answer, and every validator verdict on it, was authored by the same model.
