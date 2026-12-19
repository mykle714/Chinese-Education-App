# Oracle run 20261203T163231Z — shard 2/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=2/4`.
- **Backup:** `server/backups/det-20261203T163231Z-shard2-4-new.sql.gz`. The shard 0 backup at 17:02 rotated it out (KEEP=1).
- **Batch (25):** 设圈套, 设法, 设计者, 试读, 读取, 读后感, 读书, 读本, 读破, 读者, 读卖新闻, 走读, 过早, 配销, 重设, 销案, 录取, 录放, 面孔, 顿河, 顿号, 风圈, 飞行记录, 饭圈, 惊呼
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 (every row has POS, long-def, 3 sentences, frequencyScore, breakdown, classifier, difficulty) |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 11% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| word-forms, hsk-level, frequency-score | 25/25 |
| cluster-definitions | 25/25 |
| long-definitions + citations | 25/25. The reviewer rejected two: 过早 (`elaborates_regional`) and 饭圈 (`complex_language`); both were rewritten and accepted. The citations step had no prompts and was applied anyway to stamp its rows |
| example-sentences | 25/25: 24 on the main chain, then 录放 on a retry after its sentence was rejected. The replacement is 用这台机器可以【录放】视频。 |
| classifier | 25. Eleven words have a classifier: 设计者 位/个/名, 读后感 篇, 读本 本/册, 读者 位/个/名, 面孔 张/副, 顿河 条, 顿号 个, 风圈 个, 飞行记录 份/条, 饭圈 个, 惊呼 声. The other 14 have none |
| breakdown-senses | 25/25, and no character was omitted. Seven picks carry review notes (see below) |
| breakdown-elaboration | 13 notes, 12 null. Sound note: 顿河. Origin notes: 读破 (Du Fu's 读书破万卷), 读卖新闻 (Edo-era yomiuri vendors). The reviewer rejected two notes: 读卖新闻, whose history wording was rewritten, and 面孔, where "face hole = its openings" was unsourced, so the repair answered null |
| superposition-groups | 0 to author (all 38 characters current); applied to stamp |

## Flags for human review
- **Data typo:** 读后感's stored pinyin is "dú hoù gǎn"; it should be dú hòu gǎn.
- **SHORT GLOSS REVIEW:** 顿号, 惊呼 and others in the batch.
- **CLUSTER REVIEW:**
  - 录取: the "to hire" sense was split off as its own cluster.
  - 风圈: the solar and lunar halos are kept as one sense.
  - 设法, 试读, 读书, 读破 and 过早 needed sense-tagged sentences.
  - 试读's gloss "to trial-subscribe" is awkward.
- **Breakdown-senses picks with no fitting candidate:**
  - 顿 in 顿河 is a transliteration of "Don".
  - 读/卖/新/闻 in 读卖新闻 were glossed literally.
  - 录 in 录取: there is no "admit / employ" sense.
  - 放 in 录放: there is no "play back" sense.
  - 走 in 走读 was tagged "leave / go".
  - 破 in 读破: its phonetic-reading sense is unrepresented.
  - 过早: its "breakfast" sense would want 早 = morning.
- **Segmentation audit** flagged cross-boundary tokens:
  - 本字 (这本字典)
  - 个人 (十个人)
  - 常用 (常用顿号)
  - 低成本 (降低成本)
  - 得很/得了 (写得很真诚)
  - 才能 (才能写出)
- **Incident (no damage):** `byword.py` maps a word's answer onto *all* of that word's unanswered prompts. During long-defs it put the reviewer-reject JSON onto the 过早 and 饭圈 author prompts as well, and 饭圈's generator failed as unparseable. The fix was to re-append the author answers keyed by promptId (the last answer wins). Only use `byword.py` when each word has exactly one pending prompt.
- **Still open from earlier rounds:** 营销, 直销, 经销商, 病毒营销 and 连销店 still tag 销 "to melt (metal)".
