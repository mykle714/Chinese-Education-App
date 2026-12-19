# Oracle run — shard 1/2, zh, NEW (害/泰/楼/景/瓜 batch)

- **Budget at end:** session 26% (resets 2026-12-02T13:10Z), weekly_all 62% (resets 2026-12-07T01:00Z)
- **Backup:** `server/backups/det-20261202T104712Z-shard1-new.sql.gz` (already rotated out by backup retention)
- **Convergence:** planner over the batch with `--shard=1/2` → 0 prompts across 0 scripts. Not parked.

## Promoted (25)
受害 18483 L5 · 受害者 18485 L5 · 史泰博 19293 L6 · 吃瓜群众 19477 L5 · 周恩来 20827 L6 · 哈密瓜 21513 L4 · 哈恩 21527 L6 · 回京 23733 L5 · 国泰民安 24241 L6 · 图恩 24535 L6 · 土楼 24681 L6 · 地景 24927 L6 · 地瓜干 24973 L5 · 报恩 25965 L5 · 场景 26035 L4 · 塔楼 26153 L6 · 大楼 27919 L3 · 奇景 29259 L6 · 安如泰山 31761 L6 · 安泰 31861 L6 · 害人 32519 L5 · 害人虫 32523 L6 · 害命 32525 L6 · 害得 32527 L5 · 害月子 32529 L6

## Per-script
| Step | Result |
|---|---|
| long definitions | Updated 25. Drafts for 害月子, 害命 and the 场景 "scenario" sense were rejected in self-review and rewritten |
| example sentences | Updated 25 over several chained links. The audit rejected 安如泰山 #2, which was rewritten |
| classifier | Updated 25 (15 have no classifier). 受害者 名/个 · 史泰博 家 · 哈密瓜 个 · 土楼 座 · 地瓜干 块/片 · 场景 个 · 塔楼 座 · 大楼 座/栋 · 奇景 处 · 害人虫 个 |
| breakdown senses | Updated 25 |
| breakdown elaboration | 10 notes: image 6, origin 1 (哈密瓜), sound 3 (史泰博, 哈恩, 图恩); the other 15 are null. 害月子 was rejected once (sense_correction) and its repair accepted |
| superposition | 0 prompts. Apply was run and stamped 25/25 (39 characters already current) |

- **A1.5 / pronunciation:** 周恩来 is stored as "zhōu en lái", missing the tone on 恩. 受害 is stored as "shoù" (misplaced diacritic). Neither was fixed this round.
- **§3c:** no drops.
- **Segmentation splits flagged:** 真是, 个人, 害得, 才能. The segmenter also splits place names character by character (新/疆, 福/建, 黄/山, 云/海).
- **Segment tags:** for 有了 and 一家 the sense was omitted because no candidate fits. In 老桥, 老 was tagged "outdated", which is imprecise.

## CLUSTER REVIEW
- 害人: the adjectival "pernicious" sense was merged in.
- 场景: split-or-merge question between "scene" and "scenario".
- 吃瓜群众: near-duplicate "onlookers" gloss.
- 4 flags in total.

## BREAKDOWN SENSE REVIEW
- Transliterations where no candidate fits:
  - 史泰博: 史, 泰 and 博 are phonetic.
  - 哈密瓜: 哈 and 密 are phonetic. 哈 fell to "ha! (laughter)", the same gap as 京哈.
  - 哈恩: 哈 is phonetic.
  - 图恩: 图 is phonetic.
- 周恩来: 来 is part of a given name.
- 害月子: 害 here means "suffer an ailment", and there is no such label.
- 地瓜干: 地/瓜 are read literally (地瓜 = sweet potato).

## Verification (§5)
- All 25 rows are discoverable with longDefinition, exampleSentences, partsOfSpeech, definitionClusters and frequencyScore present.
- discoverable rows without a level: 0.
