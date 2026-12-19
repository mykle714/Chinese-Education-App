# Oracle run — shard 3/4, zh, NEW (2026-12-05)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-05T00:47:12Z
- **Ended by:** §6c convergence — planner over this batch's own word list returned 0 prompts / 0 scripts; one round only, per invocation.
- **Backup:** `det-20261205T004712Z-20261205T004712Z-shard3-new.sql.gz`, copied to `/tmp/s34/` at round start. Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (24):** 放爆竹, 败, 败北, 败家, 败战, 败笔, 败兴, 败走, 败类, 斗转星移, 望女成凤, 果泥, 查探, 民爆, 泥古不化, 泥封, 泥质, 泥金, 消磨时间, 混一, 混交, 混出名堂, 混合体, 混和
- **Outcome:** 24/24 promoted (dry run 24 would-promote, 0 not ready). zh discoverable 37,833 / 114,701 (moving subset).
- **Verification (§5):** reviewed rows touched = 0; `discoverable_without_level` = 0; `rows_with_orphaned_sense` = 0.
- **Usage at end:** seven_day 46% (resets 2026-12-07T01:00Z); no session window open. No weekly override.
- **Content-policy drops:** **深喉** dropped pre-export as explicit-sexual (§3c); logged to `server/logs/oracle-concerns.md` and added to `oracle-excluded-words.json`.

## Promoted (id · level)
放爆竹 50007 5 · 败 50291 4 · 败北 50295 6 · 败家 50299 6 · 败战 50303 6 · 败笔 50307 6 · 败兴 50311 6 · 败走 50315 6 · 败类 50319 6 · 斗转星移 51167 6 · 望女成凤 54835 6 · 果泥 56327 5 · 查探 56595 6 · 民爆 61355 6 · 泥古不化 63643 6 · 泥封 63651 6 · 泥质 63679 6 · 泥金 63683 6 · 消磨时间 65079 5 · 混一 65675 6 · 混交 65679 6 · 混出名堂 65687 6 · 混合体 65699 5 · 混和 65703 6

## Steps
Full zh manifest in planner order → example-sentences → breakdown-senses (22) → breakdown-elaboration → superposition-groups (2 chars: 混 ⿰氵昆 → 4 tiles; 磨 ⿸麻石 → 4 tiles) → classifier on the re-plan (3 with / 21 without: 败笔 处, 败类 个, 混合体 种).
- A1.5 reading check: no changes. 混和 keeps cedict's hùn huò; 斗转星移's numberedPinyin is capitalised "Dou3" from the source.
- Long-defs: 望女成凤 draft shortened (239 → 146 chars); 败 went to the adjudicator (opus won). longdef-citations: nothing to translate.
- Example sentences: 8 rejected by the audit and repaired, all re-accepted. The rejected ones were 败#1 (败了敌人), 败走#0, 败战#1 (election), 泥金#1 (在门上泥金), 混一#1 (混一起来), 混一#2 (混一管理), 混交#1 and 混和#2. Seg-audit offenders stored: 都会, 真是 (×2), 别说, 的话, 花都 (in 院子里的花都败了).
- Breakdown-elaboration: 13 notes, 10 null. 民爆 went over its cap (101 > 100) and was rewritten to 72 chars. 混出名堂 was rejected for `wrong_literal_translation` (it dropped 堂); the repair “Muddle out name hall” was accepted.

## For human review
- **斗 has no Big Dipper (dǒu) sense cluster.** The breakdown of 斗转星移 had to take "to fit together" as a forced pick, with a review note. The elaboration uses the right sense silently. The 斗 single-char row needs a dǒu cluster.
- **Cluster review:** 败 keeps "to defeat" as a separate causative cluster. 斗转星移's variant-spelling gloss stays in its single cluster.
- **Breakdown-sense forced/near picks (review notes):** 败 "to damage / wither" (in 败家/败笔/败类 = ruin/degenerate), 间 "between / among" (in 时间), 一 "whole / entire" (in 混一 "make one"), 交 "to intersect" (in 混交), 堂 "hall" (in 名堂; no "result" sense).

## Sample content
- **败北** — elaboration (origin): “Lose back”: 北 first drew two men back to back; a beaten army shows its back as it flees.
- **斗转星移** — elaboration: “Dipper turns, stars move”: the Big Dipper swings round the sky as the seasons pass, so much time has gone by.
- **望女成凤** — elaboration: “Hope daughter becomes phoenix”: the phoenix, a female emblem of glory, mirrors “hope son becomes dragon”.
- **败** — repaired example: 这支军队虽然人多，最后还是【败】了。
