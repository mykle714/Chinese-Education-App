# Oracle run 2026-12-15T11:17Z: shard 0/2, zh, refresh

## Session budget
| Window | five_hour | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| 11:17Z–11:24Z | null (no open window) | 19.8% → 19.8% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch printed `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` → **"0 prompt(s) total across 0 script(s)"**.
Usage stayed flat at 19.8%. That is benign: this was a 182-prompt icon-judge round with short JSON answers, on the Ultra plan. Every answer came from `oracle-answers.shard-0-2.jsonl` through the oracle apply path.

## Backup
`server/backups/det-20261215T111711Z-shard02-1117.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
- **Batch:** 100 already-discoverable zh rows, from 吸粉 to 和美镇 (the 吸/告/周/呼/命/和 run).
- **Why they were refreshed:** the only pending step was `backfill-icons` v5 (always).
- **New words:** none were promoted (this was a refresh-scope round).
- **Cross-row drift:** 0 corpus-wide on both probes.

## Per script: backfill-icons v5
- **Judge links:** 4 apply links. Prompts per link: 93 → 61 → 20 → 8, so 182 answers were authored.
- **Rows processed:** 100.
  - 7 completed without a prompt.
  - 98 were linked to an icon.
  - 2 were stamped `iconId` NULL because they stayed below the score floor:
    - **告密:** candidates were a toggle switch, a password glyph, the film "Snitch" and "Leaning Against Wall".
    - **命盘:** candidates were combo chart, Gemini, color wheel and Mercury.
- **Validator rejections:** 0. **Errors:** 0.

## Judgment calls worth a look
- **Pagoda for the Zhou dynasty (周代 / 周朝 / 周王朝), score 3.** A pagoda is a general emblem of ancient China, but it is anachronistic for the Zhou.
- **Other score-3 metaphor accepts:**
  - 命令 → mandatory-action safety sign
  - 吸声 → Mute
  - 呼牛呼马 → shrug
  - 和田地区 / 和田县 → Desert
  - 周小川 → bank building
  - 周树人 → Writer
  - 和散那 → praying hands
- **Homograph hits rejected:**
  - Tudor rose (dynasty)
  - Genie lamp (ceiling lamp)
  - pencil case (vocative case)
  - TIE fighter (tie score)
  - Amazon Prime (prime minister)
  - Master Sergeant (MSG)
  - Toyota / Niall Horan logos (和田)
  - "Snitch" film (告密)

## Guardrails (§5)
- `discoverable_without_level` = 0.
- Reviewed fields written since the round started = 0. Icons write no validatable field.
- No validator-protected rows were in the batch.
- Content-policy drops: 0.
