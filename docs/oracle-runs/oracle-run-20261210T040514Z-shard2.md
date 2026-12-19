# Oracle run 20261210T040514Z (shard 2/4, NEW, zh)

- **Scope:** `--new --shard=2/4`, zh only. The batch (25 words) is the 丧/梦 family plus neighbours:
  劲旅, 劲舞, 动态更新, 千乘之国, 反腐败, 哈布斯堡, 哈里斯堡, 丧事, 丧仪, 丧服, 丧气, 丧父, 丧礼, 丧门星,
  回抽, 在我看来, 埃斯特朗, 埃尔朗根, 外链, 梦中, 梦想, 梦话, 梦乡, 守更, 安泽
- **Run start:** 20261210T023219Z (worker clock), report written 20261210T040514Z.
- **Backup:** `server/backups/det-20261210T033213Z-shard2-new.sql.gz`. Other shards may prune it, because KEEP=1 is shared across shards.
  Restore (destructive): `gunzip -c server/backups/det-20261210T033213Z-shard2-new.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`
- **Result:** converged (the planner re-run found 0 prompts across 0 scripts). **Promoted 25/25** (0 already discoverable, 0 not ready).
- **Plan:** A1.5 cedict reading check, numbered-pinyin, breakdown, process-definitions, parts-of-speech, word-forms, hsk,
  frequency-score, cluster-definitions, long-definitions (+ citations), example-sentences, classifier, breakdown-senses,
  breakdown-elaboration, superposition-groups (0 prompts; the apply run stamped 25/25).
- **Verification:**

  | Check | Result |
  |---|---|
  | Batch rows discoverable | 25/25, 0 missing enrichment columns |
  | Validated fields overwritten | 0 |
  | `discoverable_without_level` | 0 |
  | Rows with orphaned senses | 0 |
  | zh discoverable rows (a moving subset) | 48,355 of 114,701 |
- **Usage:** weekly (seven_day) was 84% (83.8% precise) at the end of the round, below the 85% cap; resets 2026-12-14T01:00Z.
  The next round will likely be refused by the cron's budget gate.
- **Content-policy drops:** none.

## Per-script outcomes (final link)

| Script | Updated |
|---|---|
| example-sentences | 25 (repairs: 劲舞 #1, 回抽 #0) |
| classifier | 25 (9 with a classifier) |
| breakdown-senses | 25 |
| breakdown-elaboration | 11 elaborated, 14 NULL (1 reviewer-rejected → null) |
| superposition-groups | 25 stamped, 0 prompts |

## Fixes and decisions
- **Cluster review flags:** 劲舞, 梦想, 丧气 (sang4 qi4 "disheartened" vs sang4 qi5 "unlucky"), 丧门星, 回抽.
- **Questionable short gloss:** 梦话 "pipe dream" (figurative sense; the literal "sleep-talk" is primary).
- **Long definitions:** 丧事 and 丧服 were shortened after exceeding the cap.
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 劲旅 | 支 |
  | 劲舞 | 段 |
  | 丧事 | 场, 件 |
  | 丧仪 | 场 |
  | 丧服 | 件, 套 |
  | 丧礼 | 场 |
  | 外链 | 条 |
  | 梦想 | 个 |
  | 梦话 | 句 |
- **Example sentences:**
  - The first 回抽 repair lacked "sense" and was silently dropped; it was re-answered with "sense".
  - Seg audits overridden to split: 小的, 就算, 别说 (×2). Later splits flagged: 成了, 美的, 就要 (new 回抽 sentence).
  - Stale taggers ec9ac6c264f6edba, aa587fe081438a45, 6bd26360daebca52 left unanswered (superseded by later links).
  - Known gsa gaps, tagged as-is: 宾夕法尼亚州 split per character; 山西 → 山/西; 老人们 → 老/人们; 临汾 → 临/汾
    (临 got a poor-fit sense); 老王 → 老/王 (王 tagged "king").
- **Breakdown senses:** review flags on 梦想 想, 梦乡 乡, 安泽 安/泽. Phonetic characters in transliterations
  (哈, 布, 里, 特, 尔, 根) got the closest non-phonetic labels — no phonetic cluster exists for them.
- **Breakdown elaboration:** 梦乡's note ("Dream village… home you return to each night") was rejected for
  invented_imagery; the repair answered null.

## Sample content
- 回抽: 感觉到鱼咬钩了，他马上把鱼竿回抽了一下。 — Feeling the fish bite, he immediately pulled the fishing rod back a little.
- 守更: 今晚轮到谁守更？ — Whose turn is it to keep night watch tonight?
- 梦话: 一个月赚一百万？别说梦话了！ — Earn a million a month? Stop dreaming!
