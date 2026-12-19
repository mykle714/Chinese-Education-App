# Oracle run — shard 3/4, zh, NEW (2026-12-05)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-05T02:47:14Z
- **Ended by:** §6c convergence. The planner, re-run over this batch's own word list, returned 0 prompts across 0 scripts. The invocation allowed one round only.
- **Backup:** `det-20261205T024714Z-shard3-4.sql.gz` in `/tmp/s34/`. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (24):** 神探, 移住, 移动硬盘, 移动电话, 移山志, 移民, 移转, 移除, 若尔盖, 若开山脉, 言行若一, 试探, 软泥, 转磨, 转移安置, 运移, 开败, 电磨, 惊爆, 鱼目混珠, 凤, 凤尾鱼, 凤林, 凤眼兰
- **Outcome:** 24/24 promoted (Considered 24, Promoted 24, Not ready 0). zh discoverable is now 38,007 / 114,701; this is a moving subset.
- **Verification (§5):**
  - Reviewed rows touched: 0.
  - `discoverable_without_level`: 0.
  - `rows_with_orphaned_sense`: 0 (no rise).
- **Usage at end:** seven_day 48% (weekly_all 47.3%). No session window was open.
- **Content-policy drops (§3c):** 草泥马 (vulgar insult), recorded in `oracle-excluded-words.json` and `oracle-concerns.md`.

## Promoted (id · level)
神探 79811 5 · 移住 80739 6 · 移动硬盘 80747 4 · 移动电话 80751 4 · 移山志 80755 6 · 移民 80767 4 · 移转 80775 6 · 移除 80779 5 · 若尔盖 92635 6 · 若开山脉 92643 6 · 言行若一 99383 6 · 试探 99935 5 · 软泥 104975 6 · 转磨 105539 6 · 转移安置 105543 6 · 运移 107423 6 · 开败 112511 6 · 电磨 115999 6 · 惊爆 120155 6 · 鱼目混珠 121295 6 · 凤 121743 5 · 凤尾鱼 121759 6 · 凤林 121767 6 · 凤眼兰 121779 6

## Steps
The full zh manifest ran in planner order. The clusterer and long-def follow-ups each needed extra answer/apply links before they converged.
- **Clusters:** 移民 was split into two senses: the verb "to migrate / emigrate" (frequency 3) and the noun "immigrant / emigrant" (frequency 4). 若尔盖 keeps its verbatim label "Zoigê County".
- **Example sentences:** generator → reviewer → seg-audit → tagger, once per sentence set. Seg-audit offenders stored:
  - set 1: 存在, 要有, 家用, 说中
  - set 2: 在地下, 圈地, 路上
  - set 3: 坏了, 没了, 家的
- **Classifier:** 9 rows got one, 15 got none.
  - 神探 位/个, 移动硬盘 个/块, 移动电话 部/台/个, 移民 个/位/名, 转磨 盘/台, 电磨 台/个, 凤 只, 凤尾鱼 条, 凤眼兰 株/棵.
- **Breakdown-elaboration:** 12 notes and 12 null.
  - sound: 若尔盖, 若开山脉.
  - origin: 移山志 (the Foolish Old Man who moved the mountains), 鱼目混珠.
  - image: 神探, 移动硬盘, 移动电话, 言行若一, 开败, 惊爆, 凤尾鱼, 凤眼兰.

## For human review
- **CLUSTER REVIEW on 言行若一:** "chengyu; used predicatively".
- **Breakdown senses are guesses for the transliterations** 若尔盖, 若开(山脉) and 凤林. In those words the characters are phonetic or part of a place name, so any gloss is a forced pick. Near picks were also noted for 话 in 电话, 安 in 安置, 开 in 开败 and 兰 in 凤眼兰.
- **Segmentation:** 四川 was split into 四 / 川 in a 若尔盖 example sentence (ee6c9fac). The seg-audit can only split segments, not merge them, so this was left as is.
