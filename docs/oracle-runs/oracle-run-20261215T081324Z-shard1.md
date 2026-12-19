# Oracle run 2026-12-15T08:07Z → 08:13Z — shard 1/2, zh, unset role (refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 08:07–08:13Z | 18.8% → 18.8% | not reported (null) | 1 | none |

Ended by: **§6c convergence**. `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
Flat-usage check: weekly_all read 18.8% (precise) before and after ~160 short icon-judge answers. Today's rounds move 0.0–0.3 points each, so one flat round is ordinary. Every answer came from `oracle-answers.shard-1-2.jsonl`. Not anomalous.

## Backup
`server/backups/det-20261215T080710Z-shard1-2.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words (100 discoverable rows, odd ids, 创造主 … 加百列)
The only refresh step was `backfill-icons` v5 (always), pending on all 100 rows. Batch:
创造主,创造性,创造论,划一不二,划位,划价,划切,划圆防守,划掉,划时代,划清,划破,划线,划花,划重点,剧作家,剧场,剧本,剧毒,剧照,剧目,剧终,剧透,剧集,剂型,剂次,剂量当量,力不胜任,力主,力图,力士,力大无穷,力学,力学波,力征,力所不及,力比多,力求,力争,力道,功不可没,功利,功名,功夫茶,功底,功德圆满,功成不居,功放,功用,功罪,功能,功能性,功能群,功能词,功过,功高望重,加,加上,加人一等,加值,加价,加冰,加分,加利西亚,加加林,加吉鱼,加国,加压,加多宝,加大力度,加大油门,加委,加官进位,加密,加封,加州,加工厂,加强管制,加德士,加德纳,加快,加息,加拉加斯,加拿大,加数,加料钢琴,加时赛,加气,加沙地带,加油工,加法,加深,加深理解,加减乘除,加温,加演,加热,加尔文,加班费,加百列

The first export captured 83 judge prompts for the 100 rows. After the chain, 1 row has `iconId` NULL: **划位** (car seat twice, then a combo chart; last proposed "parking space" was not searched before the pass cap). No `--new` work and no promotions this round.

## Per script
- **backfill-icons**: 5 judge links, 83 → 58 → 16 → 2 → 0 prompts. Errors 0, 0 validator rejections.
- icons8 variance restarted chains for 加深 (Deep Diver accepted, then Water) and 力大无穷 (Muscle accepted, then Super Hero Male).

## Sample judgments
- 创造主: rejected an Icons8 "Mega Creator" logo, searched "creator god", accepted God (4).
- 加密: rejected an "Encrypt" software logo, searched "padlock", accepted Padlock (4).
- 加封: rejected Seal (the animal, a homograph) twice ("seal up", "wax seal"), then accepted an official Stamp (4).
- 功利 (utility): rejected a home-appliance "Utility" icon, accepted Profit (3).
- 加沙地带: rejected Tape Strip, accepted the Palestine flag (4).
- Lower-confidence accepts at score 3: Shy Girl for 功成不居, Heavy for 力争, Effort for 力不胜任, Chef Cooking for 划切, Typewriter for 剧作家, Name Tag for the surname 加德纳.

## Guardrail evidence
- `discoverable_without_level`: 0.
- Validator-reviewed rows touched by backfill-icons this round: 0.
- Orphaned breakdown senses, corpus-wide: 0 (the round did not touch clusters).

## Content-policy drops
None.
