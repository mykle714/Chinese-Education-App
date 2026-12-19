# Oracle run — shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T23:47:12Z
- **Ended by:** §6c convergence — planner over this batch's own word list returned 0 prompts / 0 scripts; one round only, per invocation.
- **Backup:** `det-20261204T234712Z-20261204T234712Z-shard3-new.sql.gz`, copied to `/tmp/s34/` at round start. Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 上善若水, 不移, 丹凤, 来凤县, 光爆, 印泥, 原爆点, 反败为胜, 喉结, 喉镜, 失败者, 宫爆肉丁, 彩泥, 恶性转移, 成败得失, 探问, 探家, 探查, 探测器, 探病, 探花, 探路者, 探长, 探雷, 击败
- **Outcome:** 25/25 promoted (dry run 25 would-promote, 0 not ready). zh discoverable 37,735 / 114,701 (moving subset).
- **Verification (§5):** reviewed rows touched = 0 (no `validations` rows since run start); `discoverable_without_level` = 0; no cross-row drift / orphaned senses reported by the planner.
- **Usage at end:** seven_day 45% (resets 2026-12-07T01:00Z); no session window open. No weekly override.
- **Content-policy drops:** no word dropped; one *sense* dropped — 探花's cedict slang sense (explicit-sexual) excluded from clusters/sentences, logged to `server/logs/oracle-concerns.md`.

## Promoted (id · level)
上善若水 1615 6 · 不移 2715 6 · 丹凤 3875 6 · 来凤县 7711 6 · 光爆 10627 6 · 印泥 17519 6 · 原爆点 17859 6 · 反败为胜 18255 5 · 喉结 22379 6 · 喉镜 22383 6 · 失败者 29079 5 · 宫爆肉丁 32499 5 · 彩泥 39395 5 · 恶性转移 42099 6 · 成败得失 43459 6 · 探问 47423 6 · 探家 47427 6 · 探查 47439 6 · 探测器 47443 5 · 探病 47447 5 · 探花 47459 6 · 探路者 47467 6 · 探长 47471 6 · 探雷 47475 6 · 击败 49079 4

## Steps
Full zh manifest in planner order through example-sentences → breakdown-senses → breakdown-elaboration → superposition-groups (6 chars: 喉 探 泥 爆 移 败) → classifier (11 with / 14 without: 丹凤 只, 光爆 道, 印泥 盒, 喉镜 台/个, 失败者 个/名, 宫爆肉丁 盘/份/道, 彩泥 盒/块, 探测器 个/台, 探花 位/名, 探路者 个/位, 探长 位/个).
- Long-defs: 印泥 first draft over-length (220 chars) and 探长 carried an HK-usage aside — both rewritten before apply.
- Example sentences: 不移 idx1 and 探花 idx1 rejected by the audit and replaced (人民的权利神圣不移…; 状元、榜眼和探花…), both accepted.
- Breakdown-elaboration: 12 notes (上善若水, 宫爆肉丁, 探花 origin-type), 13 null; 原爆点 rejected for `sense_correction`, repaired to “Atom blast point”: the spot directly beneath a nuclear explosion — accepted.

## For human review
- **探花**: cedict slang sense dropped under §3c (concern logged).
- **探路者**: source definition dates the Mars Pathfinder to 1977 — the mission launched 1996. Source-data error, not corrected by the pipeline.
- **宫爆肉丁**: source pinyin carries the "roù" defect (tone mark on the wrong vowel).
- **Breakdown-sense review notes:** 来 (in 来凤县, place name), 原 (abbrev. of 原子 "atom" in 原爆点), 宫 (from the title 宫保 in 宫爆肉丁), 恶 (malignant), 花 (the 探花 exam-rank custom).
- **Segmentation audit offenders:** 得很, 一下/地动, 个人 (in 两个人), 中考, 不和, 奶奶的, 母带. Resegmentation artifacts tagged sense-less: 下地 in 喉结一上一下地动; 武/汉 split in 他从来凤县…到武汉.

## Sample content
- **上善若水** — elaboration (origin): Laozi's line that the highest good is like water, nourishing all without contending.
- **原爆点** — elaboration: “Atom blast point”: the spot directly beneath a nuclear explosion.
- **探花** — example: 状元、榜眼和探花… (the third-place palace-exam graduate).
