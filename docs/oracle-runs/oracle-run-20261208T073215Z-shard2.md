# Oracle run 20261208T073215Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The refresh scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261208T073217Z-20261208T073215Z-shard2-4.sql.gz`
- **Batch (25):** 气候学家, 海潮, 汤川秀树, 演习, 潮, 潮南区, 潮水, 潮红, 潮语, 火候, 熟络, 热潮, 物候学, 犯禁, 症候, 禁, 禁令, 禁区, 禁地, 禁果, 禁止外出, 禁演, 禁绝, 禁卫军, 禁足
- **A1.5 reading fix:** 禁 was corrected from jin1 to jin4, the most common reading.
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`). On re-run over the batch, the planner returned 0 prompts across 0 scripts.

## Verification (§5)
- Enrichment fields are non-null on all 25 rows.
- `discoverable_without_level` = 0.
- Validations guard check returned no hits.
- Breakdown sense orphans (corpus-wide) = 0.

## Flags for review
- **CLUSTER REVIEW:**
  - 症候: could also carry "symptom".
  - 禁区: also the football penalty area.
- **SHORT GLOSS REVIEW:**
  - 禁地 → "taboo subject".
  - 禁足 → "off limits".
- **SENSE SPLIT / SENSE RENAMED:** none.
- **Long-defs adjudicator:** opus won for 火候 and 症候.
- **Malformed pinyin:** stored as "hoù" in 气候学家, 物候学 and 症候. This is the same ou-placement bug seen in earlier rounds. Reported, not fixed.
- **Content policy (§3c):** 禁果 "(esp. premarital sex)" is ordinary dictionary content. It was kept, and nothing was dropped.
- **Example sentences:** The 症候, 禁地, 禁止外出 and 禁足 sentences were rejected at review and rewritten.
- **Segmentation:** Seg-audit splits were 出戏, 门外, 知道了, 人像 and 上去 (in 马上去).
- **Breakdown senses with no exact candidate:**
  - 候 in 火候 / 症候: the true sense is "condition / timing". It was tagged "season / climate".
  - 络 in 熟络: the true sense is "connected". It was tagged "net".
  - 禁 in 禁卫军: the true sense is "imperial palace". It was tagged "to prohibit".
  - 潮 in 潮南区: a place name.
  - 汤 in 汤川秀树: a Japanese name.
  - 禁卫军 军 has no cluster, so it was not tagged.
- **Breakdown elaboration:**
  - 7 notes were accepted.
  - 禁卫军 was repaired to “Palace guard army”.
  - 气候学家, 汤川秀树, 熟络 and 禁绝 were repaired to no note.
  - 11 more words got no note directly.

## Usage
weekly_all 35% at round end.
