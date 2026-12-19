# Oracle run 20261207T014710Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 01:47Z → ~02:30Z | 2% (weekly reset 2026-12-07T01:00Z; next 2026-12-14T01:00Z) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261207T014713Z-20261207T0147Z-shard3-new.sql.gz`. A later shard's backup has already pruned it from `server/backups/` (KEEP=1 is shared). A copy is at `/tmp/s34/det-20261207T014713Z-20261207T0147Z-shard3-new.sql.gz`.
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
冲掉 (62747, L5); 滑鼠蛇 (66883, L6); 熟透 (70027, L5); 父 (70699, L4); 父爱 (70707, L5); 父级 (70715, L6); 牛鬼蛇神 (71015, L6); 理则 (72835, L6); 生父 (73763, L5); 直接数据 (77103, L6); 看透 (77547, L5); 眼镜蛇 (77835, L5); 磁卡 (79255, L5); 磁带机 (79263, L6); 磁感线 (79267, L6); 磁极 (79271, L6); 磁异常 (79275, L6); 磁石 (79279, L5); 磁重联 (79287, L6); 票据法 (79955, L6); 章则 (81811, L6); 米姆 (83067, L6); 细则 (84491, L5); 罗预 (86939, L6); 美人尖 (87043, L6)

Corpus after the round: 41,440 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## A1.5 pre-enrichment fixes (rows not yet discoverable)
- 熟透 (70027) and 看透 (77547): pronunciation of 透 corrected to the cedict most-popular reading.

## Verification (§5)
| Check | Result |
|---|---|
| Validator guard (approved/flagged rows touched since run start) | 0 |
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency or a breakdown (multi-char) | 0 |
| Batch rows carrying the oracle mark in enrichmentLog | 25/25 |
| Breakdown-sense orphans (verify query, corpus-wide) | 0 (the planner reported 34 at round start) |
| Cross-row drift (planner, in-batch) | none reported |

## Per script
- **cluster-definitions:** CLUSTER REVIEW lines:
  - 冲掉: "leach" and "wash out" could merge.
  - 牛鬼蛇神: the political sense is grouped with the figurative one.
  - 理则: the word is rare.
  - 直接数据: the LAN-emulation gloss.
  - 看透: missing the "disillusioned with" sense.
  - 磁卡: an IC card is not magnetic.
  - 罗预: an archaic Buddhist unit of time.
- **SHORT GLOSS:** 看透 → "to fully grasp".
- **example-sentences:** sentences stored for all 25 words. The reviewer flagged 2 sentences and both were repaired.
  - A 父 sentence (表格上要写父亲的名字吗) was replaced by 表格上写着“【父】：张明”。
  - The seg-audit re-segmented 得很 (章则 sentence) and 要有 (理则 sentence).
  - 张明 stayed split; 张 and 明 are tagged as nouns with no sense.
- **classifier:** 25 rows; 13 words got a classifier: 滑鼠蛇 条, 生父 位/个, 眼镜蛇 条, 磁卡 张, 磁带机 台, 磁感线 条, 磁极 个, 磁石 块, 票据法 部, 章则 条, 米姆 个, 细则 条, 美人尖 个.
- **breakdown-senses:** 24 rows. These characters got the closest label, with a review note:
  - Phonetic characters: 米 (米姆) and 罗 (罗预).
  - 据 in 数据 and 票据.
  - 熟: ripe vs cooked.
  - 感, 细 and 异/常.
- **breakdown-elaboration:** 24 rows.
  - 9 notes, all accepted by the validator.
  - Image notes: 滑鼠蛇, 父级, 牛鬼蛇神, 看透, 眼镜蛇, 磁石, 美人尖.
  - Sound notes: 米姆 (English "meme") and 罗预 (Sanskrit "lava").
  - The other 15 words have no note.
- **superposition-groups:** 0 prompts; all 46 characters were already current. Apply stamped all 24 rows.
- **promote-discoverable:** 25/25.

## Follow-ups
- 据 still has no "evidence / basis" cluster. This round it affects 直接数据 and 票据法.
- 熟 has no separate "ripe" vs "cooked" split that fits 熟透.
- 看透's clusters are missing the "disillusioned with (life, the world)" sense.
