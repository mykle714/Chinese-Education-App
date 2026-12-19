# Oracle run 20261205T123214Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation; no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T123214Z-20261205T123214Z-shard2-new.sql.gz` (taken at round start; it has since been pruned by shard 3's backup, because the shared KEEP=1) |
| Batch | 奥康内尔, 威斯康星, 安康, 富贵, 富贵病, 宝贵, 对抗者, 小康社会, 康保县, 康巴藏区, 康康舞, 康德, 康乐, 康生, 建康, 从此, 志不在此, 成熟分裂, 所多玛, 承载量, 抗压, 抗战, 抗日战争, 抗母, 抗争 |
| Content-policy drops | none |
| Promote | 25 considered, 25 promoted, 0 not ready |
| Corpus | 38,941 / 114,701 zh rows discoverable (it was 38,844 at the previous shard-2 round). This is a moving subset: other shards are also promoting. |
| Usage | weekly_all 58% at both start and end of the round, no override |

## Promoted (id → difficulty)
奥康内尔 29542→6 · 威斯康星 30482→6 · 安康 31798→6 · 富贵 33002→5 · 富贵病 33006→6 · 宝贵 33542→4 · 对抗者 33954→6 · 小康社会 34278→6 · 康保县 38178→6 · 康巴藏区 38186→6 · 康康舞 38190→6 · 康德 38194→6 · 康乐 38202→6 · 康生 38210→6 · 建康 38594→6 · 从此 40034→4 · 志不在此 40802→6 · 成熟分裂 43482→6 · 所多玛 43906→6 · 承载量 44922→6 · 抗压 45222→5 · 抗战 45226→5 · 抗日战争 45234→5 · 抗母 45238→6 · 抗争 45246→5

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `classifier` or `difficulty`.

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level | done for every applicable row |
| frequency-score | Scores: 4 for 宝贵, 从此 and 抗压. 3 for 威斯康星, 安康, 富贵, 富贵病, 小康社会, 康德, 康乐, 抗战, 抗日战争 and 抗争. 1 for 成熟分裂 and 抗母. Every other word scored 2. |
| cluster-definitions, long-definitions, longdef-citations | 25/25 each. Multi-cluster words: 奥康内尔 (surname / Daniel O'Connell), 宝贵 (valuable / to treasure) and 康乐 (recreation / healthy and happy / peace and happiness). longdef-citations captured 0 prompts and stamped. |
| example-sentences | 25 updated after 3 sentence links. 安康's sentence 2 was rejected and rewritten as 春节到了，祝大家新年【安康】！ (the "good health" noun). The validator accepted the rewrite. **Seg-audit fixes** (segments that straddled a word boundary): 布建/成了 in 宣布建成了, 三七 in 一九三七, 人们 in 工人们, 才能 in 国家才能长久. |
| classifier | 4 words got one: 对抗者 名, 康康舞 支, 抗战 场, 抗日战争 场. The other 21 got `[]`. |
| breakdown-senses | 25/25. No character was left out of the assignments. |
| breakdown-elaboration | 11 notes, all accepted by the validator. **Sound:** 奥康内尔, 威斯康星, 康巴藏区, 康康舞, 康德, 所多玛, 抗母. **Image:** 富贵病, 成熟分裂. **Origin:** 小康社会 (an ancient phrase revived by Deng Xiaoping) and 建康 (renamed from 建业 in 313 to avoid a Jin emperor's taboo name). The other 14 words got no note. |
| superposition-groups | 0 prompts (all 48 characters were already current); apply was run and 25/25 word rows are complete |

## ⚠ Defects shipped (reported, not hand-edited)
- **Two flawed long definitions slipped past review.** The script that sent my long-definition review answers selected the wrong prompts: it searched `json.dumps(system)`, where quotes are escaped. The rejections I had written for these two were never sent, so both drafts were accepted:
  - 康乐 (id 38202), sense "peace and happiness": the text opens with "An old way of describing …" (meta phrasing).
  - 抗母 (id 45238): the text mentions "the English letters".

  Re-run long-definitions with `--force --words=康乐,抗母`, or have a validator flag them.
- **抗母 example sentence 2** uses ASCII quotes (`以前有人把".com"读成"点抗母"。`), so the segmenter split it into `"` `.` `c` `o` `m` tokens. This is minor.
- **Tone defect in the source data:** 奥康内尔 (id 29542) has numberedPinyin `Ao kang1 nei4 er3`. 奥 has no tone number; it should be `ao4`. The pinyin shows as "ao kāng nèi ěr".

## For a human to double-check
- **CLUSTER REVIEW:**
  - 奥康内尔: the tone defect above, and whether "the surname" and "Daniel O'Connell" should be separate senses.
  - 康乐: "healthy and happy" and "peace and happiness" might be one sense.
- **SHORT GLOSS REVIEW:** 奥康内尔 → "Daniel O'Connell".
- **Other short glosses:**
  - 富贵病 → "rich man's ailment"
  - 小康社会 → "well-off society"
  - 康保县 → "Kangbao County"
  - 康巴藏区 → "Kham region"
  - 康德 → "Immanuel Kant"
  - 康生 → "Kang Sheng"
  - 志不在此 → "aims lie elsewhere"
  - 成熟分裂 → "meiosis"
  - 抗战 → "war of resistance"
  - 抗日战争 → "War against Japan"
  - 建康 → "old name for Nanjing"
  - 抗母 → "com, as in dot-com"
  - 抗压 → "to withstand stress"
- **BREAKDOWN SENSE REVIEW** (the closest candidate was used where no exact one existed, or the characters are phonetic):
  - Transliterations: 奥康内尔, 威斯康星, 康巴藏区 (巴), 康康舞, 康德, 所多玛, 抗母
  - Names: 康保县, 康生, 建康
  - 小康社会: 小 and 会
  - 成熟分裂: 成
  - 抗日战争: 日 means Japan here, but there is no such candidate, so "the sun" was used; 争 was also used without an exact candidate.
