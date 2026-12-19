# Oracle run 20261208T224714Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T224714Z-shard3-r2247.sql.gz` (since pruned by a later shard's backup; KEEP=1 is shared)
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; the §3 refresh is skipped for this worker role)
- **Batch (25):** 微囊, 快闪, 打响, 折寿, 放还, 新欢, 旅大, 旅居, 旅检, 旅舍, 旅行社, 旅费, 旅游团, 旅游业, 旅长, 旅顺港, 族灭, 星际旅行, 会奖旅游, 木琴, 权充, 款伏, 欢度, 欢聚, 欢送会
- **Dropped:** none. No content-policy concerns. 族灭 (an old punishment that executed a whole clan) is written clinically.

## Steps
| Step | Result |
|---|---|
| A1.5 reading check | All readings are the standard ones |
| numbered-pinyin → frequency-score | applied. HSK3: 旅行社. HSK4: 旅费, 旅游团, 旅游业, 欢送会. HSK5: 快闪, 打响, 新欢, 旅居, 旅舍, 木琴, 欢度, 欢聚. Everything else is HSK6. Word frequency 4: 旅行社, 旅费, 旅游团, 欢送会. Word frequency 1: 族灭, 款伏 |
| cluster-definitions | applied. Four words got 2 clusters each: 快闪 (flash mob / leave in a flash), 打响 (open fire / get off to a success), 放还 (release / put back), 款伏 (admit guilt / obey) |
| long-definitions | 25 applied. 折寿's was trimmed to fit the 200-char cap |
| longdef-citations | 0 prompts, stamped by an apply run |
| example-sentences | all 25 words written. The reviewer replaced 打响 #0. 6 segment splits stored across 6 of 72 audited sentences |
| classifier | 微囊 粒/颗, 快闪 场/次, 新欢 个, 旅舍 家/间, 旅行社 家, 旅费 笔, 旅游团 个/支, 旅长 位/名, 木琴 架/把, 欢聚 次, 欢送会 场/次/个. The other 14 store `[]` |
| breakdown-senses | 25 updated |
| breakdown-elaboration | 11 notes, all accepted by the validator. 14 got null (微囊, 放还, 旅居, 旅检, 旅舍, 旅行社, 旅费, 旅游团, 旅游业, 权充, 款伏, 欢度, 欢聚, 欢送会) |
| superposition | 0 prompts (41 characters already current), stamped by an apply run |

## Review lines
- **Pinyin defect (pre-existing, corpus-wide, not fixed):** 折寿 is stored as "zhé shoù"; numberedPinyin is correct. This is the same "ou" defect noted in earlier rounds.
- **Segmenter splits place names:** 大连 became 大|连 and 西藏 became 西|藏. The seg-audit can only split segments, never merge them.
- **Tagger senses omitted where nothing fit:** 有了, 连 (in 大连), 一家 (a/one), 王 (the surname).
- ⚠ CLUSTER REVIEW:
  - 星际旅行: the source lists only Star Trek, so the literal "interstellar travel" sense is missing.
  - 款伏: thin attestation.
- ⚠ SHORT GLOSS REVIEW: 快闪 "to vanish quickly", 打响 "to make a hit".
- ⚠ BREAKDOWN SENSE REVIEW:
  - 旅大 and 旅顺港: place-name syllables got the closest available label.
  - 款 in 款伏 means "sincerely", and no cluster has that label.
- No SENSE RENAMED or SENSE SPLIT lines.

## Convergence & promotion
- The planner re-run over the batch (`--shard=3/4`) returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: Considered 25 | **Promoted 25** | Not ready 0.

## Verification (§5)
- Batch: 25 rows, all discoverable, required nulls 0, freq drift 0
- discoverable_without_level: 0
- Validator overwrites: 0
- Orphaned breakdown senses: 0
- Corpus discoverable: 45597. That count includes parallel workers and is a moving subset.

## Samples
- 旅顺港 (origin): "“Journey smooth port”: named in 1371 when Ming troops landed here after a smooth sea crossing."
- 新欢 (image): "“New joy”: old love poems called a lover one's “joy”, so this is a fresh romance."
- 木琴 (image): "“Wood instrument”: like Greek “xylophone”, “wood sound”, named for its wooden bars."

## Usage at end
- weekly_all 51% (resets 2026-12-14T01:00Z). five_hour was not reported, so the run was not parked.
