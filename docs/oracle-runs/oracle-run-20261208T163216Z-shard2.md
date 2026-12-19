# Oracle run 20261208T163216Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4` (zh only; the refresh scope belongs to another worker).
- **Backup:** `server/backups/det-20261208T163218Z-20261208T163216Z-shard-2-4.sql.gz`. It may later be pruned by another shard's backup (KEEP=1 is shared across shards).
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--shard=2/4 --full` returned **0 prompts across 0 scripts**.
- **Batch:** 机箱, 横穿, 水族箱, 沉箱, 没吃没穿, 洞穿, 流水席, 为己任, 异己, 异构, 知己, 硬席, 票箱, 穿上, 穿堂风, 穿衣镜, 穿越时空, 箱, 箱根, 红胸朱雀, 红超巨星, 结构助词, 网箱, 羊穿, 联席会议
- **Verification (§5):**
  - No validator-approved or flagged field was overwritten (0 rows).
  - Discoverable rows without a level = 0.
  - Orphaned breakdown senses corpus-wide = 9, the same as at round start. The round created no new drift. These 9 rows are outside this shard's batch, and the refresh worker owns their `--reconcile`. They have now been flat across rounds, so check whether that reconcile pass is actually running.
  - Every batch row has partsOfSpeech, longDefinition, exampleSentences, frequencyScore, difficulty and classifier. Every multi-character row has a breakdown.
- **Usage at end:** weekly_all 45% (resets 2026-12-14). The five-hour window is not open.

## Steps run
The planner-named zh manifest, in manifest order. It ended with example-sentences, classifier, breakdown-senses (22 updated), breakdown-elaboration and superposition-groups. Superposition had 0 prompts and was applied anyway; 24/24 rows complete. 箱 is single-character, so the multi-character steps do not apply to it.

## Items for human review
- **⚠ Malformed pinyin (reported, not fixed):** 异构 and 结构助词 store 构 as `goù`; it should be `gòu`. This defect affects 构 across the corpus.
- **⚠ CLUSTER REVIEW:**
  - 异己: the 'non-self' sense (immunology/philosophy) was split from the 'dissident/outsider' sense. The two could arguably be merged.
  - 知己: 'to know oneself' is mostly used inside 知己知彼. It was split from the 'close friend' sense.
  - 箱根: the cedict gloss says Hakone is "on the east coast". Hakone is an inland town in Kanagawa, so the source gloss is inaccurate.
- **SENSE RENAMED:** the 箱 cluster "box; trunk; chest" was renamed to "box". The clusterer carried the new label forward to 20 sentence tags and 35 breakdown rows, and no orphans resulted.
- **SHORT GLOSS REVIEW:** these lead glosses were shortened:

  | Word | New gloss |
  |---|---|
  | 为己任 | to take on as a duty |
  | 流水席 | rolling banquet |
  | 硬席 | hard seat |
  | 穿上 | to put on |
  | 穿越时空 | to time-travel |
  | 箱根 | Hakone |
  | 红胸朱雀 | rosefinch |
  | 红超巨星 | red supergiant |
  | 结构助词 | structural particle |
  | 网箱 | net cage |

- **⚠ BREAKDOWN SENSE REVIEW:**
  - 流水席: 流 was tagged with its literal "flowing water" sense.
  - 为己任: 任 means "duty" here. The closest available label was "to appoint / take a post".
  - 箱根: this is a place-name transliteration; 根 was tagged with its literal "root" sense.
  - 红胸朱雀: 朱雀 is a bird name; 朱 was tagged with its literal "vermilion" sense.
- **Example sentences:**
  - The reviewer flagged the 知己 and 箱根 sentences. Both were repaired, and the reviewer accepted the repairs.
  - Seg-audit splits stored: 走人, 人们, 较好.
- **§3c drops:** none.

## Samples
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 箱 | 只 / 个 / 口 |
  | 机箱 | 个 / 台 |
  | 沉箱 | 个 / 座 |
  | 流水席 | 桌 |
  | 硬席 | 张 / 个 |
  | 穿堂风 | 阵 / 股 |
  | 穿衣镜 | 面 |
  | 红胸朱雀 | 只 |
  | 红超巨星 | 颗 |
  | 羊穿 | 次 |
  | 联席会议 | 次 / 个 |

  The verbs, the idioms, 异己 and 箱根 take no classifier.
- **Elaborations:** 18 were written, and the validator accepted all 18. 6 words got no note: 机箱, 没吃没穿, 硬席, 票箱, 穿上, 红超巨星. Examples:
  - 穿堂风: “Pierce-hall wind”: a breeze that passes straight through a room, in one door and out the other.
  - 羊穿: “Amniotic pierce”: short for the full term for puncturing the amniotic sac with a needle.
