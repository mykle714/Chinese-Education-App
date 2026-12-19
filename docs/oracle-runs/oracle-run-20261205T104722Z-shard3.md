# Oracle run 2026-12-05T10:47:22Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`, and it reports `0 prompt(s) total across 0 script(s)`. Not parked.
- **Budget:** weekly_all was about 55% at the start and 56% at the end. No five_hour/session window was returned. I completed one round.
- **Backup:** `server/backups/det-20261205T104722Z-20261205T104722Z-shard3-new.sql.gz`. Another shard's KEEP=1 prune has already deleted it. The surviving copy is `/tmp/s34/det-20261205T104722Z-20261205T104722Z-shard3-new.sql.gz`.
- **§5:**
  - All 24 rows were promoted, and all 24 have POS, long definition, example sentences and clusters, each stamped `oracle`.
  - Discoverable rows without a valid level, corpus-wide: 0.
  - Validations created after the round started: 0.
  - The planner showed no cross-row drift.
  - Corpus count is 38,770 discoverable of 114,701 zh rows. This is a moving subset.
- **§3c:** no drops. 初探 is still excluded.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 此 | 60067 | 4 | — | 沙威玛 | 62815 | 5 | 个/份 |
| 此外 | 60075 | 4 | — | 洛阳纸贵 | 64047 | 6 | — |
| 此时此地 | 60079 | 6 | — | 爆裂物 | 70535 | 6 | 件/个 |
| 此言非虚 | 60087 | 6 | — | 特此 | 71251 | 6 | — |
| 此路不通 | 60091 | 5 | — | 玛多 | 73091 | 6 | — |
| 此类 | 60095 | 5 | — | 玛家乡 | 73095 | 6 | — |
| 沉 | 62559 | 4 | — | 玛纳斯县 | 73115 | 6 | — |
| 沉思 | 62567 | 5 | — | 玛迪达 | 73119 | 6 | — |
| 沉没成本 | 62571 | 6 | — | 玛丽亚 | 73123 | 5 | — |
| 沉积带 | 62591 | 6 | 条 | 田鼠 | 74103 | 5 | 只 |
| 沉着 | 62599 | 5 | — | 破裂 | 78807 | 5 | — |
| 沉香 | 62611 | 6 | 块/棵 | 精于此道 | 83331 | 6 | — |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … hsk-level, frequency-score | Converged |
| cluster-definitions | Updated 24. Review note on 此路不通 |
| long-definitions | Updated 24. 此, 爆裂物 and 玛家乡 were rejected at first; the adjudicator picked the retry |
| longdef-citations | 0 prompts. Apply stamped |
| example-sentences | 24/24. The reviewer rejected the 玛家乡 sentences for using "Majia" instead of "Machia", and their rewrites passed. My own 此言非虚 sentence 2 was rewritten before I submitted it |
| seg-audit | Reported glued tokens: 定时, 不要紧, 书写, 年来, 人们, 在台 (from 在台湾) |
| classifier | 24 processed; 5 got a classifier |
| breakdown senses | Updated 21, failed 0 |
| breakdown elaboration | 15 notes, the rest null. The validator rejected my 玛家乡 draft because "Machia" is only the Wade-Giles romanization of the Chinese name; the repair passed |
| superposition | 0 prompts (all 47 chars current). Apply stamped 22/22 |

## Flags for a human
- **CLUSTER REVIEW:** 此路不通 has a short-gloss note.
- **Segmenter quirks I could not fix:**
  - 家鼠 was split into 家 + 鼠; seg-audit can only split segments, not merge them.
  - 新疆 was split into 新 + 疆.
  - Flagging 在台 leaves 台/湾 as separate tokens.
- **Breakdown senses (best guesses):** the place names and personal names (玛多, 玛家乡, 玛纳斯县, 玛迪达, 玛丽亚, 沙威玛) use placeholder character senses, each with a review note. Several other picks have notes too:
  - 沉着: 沉 → heavy, 着 → touch.
  - 成本: 成 → succeed.
  - 洛阳: 阳 → yang (principle).

## Sample content
- **Elaboration, 沉香:** “Sinking incense”: the resin-soaked wood is so dense it sinks in water.
- **Elaboration, 洛阳纸贵 (origin):** when a Jin-dynasty poem became a hit, so many copied it that Luoyang paper prices soared.
