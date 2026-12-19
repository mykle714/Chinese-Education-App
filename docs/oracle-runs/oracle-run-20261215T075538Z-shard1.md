# Oracle run 2026-12-15T07:47Z → 07:55Z — shard 1/2, zh, unset role (refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 07:47–07:55Z | 18.7% → 18.7% | not reported (null) | 1 | none |

Ended by: **§6c convergence**. `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
Flat-usage check: weekly_all read 18.7% (precise) both before and after, after ~190 short icon-judge answers. Earlier rounds today moved 0.0–0.3 points each, so a flat reading for one round is normal. All answers came from `oracle-answers.shard-1-2.jsonl`. Not anomalous.

## Backup
`server/backups/det-20261215T074718Z-shard1-2.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words (100 discoverable rows, odd ids, 刺字 … 创办者)
The only refresh step was `backfill-icons` v5, pending on all 100 rows. Batch:
刺字,刺探,刺死,刺激性,刺痛,刺眼,刺穿,刺丝胞,刺耳,刺胞动物,刺身,刺青,刺骨,刻刀,刻印,刻写,刻度盘,刻意求工,刻本,刻板印象,刻版,刻薄,刻录,刻骨,剃须刀,则,则步隆,克星,前,前一天,前不久,前世,前事,前任,前备箱,前冠,前列,前半天,前半生,前因后果,前大灯,前夫,前寒武纪,前年,前往,前后文,前情,前戏,前所未有,前所未见,前提条件,前方,前日,前景,前朝,前此,前汉书,前灯,前生,前甲板,前科,前程远大,前端,前总统,前翅,前胸,前脚,前药,前行,前言,前路,前轮,前进,前部,前金区,前镇区,前面,前额,前首相,前体,创世纪,创世记,创作,创作者,创价学会,创利,创汇,创建,创意,创投基金,创新,创业,创业精神,创牌子,创痛,创立人,创见,创记录,创办,创办者

97 icons were linked and 3 were stamped null:
- **前任**: icons8 kept offering Obama celebrity icons for "ex-" and "former". The chain restarted several times before the pass cap stamped it null.
- **刻板印象**: no acceptable candidate among label, prejudice (Racism, rejected as charged) and judge.
- **前所未有**: no candidate was returned.

No `--new` work and no promotions this round.

## Per script
- **backfill-icons**: 7 judge links, 88 → 71 → 19 → 10 → 1 → 1 → 1 → 0 prompts. Errors 0, 0 validator rejections.
- icons8 variants restarted these chains: 刻录 (Burn CD accepted at link 1, then a new A Key candidate appeared), 前大灯 / 前灯, and 前任 (3×).

## Sample judgments
- 刺丝胞 / 刺胞动物: rejected generic eukaryotic cells, searched "jellyfish" and accepted it (3 / 4).
- 克星 (nemesis): rejected Starbucks (a misreading of 星), searched "kryptonite" and accepted Superman (3).
- 创世纪 / 创世记: rejected the Sega Genesis console and accepted Bible (4).
- 前首相: rejected Amazon Prime and accepted Politician (3).
- 前戏 (foreplay): treated as standard vocabulary under §3c; accepted a plain Bed icon (3), non-explicit.
- Lower-confidence accepts at score 3: the calendar for 前一天 / 前年 / 前日 / 前此, the Taipei landmark for the Kaohsiung districts 前金区 / 前镇区, and Superman for 克星.

## Guardrail evidence
- `discoverable_without_level`: 0.
- Validator-reviewed rows touched by backfill-icons this round: 0.
- Orphaned breakdown senses, corpus-wide: 0 (the round did not touch clusters).

## Content-policy drops
None.
