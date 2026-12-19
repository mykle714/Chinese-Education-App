# Oracle run 20261208T143236Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4` (zh only; the refresh scope belongs to another worker).
- **Backup:** `server/backups/det-20261208T143236Z-20261208T143236Z-shard-2-4.sql.gz`. A later shard's backup has since pruned it (KEEP=1 is shared across shards).
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--full --shard=2/4` returned **0 prompts across 0 scripts**.
- **Batch:** 风平浪静, 风浪, 食欲, 体认, 一席之地, 主席, 乱穿马路, 事不关己, 休伦湖, 休士顿, 休宁县, 休止, 入席, 全休, 冷藏箱, 列席, 创巨痛深, 向壁虚构, 国家主席, 坐席, 安分守己, 巨嘴柳莺, 巨流, 巨细, 巨蛇尾
- **Verification (§5):** no validator-approved or flagged field was overwritten (0 rows); discoverable rows without a level = 0; orphaned breakdown senses corpus-wide = 0; the batch has 0 rows missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown or difficulty.
- **Usage at end:** weekly_all 43% (resets 2026-12-14). The five-hour window is not open.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; applied anyway).

## Items for human review
- **⚠ Malformed pinyin (reported, not fixed):** 向壁虚构 is stored as `xiàng bì xū goù`; it should be `gòu`.
- **§3c drops:** none.
- **Long definitions:** the reviewer rejected some of the first drafts, and the opus retries were picked.
- **⚠ CLUSTER REVIEW:**

  | Word | Flag |
  |---|---|
  | 主席 | "premier" is a loose cedict gloss |
  | 冷藏箱 | "reefer container" kept with "cooler" |
  | 创巨痛深 | 创 is read chuang1 |
  | 坐席 | the noun/verb split could be merged |
  | 风平浪静 | the literal/figurative split could be merged |

  Short lead glosses: 0. Multi-sense words: 坐席, 风平浪静, 风浪.
- **SHORT GLOSS REVIEW (9):**

  | Word | Short gloss |
  |---|---|
  | 事不关己 | none of my business |
  | 休伦湖 | Lake Huron |
  | 休宁县 | Xiuning County |
  | 全休 | complete rest |
  | 列席 | to sit in on |
  | 创巨痛深 | deeply distressed |
  | 国家主席 | head of state |
  | 巨嘴柳莺 | Radde's warbler |
  | 巨蛇尾 | Serpens Cauda |

- **Example sentences:** the reviewer flagged 巨细 sentence 2 as unnatural_phrasing. Opus repaired it, and the repair was re-segmented and re-tagged.
- **Seg-audit splits stored:** 家小, 有了, 有一点, 小的, 人们, 小事, 才能, 得很.
- **⚠ BREAKDOWN SENSE REVIEW:**
  - Transliterations: 休伦湖 (休, 伦), 休士顿 (休, 士, 顿) and 休宁县 (休, 宁) carry best-guess senses. No character can be omitted.
  - 马 in 乱穿马路 and 家 in 国家主席 are bound parts of 马路 and 国家.
  - 席 in 主席 is metonymic.
  - 分 in 安分守己 means one's lot.
- **Classifier:** 休伦湖 got 个. A lake proper noun arguably takes no classifier, so this is worth a look.

## Samples
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 主席, 国家主席 | 位 |
  | 冷藏箱 | 个 / 台 |
  | 巨嘴柳莺 | 只 |
  | 巨流 | 股 |
  | 风浪 | 场 |
  | 休伦湖, 坐席 | 个 |

  The other 17 words take no classifier.
- **Elaborations:** 14 were written, and the validator accepted all 14. 11 words got no note. Examples:
  - 向壁虚构: “Face wall, falsely build”: a Han scholar's jibe at forgers who made up ancient texts while staring at a blank wall.
  - 休士顿: Chosen for sound, to spell out “Houston”.
- **Example sentences:** 3 per word, 75 total. Examples: 小船在风浪中摇来摇去 / 你能列席明天的董事会吗
