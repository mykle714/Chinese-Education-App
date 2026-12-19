# Oracle run 20261205T003212Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T003214Z-20261205T003212Z-shard2-new.sql.gz`, taken at round start |
| Batch | 三聚体, 五毛特效, 低烧, 低聚物, 全聚德, 功效, 失效, 建文帝, 弹跳, 后效, 心跳, 心惊肉跳, 效价, 效果图, 效用, 时效, 有效日期, 浮上, 浮冰, 浮力, 浮动, 浮土, 浮小麦, 浮岩, 浮生六记 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Corpus | 37,809 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress and other shards are promoting too. |
| Content-policy drops | none |
| Usage | weekly_all is at 46% at the end (45% at the start). |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift: **0**
- Batch: 25/25 discoverable, and none of partsOfSpeech / longDefinition / exampleSentences / frequencyScore / breakdown / difficulty is null.

## Step outcomes
| Step | Result |
|---|---|
| clusters | 25 done. Six words have several clusters: 时效 has 4; 浮动 has 3; 效价, 效用, 浮上 and 浮土 have 2 each. |
| long-definitions | 25 accepted. Three drafts were trimmed under 200 chars before submission. The parenthetical gloss for 浮生六记 was fixed. |
| example-sentences | 25 done, 75 sentences; converged to 0 prompts. The seg audit fixed these splits: 高地, 得很, 成了, 好去, 新政, 修好, 都会, 坏了, 家当, 经过, 服药, 才能. |
| classifier | 9 with a classifier: 三聚体 个; 低聚物 种; 全聚德 家; 效果图 张/幅; 浮冰 块/片; 浮土 层; 浮小麦 粒; 浮岩 块; 浮生六记 本/部. The other 16 have none. |
| breakdown-senses | 25 updated, 0 skipped |
| breakdown-elaboration | 7 notes accepted by the validator: 五毛特效, 全聚德, 建文帝, 心惊肉跳, 浮土, 浮小麦, 浮生六记. The draft for 浮力 was rejected as `restates_definition` and repaired to no note. The other 17 are transparent compounds with no note. |
| superposition-groups | 0 prompts; apply run, 25/25 complete |

## Known defects
- **Plural nouns stored as singular (first sentence only).** A bug in the oracle's tagger helper (`/tmp/s24o/tagi.py`) silently parsed `noun::p` as singular. Because of it, the tags on these nouns in each word's FIRST example sentence carry `number: singular` where the sentence uses them as plurals: 细胞, 五毛特效, 人, 后效, 几天, 农民, 海豹, 油价. The fault is in that minor metadata only; the sentences and glosses are correct. The helper was fixed before sentences 2–3 were tagged, so those tags are right. A targeted re-tag would need a `--stale`/`--force` example-sentence pass on the hosts, which regenerates the sentences, so it was not done.

## For a human to double-check
- **后效 pinyin** is displayed as "hoù" (the tone mark is on the u). This is a pre-existing data quirk and was left untouched.
- **Breakdown sense review lines:**
  - 三聚体: 体 is tagged "body" for the chemical "unit".
  - 全聚德 / 建文帝: literal senses are used for the name characters.
  - 效价: 价 is tagged "value".
  - 浮土: 浮 is tagged "superficial", meaning on the surface.
  - 浮生六记: 浮 is tagged "transient".
- **Elaboration facts to spot-check:**
  - 全聚德 is described as an auspicious name.
  - 建文 is described as a reign name meaning civil rule, in contrast to 洪武.
  - 浮小麦 is described as the light grains that float when the harvest is washed.
  - 浮生 is said to echo Zhuangzi's 其生若浮.

## Oracle disclosure
Every answer in this run was authored by the oracle (Claude, in this session), not by the API. The oracle also reviewed its own seg-audit and validator answers, so no independent reviewer checked them. All writes went through the scripts' own validators, and promotion used `promote-discoverable.js`.
