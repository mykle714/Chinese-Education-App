# Oracle run 20261205T183210Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (id % 4 = 2) |
| Batch (25) | 泡菜, 泡货, 洞, 洞口县, 洞察, 洞见, 温盐环流, 火把, 灯泡, 发泡, 破洞, 磨起泡, 祖先, 祖居, 祖母, 祖马, 祖鸟类, 积祖, 空洞无物, 紧, 紧密相联, 紧巴, 紧急状态, 罪刑, 老鼠洞 |
| Backup | `server/backups/det-20261205T183215Z-20261205T183210Z-shard2-new.sql.gz` (taken at round start; since pruned by shard 0's backup because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 64.4% (resets 2026-12-07 01:00 UTC) |

## Steps run
Enrichment, in manifest order:
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions
- long-definitions (reviewer chain)
- longdef-citations (0 prompts; stamped)
- example-sentences (25/25: generate → reviewer → retry → seg-audit → tagger)
- classifier (25)
- breakdown-senses (23/23)
- breakdown-elaboration (23)
- superposition-groups (0 prompts; applied to stamp; all 42 characters were already current)

## Levels
| Level | Words |
|---|---|
| 4 | 泡菜, 洞, 灯泡, 祖母, 紧 |
| 5 | 火把, 破洞, 祖先, 紧急状态, 老鼠洞 |
| 6 | 泡货, 洞口县, 洞察, 洞见, 温盐环流, 发泡, 磨起泡, 祖居, 祖马, 祖鸟类, 积祖, 空洞无物, 紧密相联, 紧巴, 罪刑 |

## §5 verification
- Validations created since the run started: **0**. All batch words were new, so none carried a validation.
- discoverable_without_level (corpus-wide): **0**
- Batch: 25/25 discoverable, 0 with no level.
- Cross-row drift (corpus-wide, from the planner): sentenceSenseOrphan **35**, breakdownSenseOrphan **11**. None of it is in this batch.
- Corpus: 39,524 of 114,701 zh rows are discoverable. This is a moving subset.

## Long definitions
- The self-review rejected the first drafts of 泡菜 (over the length cap), 祖母, 紧巴 and 发泡. Each retry won.

## Example sentences
- **Rewrites:**
  - 洞 → 这里是【洞】拐，听到请回答。 (the numeral sense "zero (spelling out numbers)")
  - 老鼠洞 → 他尴尬得恨不得找个【老鼠洞】钻进去。
- The reviewer accepted the repair of 磨起泡's sentence 3.
- **Seg-audit flags:** 盖上 (膝盖), 家的 (×2), 网上 (渔网上), 里加 (面里加), 得很 (写得很), 年前 (十年前), 明了 (写明了).

## Classifier
| Word | Classifiers |
|---|---|
| 泡菜 | 坛, 碟 |
| 洞 | 个 |
| 火把 | 支, 把 |
| 灯泡 | 个, 只 |
| 破洞 | 个, 处 |
| 祖先 | 位 |
| 祖居 | 座, 处 |
| 祖母 | 位 |
| 老鼠洞 | 个 |

The other 16 words got none.

## Breakdown elaboration
- **Image notes (9):** 泡菜, 泡货, 洞察, 洞见, 火把, 灯泡, 祖母, 积祖, 空洞无物. The validator accepted all of them.
- **Sound note (1):** 祖马 (Zuma).
- **No note (13).**

## Items for human review
- **Cluster review flags:** 洞, 灯泡, 发泡, 祖鸟类, 积祖, 紧 (×2).
- **紧 SENSE SPLIT:** splitting "tight; to tighten" orphaned some sentence-sense pointers elsewhere. `backfill-example-sentences.js --reconcile` for the affected hosts is the discoverable worker's job. 紧 SENSE RENAMED was carried forward.
- **Breakdown-senses review notes:**
  - 泡 in 泡货: pāo "light and bulky"; no cluster fits.
  - 洞 in 洞口县: place name.
  - 环 in 温盐环流
  - 把 in 火把
  - 马 in 祖马: transliteration.
  - 巴 in 紧巴: suffix.
  - 老 in 老鼠洞: familiar prefix.
- **Tagging:**
  - The tag for 出门 in 在紧急状态下，晚上不许出门 hit NOSENSE in the spec helper. Spot-check that sentence's senseDict.
  - 洞 in the 洞拐 sentence was tagged as a numeral with no sense index, because the target has no candidates.
