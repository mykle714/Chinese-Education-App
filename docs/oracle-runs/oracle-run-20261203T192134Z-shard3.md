# Oracle run 2026-12-03T18:47Z — shard 3/4, zh, worker role NEW

- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). The §3 `--discoverable` refresh was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261203T184712Z-shard3-new.sql.gz`. ⚠ It has already been rotated out by shard 1's 19:17Z dump, because all workers share `DET_BACKUP_KEEP=1`.
- **Batch (25):** 山地同胞, 山胞, 后盖, 后送医院, 放送, 新园乡, 断送, 明知故犯, 会展, 未冠, 乐园, 武经七书, 母细胞, 犯, 犯不着, 犯罪, 犯罪学, 犯罪记录, 田园, 甲级战犯, 男同胞, 留园, 发送, 知法犯法, 空中花园
- **Result:** converged, with the planner re-run reporting `0 prompt(s) total across 0 script(s)`. Promoted **25/25** (`promote-discoverable.js --apply`).

## Scripts run (in planner order)
- The full zh manifest, from numbered-pinyin through long-definitions, plus longdef-citations.
- example-sentences: 76 sentences. 犯 got a 4th sentence, a noun one, because the generator retry asked for its "crime / criminal" sense.
- classifier: 25, of which 12 got a classifier.
- breakdown-senses: 24.
- breakdown-elaboration: 12 notes, 12 null.
- superposition-groups: 0 prompts, all 46 characters already current. Apply was still run, and 24/24 rows were stamped.

## Flags for human review
- **Pinyin defect:** 后盖 and 后送医院 carry the pinyin `hoù` (misplaced tone mark). It shows up in every prompt for those words. This is a pre-existing numbered-pinyin → diacritic defect.
- **Cluster review:**
  - ⚠ CLUSTER REVIEW 山地同胞 (id=35371): Dated term; modern usage prefers 原住民.
  - ⚠ CLUSTER REVIEW 山胞 (id=35471): Dated term; modern usage prefers 原住民.
  - ⚠ CLUSTER REVIEW 断送 (id=51755): the "ruined" gloss is kept in the forfeit cluster.
  - ⚠ CLUSTER REVIEW 田园 (id=74059): "fields" is kept together with countryside.
  - ⚠ CLUSTER REVIEW 男同胞 (id=74247): man/male is kept together with compatriot.
- **Short gloss review:** 后送医院, 新园乡, 会展, 未冠, 武经七书, 甲级战犯, 留园.
- **Long definitions:** 山地同胞, 山胞 and 新园乡 were retried. The opus retry won all three.
- **Example sentences:**
  - The reviewer rejected 3 sentences, which were rewritten:
    - 犯罪记录 #2
    - 发送 #1, rewritten into the "to issue (documents)" sense
    - 犯 ("犯了法律" → "犯法")
  - Segmentation-audit splits: 得很, 都会 (×2), 个人, 美的 (美+的), 有人 (没有+人).
  - Other segmenter gaps: it split 苏州 into 苏 + 州 and glued 带孩子.
  - 一家 (as the classifier for a hospital) has no matching candidate sense, so it was tagged "a school or group" as the least-wrong option. This is a pre-existing gap in the sense candidates.
- **Breakdown senses, self-flagged as closest fit only:**
  - 断送: 送 (give away)
  - 未冠: 冠 (capping rite)
  - 母细胞: 细 (no "tiny" label)
  - 犯不着: 犯
  - 留园: 留 (proper name)
- **Breakdown elaboration:** the 犯不着 draft ("Offend, not succeed") was self-rejected as invented imagery, and the retry answered null. The rejection's ⚠ REVIEW line remains in the log.
- No `SENSE SPLIT` lines.

## Not done
- No §3c content-policy drops.

## Verification (§5)
| Check | Result |
|---|---|
| Reviewed fields touched since run start | **0** |
| Discoverable without a level | **0** |
| Batch rows incomplete or not discoverable | **0** (25/25 discoverable) |
| Orphaned-sense rows, corpus-wide | **0** |

## Budget
At the end of the round, `weekly_all` was 13%. No session limit was listed.
