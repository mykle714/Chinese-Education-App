# Oracle run — 2026-12-15T08:17Z (shard 0/2, zh only, refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 08:17Z → ~08:45Z | 18.8% → 18.9% | null (no window open) | 1 | none |

The round ended at §6c case 1 (convergence): `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` → `0 prompt(s) total across 0 script(s)`.
Usage was flat, which is benign: this was a judge-only icon round on Ultra, and every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T081710Z-shard0-round.sql.gz` (61M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable zh rows (半中腰 … 南美). Each was version-stale on `backfill-icons` v5, the required zh step added 2026-12-13. No `--new` work was done this round.

## Per script — backfill-icons v5
| Pass | Prompts | Linked | No icon |
|---|---|---|---|
| 1 | 100 | 28 | 1 |
| 2 | 71 | 53 | 1 |
| 3 | 18 | 13 | 1 |
| 4 | 5 | 3 | 2 |
| 5 | 1 | 1 | 2 |

In total I wrote 195 judge answers. 98 of the 100 rows now have an icon. The other 2 are stamped `iconId` NULL:
- 南斯拉夫: the first candidate (a Tesla car) scored 1/5. The "balkans" re-search returned nothing.
- 半间不界: the best of 4 judged candidates scored 2/5.

The validator rejected none of the answers. Two words were re-captured after I had accepted them, because the first icons8 search hit is nondeterministic: 南昌起义 (Revolution fist, accepted twice) and 半圆 (accepted Half Moon 3/5 on the final pass).

## Sample judgments
- 半人马座 → Sagittarius (3/5). It was rejected on the first pass; on the "centaur" intent search I accepted it because Sagittarius is drawn as a centaur.
- 南北朝 / 南唐 / 南朝 / 南朝梁 / 南燕 → Pagoda (3/5, a dynasty stand-in).
- 半死 / 半条命 → Heavy, a weighed-down person (3/5).
- 南岛民族 → Island On Water (3/5).

## Worth a human look (weak accepts, 3/5)
- 半生不熟 → Banana (as underripe fruit)
- 半岛 → Lighthouse
- 南海子 → Compass (2/5, accepted as a harmless place-name stand-in)
- 协力车 → Bicycle (it is not a tandem)
- City-name rows → a generic City icon: 南京, 南京市, 南充市, 南宫市, 南宁市, 南平市, 南明区, 南沙区, 南港区, 南票区

## Guardrails
- discoverable_without_level = 0
- reviewed fields written since the run start = 0 (icons write no validatable field)
- I did not run the clusterer, so this round could not create new cross-row drift.

## Content-policy drops
None. 半开门 has a "fig. prostitute" secondary sense, but its primary sense (a half-open door) was the one I judged, with an Open Door icon.
