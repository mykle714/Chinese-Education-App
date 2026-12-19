# Oracle run — 2026-12-15T17:37Z, shard 0/2, zh, refresh (`--discoverable`)

## Session budget
| Window | five_hour | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| 17:37Z–17:43Z | null (no window open) | 21.4% → 21.5% | 1 | none |

The round ended at §6c case 1: the planner over the batch's own words (`--limit=200 --shard=0/2`) printed `0 prompt(s) total across 0 script(s)`.
The weekly reading rose by only 0.1 point. That is benign: this was a small icon-judge round on the Ultra plan. The answer path was the oracle prompts/answers files (`BACKFILL_ORACLE_*` shard paths).

## Backup
`server/backups/det-20261215T173710Z-shard0-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable zh rows (妇女主任 … 学习时报; the 妇/子/孔/字/存/学 run), refreshed because `backfill-icons` v5 is an "always" step. No new words were promoted.

## Per script
`backfill-icons` v5: 4 judge passes. Prompts per pass: 77 → 54 → 10 → 3, so 144 answers authored. 0 validator rejections, 0 errors.
- 98 rows linked to an icon.
- 2 rows were stamped with `iconId` NULL:
  - 子空间: icons8 had no search match.
  - 字尾: below the score floor after 4 candidates (text file, MS Word logo, rattlesnake).

## Judge calibration samples
- Rejected homograph hits:
  - Peacock for 孔夫子/孔教/孔武 (keyed off 孔)
  - Google Scholar for "chinese scholar"
  - Santa for 孔圣人
  - Degree Sign Key for 学士
  - Ticket for 妇洗器
  - Device Manager for 子宫环
- Accepted stand-ins at score 3:
  - TikTok for 字节跳动 (scored 4)
  - Venn diagram for 子集/子群
  - philosopher for 孔夫子/孔圣人
  - piggy bank for 存款者
  - Contraception for 子宫环
- 存在 was re-captured once because the icons8 search is non-deterministic. The same Earth icon was accepted.

## Guardrails (§5)
- `discoverable_without_level` = 0.
- Validator approve/flag rows in the batch = 0.
- No clusterer ran; corpus-wide drift is 0 on both probes.

## Content-policy drops
None. 妇道人家 ("woman (derog.)") was judged on a neutral woman icon, not dropped: the word is a register-labelled dated term, not a slur.
