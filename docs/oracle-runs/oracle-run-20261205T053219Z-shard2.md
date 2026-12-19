# Oracle run 20261205T053219Z — shard 2/4, zh `--new`

**Outcome:** converged — the planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts and **all 24 words were promoted** to discoverable. Single-round invocation; no second round started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T053219Z-20261205T053219Z-shard2-new.sql.gz` (taken at round start; **already pruned** by the shared KEEP=1 at report time) |
| Batch | 混进, 混音, 游移不定, 爆冷门, 爆弹, 爆款, 爆破, 爆管, 爆声, 现磨, 白喉毒素, 相若, 蒙混过关, 磨, 磨光, 磨快, 磨机, 移位, 移动性, 移动电源, 移山倒海, 移情, 移民者, 移调 |
| Content-policy drops | **爆乳** (explicit-sexual) — logged in `server/logs/oracle-concerns.md`, added to `oracle-excluded-words.json` |
| Promote | Considered 24, Promoted 24, Not ready 0 |
| Corpus | 38,278 / 114,701 zh rows discoverable (moving subset — backfill in progress, other shards promoting) |
| Usage | weekly_all 50.3% (resets 2026-12-07T01:00Z), no override |

## Promoted (id → difficulty)
混进 65738→5 · 混音 65742→5 · 游移不定 66234→6 · 爆冷门 70494→5 · 爆弹 70498→6 · 爆款 70502→4 · 爆破 70518→5 · 爆管 70522→6 · 爆声 70526→6 · 现磨 72750→4 · 白喉毒素 75786→6 · 相若 77322→6 · 蒙混过关 78154→6 · 磨 79354→4 · 磨光 79358→5 · 磨快 79374→5 · 磨机 79382→6 · 移位 80738→5 · 移动性 80746→5 · 移动电源 80750→4 · 移山倒海 80754→6 · 移情 80758→6 · 移民者 80770→5 · 移调 80774→6

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 24/24 discoverable; no nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `difficulty`. Only null `breakdown` is 磨 (single char — correct).
- Orphaned-sense drift: **0** (no SENSE SPLIT lines).

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | done; converged |
| cluster-definitions | done (see review lines) |
| long-definitions + citations | 24 updated (3 via the retry link); citations 0 prompts, stamped |
| example-sentences | 24/24; 2 flagged → 2 repaired. Replaced: 爆破 (noun "dynamite" → blasting act: 工人们正在山上进行【爆破】…), 爆冷门 (谁也没想到，这次比赛会【爆冷门】。). **Seg-audit fixes** (straddling segments re-split): 害人, 坏了, 成了 ×3, 人们 (工人们 ×2), 好去 (最好去), 不快 (刀不快了), 得很 |
| classifier | 24 updated; 8 with classifier: 爆弹 颗/枚, 爆款 款, 爆管 个/根, 爆声 声, 磨 盘, 磨机 台, 移动电源 个/块, 移民者 个/位/名 |
| breakdown-senses | 23 updated, 0 failed |
| breakdown-elaboration | 12 notes (validator-accepted): 混进, 游移不定, 爆冷门, 爆款, 爆管, 白喉毒素, 相若, 蒙混过关, 磨光, 移山倒海, 移情, 移民者. 8 no-note drafts (混音, 爆弹, 爆破, 爆声, 磨快, 磨机, 移位, 移动性). 3 drafts flagged restates_definition and repaired to no note (现磨, 移动电源, 移调) |
| superposition-groups | 0 prompts; apply run, 23/23 complete |

## For a human to double-check
- **CLUSTER REVIEW:** 爆冷门 — "a breakthrough" split into its own cluster. 磨 — mò4 "grindstone / turn round" senses; "to insist" grouped with "pester"; "to die out" (= 磨灭) kept; possible mó/mò tone mix-up across clusters. 移位 — "translocation" split off.
- **SHORT GLOSS REVIEW 移情:** "to redirect one's affections" → "to shift affections"; "to cultivate people's character" → "to edify".
- **BREAKDOWN SENSE REVIEW:** 爆冷门 门 → "door / gate / opening" (冷门 = long shot, figurative). 移山倒海 倒 → "to fail / topple" (no "overturn" label exists; learner sees gloss "to fail" — candidate re-cluster of 倒).

## Samples
- 爆冷门 longDefinition (noun): "A result nobody expected, usually when a weak team or unknown player beats a favorite in a game or contest."
- 蒙混过关: "To get past a check, test or inspection by tricking people or hiding a problem, so nobody notices what is wrong."
- 爆冷门 elaboration: “Burst cold door”: a “cold door” is a long shot nobody backs; it bursts open and wins.
- 白喉毒素 elaboration: “White throat poison element”: diphtheria leaves a white coating in the throat.
