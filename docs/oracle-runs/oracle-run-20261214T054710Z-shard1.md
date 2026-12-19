# Oracle run 2026-12-14T05:47:10Z (shard 1/2, role NEW, zh only)

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| single tick | weekly_all 5% → 5% (five_hour reports null) | 1 | none |

The round ended at **§6c convergence**. The planner re-run over the batch returned `3 prompt(s) total across 1 script(s)`: breakdown-senses for 扣扣, 融融 and 霍霍. This is the known permanent all-unclustered stall: their component characters have no `definitionClusters`, so the step can never stamp. No other work remains.

Usage stayed flat at 5%, which is consistent with prior rounds on Ultra (~0–1 point per round). The prompts were exported to and answered from this shard's oracle files, so the answer path is this session's.

## Backup
`server/backups/det-20261214T054710Z-shard12-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (22/25)
Each entry is id (difficulty). The corpus now has 48,591 discoverable words out of 114,701 zh rows.

- 沉沉 62569 (6)
- 金融机关 110269 (5)
- 金融系统 110271 (5)
- 金融风暴 110273 (6)
- 针尾鸭 110395 (6)
- 链 111467 (5)
- 链式反应 111469 (6)
- 链接 111471 (4)
- 链球菌 111475 (6)
- 链结 111477 (6)
- 链路 111479 (6)
- 铁链 111741 (5)
- 长尾鸭 111957 (6)
- 开拔 112495 (6)
- 防腐剂 113229 (6)
- 除旧更新 113899 (6)
- 陈香梅 114105 (6)
- 双抽 115025 (6)
- 双链核酸 115141 (6)
- 云梦县 115611 (6)
- 雷朗族 115777 (6)
- 青梅竹马 116517 (5)

**Not ready:** 扣扣 (44655), 融融 (96535) and 霍霍 (116221), all blocked on backfill-breakdown-senses (the stall above).

⚠ **Finding:** these three words have re-entered this shard's `--new` batch in every round today (01:47, 02:47, 03:47, 04:47 and 05:47). Each time they take 3 of the 25 slots and are never promoted. Two fixes would stop this:
- teach the planner/promoter that breakdown-senses is satisfied when no component has clusters; or
- cluster 扣, 融 and 霍.

## Per script
- dictionary-breakdown → longdef-citations: completed earlier in the round (see notes file).
- **long-definitions:** 5 self-review rejects (金融机关, 金融系统, 链接, 开拔, 青梅竹马), all resolved. 青梅竹马's retry went over 200 characters, so a shorter retry was authored.
- **example-sentences:** 21 words × 3 sentences.
  - The reviewer rejected 双抽 s0; it was retried and accepted.
  - Segmentation audits re-split 上游, 约等于, 再发, 都会, 有联系 and 完了 (用完了 → 用完 + 了).
  - All tagger links were answered. The final pass reported Updated 1, Failed 0.
- **classifier:** 21 answered, 21 updated.
- **breakdown-senses:** 20 updated. BREAKDOWN SENSE REVIEW flags, verbatim:
  - 金融机关: 机/关: 机关 'organization' is lexicalized; no candidate fits exactly
  - 金融风暴: 风/暴: 风暴 'storm' as a unit
  - 链路: 路: figurative path/route of a data link
  - 开拔: 开/拔: 开拔 'troops move out'; 拔 as pulling up camp
  - 陈香梅: 香: part of a personal given name
  - 云梦县: 云: part of the place name 云梦
  - 雷朗族: 雷: phonetic transliteration of Luilang
- **breakdown-elaboration:** 20 prompts, 10 drafted notes.
  - The reviewer rejected three, and each was repaired to `{"kind": null}`:
    - 链式反应 (restates the definition)
    - 链路 (invented imagery)
    - 双抽 ("drawn off twice" is not verifiably documented)
  - Kept: 金融风暴, 针尾鸭, 链接, 链球菌, 开拔, 雷朗族 (sound), 青梅竹马 (origin, Li Bai's 长干行).
- **superposition-groups:** 0 prompts; apply reported 20/20 complete.

## Cluster review flags (verbatim)
- ⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept with harmony: 融融 describes a happy, harmonious atmosphere (其乐融融), not happiness in general
- ⚠ CLUSTER REVIEW 链接 (id=111471): 'to catenate' is technical; kept with 'to link' as the same idea.
- ⚠ CLUSTER REVIEW 防腐剂 (id=113229): Preservative (food) vs antiseptic (medical) split by translation test; could arguably be one 'anti-decay agent' sense.
- SENSE RENAMED 沉沉: "heavily, deeply" → "heavily / deeply"

## A1.5 / content policy
- No reading changes.
- No drops.

## Guardrails
- Validations-overwrite query: 0 rows.
- discoverable_without_level: 0.
- Orphan breakdown-sense drift: 0.

## Content sample
- 链球菌 longDefinition: "A round bacterium that grows in chains. Some kinds cause strep throat, scarlet fever, and pneumonia, while others live harmlessly in the body."
- 青梅竹马 longDefinition: "Two people, usually a boy and a girl, who grew up together as close friends and later fell in love or married. The image comes from a poem by Li Bai."
- 开拔 longDefinition: "For an army or a group to break camp, leave its base, and set off on a march toward a new place."
- 双抽 example sentence: 双抽比生抽颜色深，味道也没那么咸。 "Dark soy sauce is darker than light soy sauce, and it isn't as salty."
- 青梅竹马 breakdown note (origin): “Green plum, bamboo horse”: from a Li Bai poem about children playing with green plums and riding bamboo hobby-horses.

## Uncertain / double-check
- 金融机关: classifier answered as 家/个.
- 链接: classifier answered as 个/条.
- 链: tagged as the nautical "cable" unit in 两链远.
- 双抽: a few tagger senses were set on segments that had no candidate list; the validator accepted them.
