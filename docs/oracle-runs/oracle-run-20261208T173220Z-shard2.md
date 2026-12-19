# Oracle run 20261208T173220Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4` (zh only; the refresh scope belongs to another worker).
- **Backup:** `server/backups/det-20261208T173223Z-20261208T173220Z-shard-2-4.sql.gz`. It may later be pruned by another shard's backup (KEEP=1 is shared across shards).
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--shard=2/4 --full` returned **0 prompts across 0 scripts**.
- **Batch:** 自己人, 虚己以听, 行李箱, 视同己出, 解构, 语音信箱, 调休, 身不由己, 办酒席, 退休, 巨子, 集油箱, 电冰箱, 音箱, 风箱, 黑箱, 点穿, 乳猪, 保税, 内径, 原子半径, 周三径一, 周径, 商税, 土猪
- **Verification (§5):**
  - Discoverable rows without a level = 0.
  - Validations created since the round started = 0, so no validator-approved or flagged field was touched.
  - The corpus-wide drift probes, run with the manifest's own SQL: `breakdownSenseOrphan` = **0** and `sentenceSenseOrphan` = **0**. The previous round counted 9 breakdown orphans, so the refresh worker's `--reconcile` appears to have cleared them.
  - All 25 batch rows are `discoverable`.
- **Usage at end:** weekly_all 46%.

## Steps run
The planner named the zh manifest, and the steps ran in manifest order:
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions (8 apply links)
- long-definitions
- longdef-citations
- example-sentences
- breakdown-senses
- breakdown-elaboration
- superposition-groups: 0 prompts. It was applied anyway, and all 25 rows are complete.

After those steps, the planner re-run surfaced classifier (18 nouns). After that apply, the planner re-run returned 0.

## Items for human review
- **⚠ Malformed pinyin (reported, not fixed):** 解构 stores 构 as `goù`; it should be `gòu`. This is the same corpus-wide 构 defect reported in the earlier rounds.
- **⚠ CLUSTER REVIEW:**
  - 周三径一: this is a classical-mathematics idiom. Tagging it as pos `noun` was a judgement call.
  - 巨子: "an authority / leader" was kept in the same "giant of a field" sense as "tycoon / prominent figure".
  - 黑箱: "black box" is ambiguous between the flight recorder and the opaque system. It was placed with the opaque-system sense.
  - 行李箱: "baggage compartment / overhead bin" was kept separate from the car trunk. They could arguably merge.
  - 身不由己: "circumstances beyond one's control" was split from "involuntary actions (in spite of oneself)". They could arguably merge.
  - 音箱: "sound box" is ambiguous between a loudspeaker cabinet and an instrument's resonating body. It was placed with the speaker sense.
- **SENSE RENAMED:** the 箱 cluster "box; trunk; chest" was renamed to "box" again. The label was carried forward and no orphans resulted.
- **SHORT GLOSS REVIEW:** these lead glosses were shortened:

  | Word | New gloss |
  |---|---|
  | 保税 | bonded |
  | 周三径一 | pi taken as three |
  | 虚己以听 | listen open-mindedly |
  | 视同己出 | treat as own child |
  | 调休 | swap a day off |
  | 身不由己 | beyond one's control (the involuntary sense got "in spite of oneself") |
  | 退休 | to retire |
  | 音箱 | speaker (the resonating-chamber sense got "sound box") |
  | 点穿 | to lay bare |
- **⚠ BREAKDOWN SENSE REVIEW:**
  - 原子半径: 原子 means "atom" (literally "original particle"). 原 got "original / former", the nearest label, and 子 got "noun suffix".
  - 周三径一: 周 means circumference here. It got "circuit / to go around"; 一 got "one".
  - 土猪: the aardvark is literally an "earth pig" because it digs burrows, so 土 got "earth, soil".
  - 行李箱: 行李 means luggage, from "a traveller's belongings", so 行 got "trip, journey".
  - 视同己出: 己出 means "born of oneself". 出 got "to go out, come out", the nearest label to "be born".
- **Example sentences:**
  - The reviewer rejected one 自己人 sentence. It was repaired and then accepted.
  - Seg-audit splits stored: 一周, 好在, 进口商, 较大, 家的 (×2), 后退.
- **§3c drops:** none.

## Samples
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 乳猪 | 头 / 只 |
  | 土猪 | 只 / 头 |
  | 行李箱 | 个 / 只 |
  | 电冰箱 | 台 / 个 |
  | 音箱 | 个 / 台 / 只 |
  | 风箱 | 个 / 只 |
  | 巨子 | 位 / 个 |
  | 语音信箱, 集油箱, 黑箱 | 个 |

  The abstract nouns, the measurements and 自己人 take no classifier. These are 保税, 内径, 原子半径, 周三径一, 周径, 商税, 解构 and 调休.
- **Elaborations:** 22 were written and 3 words got no note (商税, 行李箱, 点穿). The validator rejected two drafts:
  - 内径 was rejected as `restates_definition`. It was retried as no note.
  - 周径 was rejected as a `factual_error`: the draft glossed 径 as "measure". It was rewritten as "Around-diameter" and accepted.

  Examples:
  - 土猪: “Earth pig”: a pig-snouted animal that digs burrows in the soil.
  - 虚己以听: “Empty yourself to listen”: set your own views aside so you can truly hear others.
