# Oracle run — 2026-12-15T14:07Z → 14:14Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 14:07Z–14:14Z | 20.5% → 20.5% | not reported (null) | 1 |

Ended at §6c case 1: planner over the batch's own word list printed **0 prompt(s) total across 0 script(s)**.
Flat weekly reading: icon-judge prompts are short JSON verdicts and the last six rounds each moved ≤0.1 pt; answers are provably local (all prompts captured to oracle-prompts.shard-1-2.jsonl and replayed from oracle-answers.shard-1-2.jsonl, zero usage). Not an anomaly.

## Backup
`server/backups/det-20261215T140708Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows refreshed, **backfill-icons v5 only** (version-stale / unstamped), 回京 … 国安部:
回京,回来,回光反照,回光镜,回升,回合,回味无穷,回嘴,回国,回墨印,回家,回形针,回心转意,回应,回扣,回拜,回采,回击,回收站,回教,回数,回族,回春,回望,回条,回归,回归热,回民,回冲,回流,回潮,回礼,回答,回声定位,回良玉,回血,回见,回访,回调,回车,回过头来,回还,回锅油,回电,回头客,回头见,回首,因之,因人而异,因子,因小失大,因式分解,因应,因数,因果,因此,因父之名,因变量,困难,固件,固守,固安县,固定词组,固定电话,固形物,固态,固有,固有词,固穷,固网电信,固话,固体,固体胶,圈内人,圈地,圈套,圈定,圈状物,圈钱,圈点,国,国中之国,国事访问,国内,国内线,国共内战,国共合作,国力,国务长官,国势,国史,国君,国土安全,国境,国外市场,国大党,国子监,国字脸,国安,国安部

## Per script
backfill-icons (zh): judge chain 86 → 65 → 18 → 8 → 2 → 1 → 0 prompts, Errors 0. No validator rejections.
- **No icon (stamped iconId NULL, completes the step):** 回味无穷 (memorable; candidates were Souvenirs / Delicious logo / Croissant / RAM memory), 国字脸 (square face; Face/Star Trek, Square logo, Angry emoji).
- icons8 non-determinism: 回升 and 圈地 re-captured judge prompts on later passes (Bungee Jumping skin-tone variants; a coordinate "Plot"), resolved to Growth chart and Fence.

## Sample verdicts
- 回形针 → Attach (paper clip), 5. 回收站 → Recycle Bin, 5. 因果 → domino, accept. 回声定位 → Bat, accept. 回京 → Pagoda (China), accept 3.
- Rejected homonyms: 回扣 → "A Key"; 因子/因数 → "Rh-"; 因人而异 → Dead By Daylight logo; 国共合作 → United Airlines; 国外市场 → CS:GO logo; 国共内战 → Battlestar Galactica "War".

## Anything uncertain
Several accepts are loose stand-ins at score 3 (e.g. 国中之国 → Castle, 圈内人 → Top Secret folder, 因此/因之 → right arrow, 国字脸 left null). Worth a glance if icon quality is audited.

## Guardrail evidence
discoverable_without_level = 0; reviewed fields touched since run start = 0; breakdown sense orphans = 0. No content-policy drops.
