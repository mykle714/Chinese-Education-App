# Oracle run 20261202T001829Z — shard 1/2, zh, NEW

- **Scope:** `--new --shard=1/2`, zh only (NEW worker; no `--discoverable` work).
- **Backup:** `server/backups/det-20261201T234712Z-shard1-2.sql.gz`.
- **Batch (25):** 数模, 文莱, 文部省, 普莱斯, 曲麻莱县, 本就, 本省人, 东三省, 核模型, 业务模式, 标准模型, 模, 模因, 模压, 模式标本, 模形, 模数, 模板, 模特儿, 模组, 模里西斯, 欧莱雅, 毒奶, 江西省, 河北省
- **Result:** 25/25 promoted. The convergence planner re-run reported 0 prompts across 0 scripts.
- **§3c drops:** none.
- **Usage at end:** session 28%, weekly_all 53%.

## Scripts run (in planner order)
parts-of-speech → word-forms → hsk → frequency-score → cluster-definitions → process-definitions → long-definitions → longdef-citations → example-sentences → classifier → breakdown-senses → breakdown-elaboration → superposition-groups (0 prompts; the apply stamped 24/24 multi-char rows).

## §5 verification
| Check | Result |
|---|---|
| Batch rows missing an enrichment column | 0 (模 is single-char, so it has no breakdown) |
| Validated fields overwritten | 0 |
| `discoverable_without_level` | 0 |
| Corpus-wide breakdown-sense orphans | 0 |

## Levels and frequency
- **HSK level:** 模特儿 is 4. 本就, 业务模式, 模 and 模板 are 5. The other 20 words are 6.
- **frequencyScore:**
  - 4: 模特儿
  - 3: 本就, 东三省, 模板, 欧莱雅, 江西省, 河北省
  - 2: 文莱, 普莱斯, 本省人, 业务模式, 模, 模因, 模组, 毒奶
  - 1: the rest
- **Multi-sense clusters:**
  - 模: model / pattern; mold / die (mú); to imitate
  - 本省人: local of this province; native Taiwanese (pre-1945 Han)
  - 毒奶: tainted milk; jinx from over-praising (slang)
  - 模板: template; formwork

## Review notes
- **Cluster review flags:** 模 and 模板, both for the mó/mú reading split. No SENSE RENAMED or SENSE SPLIT lines were printed.
- **Short-gloss flags:** 文部省 (repaired), 曲麻莱县, 东三省, 标准模型, 模式标本, 模特儿, 模组, 欧莱雅, 江西省, 河北省, 本省人 ×2, 毒奶 ×2.
- **Example sentences (25 updated, 0 failed):**
  - 模's sentences lean on compounds (楷模, 模仿); only one uses a standalone 模 (倒进模里).
  - Some taggings are poor fits:
    - 一家 was tagged "a school or group".
    - 石家庄 was split into 石/家/庄 and its pieces tagged with literal senses.
    - 本省人 and 毒奶 got a sense although no candidate list was shown; the apply accepted it.
  - Segment exceptions: 4 tokens in 4 of 75 sentences (里加, 人们 inside 工人们, 着边, 坏了).
- **Classifiers:**
  - With a classifier (9): 模特儿 [个,位,名]; 本省人 [个,位]; 模板 [块,个]; 模式标本 [件,个]; 核模型 [种,个]; 业务模式 [种]; 模因, 模形, 模组 [个].
  - The bare [个] on the last three is arguably generic.
  - The other 16 words have none.
- **Breakdown-sense gaps:**
  - The transliteration characters are forced onto semantic labels, because no phonetic sense label exists. This affects 文 (文莱), 曲/麻 (曲麻莱县), 模/里/西 (模里西斯) and 欧 (欧莱雅). Each one carries a reviewNote.
  - In 数模 and 模数, 模 abbreviates 模拟 "analog"; "model / pattern" was the closest label.
- **Breakdown elaboration:**
  - 17 notes written: 6 image, 4 origin, 7 sound. 7 words got null (本就, 核模型, 业务模式, 标准模型, 模压, 模形, 模组).
  - 毒奶's first draft invented a "feeding poison" simile. It was rewritten to the real gamer-slang origin (奶 = to buff/heal a teammate) and accepted.
  - Tooling note: answering by headword (`Word:`) matched both the drafter and the reviewer prompt for 毒奶. That overwrote the draft with a verdict, and the parse failed (undecided, not stamped). This was fixed by answering by promptId.
