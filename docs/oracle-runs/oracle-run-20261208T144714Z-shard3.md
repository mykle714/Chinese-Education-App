# Oracle run 20261208T144714Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T144714Z-20261208T144714Z-shard3-new.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4 --limit=25` (zh only; §3 refresh skipped per worker role)
- **Batch (25):** 公猪, 口径, 地税, 报税表, 增, 增光, 增加, 增城区, 增大, 增广, 增产, 增速, 增量参数, 增防, 展评, 径自, 径道, 微径, 征税, 抗税, 收税, 书评, 江猪, 测评, 烟径

## Steps
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array | applied |
| parts-of-speech, word-forms, hsk-level, frequency-score | applied |
| cluster-definitions | 25 updated |
| long-definitions | 25 updated (增防/微径/烟径 rejected for register commentary, rewritten) |
| longdef-citations | 0 prompts |
| example-sentences | 25 updated; segment exceptions 6 tokens / 5 of 72 sentences; 1 sentence flagged + rewritten (增 S1) |
| classifier | 8 with / 17 without — 公猪 头; 报税表 张/份; 增量参数 个; 径道/微径/烟径 条; 书评 篇; 江猪 头/只 |
| breakdown-senses | 23 updated |
| breakdown-elaboration | notes on 增光, 径自, 江猪, 烟径; rest null |
| superposition | groups for 增, 径; 25/25 complete |

## Review lines
- CLUSTER REVIEW: 地税 split local tax / land tax; 增城区 proper noun; 增速 growth-rate sense first; 径道 path vs shortcut; 口径 "official line" first.
- ⚠ BREAKDOWN ELABORATION REVIEW: 口径 — draft restated the definition; nulled on repair.
- No SENSE SPLIT / SENSE RENAMED lines.

## Convergence & promotion
- Planner re-run over batch: **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: Considered 25 | Promoted 25 | Not ready 0.

## Verification (§5)
- Validations touched by this round: 0
- discoverable_without_level: 0
- Batch rows with null required enrichment: 0 (25/25 discoverable)
- Breakdown-sense orphan drift (corpus-wide): 0 — no rise

## Usage at end
- weekly_all 43% (resets 2026-12-14T01:00Z); five_hour window not open.
