# Oracle run 20261202T022042Z — shard 1/2, zh, NEW

- **Scope:** zh `--new`, shard 1/2 (id % 2 = 1). The `--discoverable` scope was skipped by role.
- **Backup:** `server/backups/det-20261202T014711Z-shard1-new.sql.gz`
- **Batch (25):** 莱里达, 莱阳市, 万博省, 装模作样, 制模, 规模经济, 说干就干, 豆奶, 超级名模, 车模, 配方奶, 酸奶, 酸奶节, 阿奶, 阿德莱德, 雪佛莱, 雪莱, 非模态, 飞行模式, 马奶酒, 不丹, 不由分说, 丹, 丹尼, 丹尼尔
- **Outcome:** every script ran to 0 pending, the planner re-run reports **0 prompts across 0 scripts**, and **25/25 were promoted** (dry run first, then `--apply`; 0 not ready).
- **Usage at end:** session 55%, weekly 55%.
- **§3c drops:** none.

## §5 verification
| Check | Result |
|---|---|
| Newly discoverable rows missing a required field | 0. 丹 has `breakdown` NULL because it is a single character, so the step does not apply. |
| Reviewed field moved | 0 |
| `discoverable_without_level` | 0 |
| `rows_with_orphaned_sense`, corpus-wide | 0 (no rise) |

## A1.5 cedict reading check
All 25 words have a single reading, so nothing changed.

## Defects for human review (not fixed)
- **豆奶:** the displayed pronunciation is "doù nǎi" (misplaced diacritic). The numbered pinyin is correct.
- **阿德莱德:** the tone on 阿 is missing; the cluster reading was set to a1.
- **装模作样:** the lead gloss is duplicated.
- **车模:** the sense order is auto-show model, then model car.
- **丹:** the cluster tiebreak answer was "2", which was skipped, so the senses keep their array order.
- **Breakdown senses:** transliteration characters were forced onto semantic senses because no phonetic label exists:
  - 丹 in 不丹, 丹尼 and 丹尼尔
  - 尔 in 丹尼尔
  - 里 and 达 in 莱里达
  - 万 and 博 in 万博省
  - 德 in 阿德莱德
  - 雪 and 佛 in 雪佛莱
  - 雪 in 雪莱

  Every one carries a reviewNote. 奶 has no "grandmother" sense (阿奶).
- **Segmentation:** in the 酸奶节 sentence, 拉萨 is still split 拉 / 萨, because the audit can only split, not merge. The audit split these segments:

  | Sentence | Split segment |
  |---|---|
  | 他这个人说干就干 | 个人 |
  | 放假的时候 | 假的 |
  | 改成了非模态的 | 成了 |
  | 才能大量生产 | 才能 |
  | 人们常用丹来 | 常用 |
  | 你觉得当超级名模 | 得当 |
  | 享受到规模经济 | 受到 |
  | 让他用温水 | 他用 |

## Reviewer rejections
- **Long definition:** 丹, 豆奶, 阿奶 and 丹尼 were each won by the revision.
- **Example sentences:**
  - 不丹 #0, 丹 #0 and 丹 #1 were rewritten.
  - 丹 #1 is now "老中医给了他一粒【丹】，让他用温水服下。".
- **Breakdown elaboration:** 车模 was rejected (restates_definition) and repaired to no note.

## Classifiers
| Word | Classifiers |
|---|---|
| 丹 | 粒 / 颗 |
| 豆奶 | 杯 / 瓶 / 盒 |
| 超级名模 | 位 / 名 |
| 车模 | 位 / 名 / 个 |
| 配方奶 | 罐 / 瓶 / 杯 |
| 酸奶 | 杯 / 瓶 / 盒 |
| 酸奶节 | 届 |
| 阿奶 | 位 |
| 雪佛莱 | 辆 |
| 马奶酒 | 碗 / 杯 / 坛 |

The other 15 words got none.
