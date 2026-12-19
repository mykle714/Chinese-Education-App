# Oracle run — shard 1/2, zh, NEW (Beijing/Nanjing/景/害 batch)

- **Budget at end:** session 19% (resets 2026-12-02T13:10Z), weekly_all 61% (resets 2026-12-07T01:00Z)
- **Backup:** `server/backups/det-20261202T094713Z-shard1-new.sql.gz` (since rotated out by backup retention; only the newest dump is kept)
- **Convergence:** planner over the batch → 0 prompts across 0 scripts. Not parked.

## Promoted (25)
京片子 5563 L6 · 京胡 5567 L6 · 京都 5571 L5 · 人去楼空 5667 L6 · 伯恩 6933 L6 · 布景 7085 L5 · 来硬的 7679 L5 · 个人伤害 8541 L5 · 伤害 9831 L4 · 光景 10599 L5 · 公害 11775 L5 · 利害 13969 L5 · 利害关系 13973 L5 · 前景 14383 L5 · 胜景 15609 L6 · 北京人 16087 L2 · 北京时间 16103 L3 · 北京话 16119 L4 · 北京音 16125 L5 · 南京大学 16929 L4 · 南京条约 16933 L6 · 南京路 16935 L5 · 南瓜灯 17081 L4 · 卡恩 17349 L6 · 取景器 18429 L5

## Per-script
| Step | Result |
|---|---|
| long definitions | Updated 25 (光景 draft rejected in self-review and rewritten) |
| long-def citations | 0 prompts (apply run to stamp) |
| example sentences | Updated 25 over 3 rounds; audits rewrote 利害关系, 前景 (vista → foreground), 胜景 |
| classifier | Updated 25 — 京胡 把, 布景 套, 南瓜灯 盏/个, 取景器 个; rest [] |
| breakdown senses | Updated 25 |
| breakdown elaboration | done — images 11, sound 2 (伯恩, 卡恩), null 12 (京片子 & 利害 nulled after review: folk etymology / restates definition); 京胡 note trimmed under 100-char cap |
| superposition | 3 prompts, Updated 3 (恩, 景, 硬) |

- **A1.5:** no reading changes. **§3c:** no drops.
- **Segmentation splits:** 就是, 里拉, 出戏, 的话, 成了, 得很, 是以 (r1); 人们 (r2); 不能不 (r3).

## CLUSTER REVIEW
- 京胡: 京二胡 cross-reference · 京都: "capital" sense dated · 伯恩: Taiwan usage · 利害: 厉害 variant · 前景: vista/perspective placement

## SHORT GLOSS
- 北京人 → "Peking Man"; 南京路; 取景器

## BREAKDOWN SENSE REVIEW
- 京片子 (片), 京胡 (胡 from 胡琴), 伯恩 (伯, transliteration), 布景 (布 = arrange), 前景 (前 future vs foreground), 北京时间 (间), 卡恩 (卡, transliteration)

## Verification (§5)
All 25 rows carry POS, longDefinition, 3 sentences, frequencyScore, breakdown, classifier, difficulty. Validated-field guard: 0 rows. discoverable_without_level: 0. Corpus-wide sentenceSenseOrphan drift 26 (pre-existing, not this batch; this round ran no clusterer).

## Uncertainties
- 前景 cluster split between "foreground" and "prospects" — sentence coverage now skews to prospects + foreground; vista sense folded.
