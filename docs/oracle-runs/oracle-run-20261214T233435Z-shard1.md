# Oracle run 2026-12-14T23:27Z → 23:34Z (shard 1/2, zh, role unset → refresh)

- **Ended by:** convergence. The planner over the batch's own words (`--shard=1/2`) printed `0 prompt(s) total across 0 script(s)`.
- **Budget:** weekly_all 12.5% → 12.6%. There was no five_hour window in `limits[]`. One round.
- **Backup:** `server/backups/det-20261214T232711Z-shard1-2.sql.gz`. Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Scope:** `--discoverable --limit=100 --shard=1/2`. This was the first round on this shard since the 2026-12-14 switch to unset roles. All 100 rows were refreshed for the required zh `backfill-icons` v5 step (null/absent stamp). No new words were shipped or promoted.
- **Batch:** 不见,不见不散,不见得,不见经传,不触目,不谋而合,不识大体,不识字,不识时变,不识高低,不变价格,不变量,不象话,不负,不足为奇,不足齿数,不辞而别,不近人情,不送,不透明,不透水,不速之客,不过意,不道德,不遗余力,不随意,不雅,不露声色,不题,不体面,世上,世世,世人,世代,世俗,世子,世宗大王,世情,世界闻名,世界观,世纪,世纪末年,世职,世行,世卫组织,世面,世风日下,中世纪,中人,中低端,中值定理,中分,中北大学,中区,中卷,中和抗体,中国,中国人大,中国大陆,中国日报,中国残联,中国制造,中国银联,中国电信,中压管,中学,中宁,中将,中尼,中山公园,中山大学,中巴,中常,中式,中式英语,中彩,中心区,中心点,中性笔,中情局,中招,中控面板,中文,中新网,中方,中旅社,中校,中枪,中欧,中止,中气层顶,中沙群岛,中法,中港台,中源地震,中班,中生代,中盘股,中秋节,中立派

## backfill-icons (judge loop)
| Pass | Prompts | Linked |
|---|---|---|
| 1 | 62 | 16 |
| 2 | 44 | 25 |
| 3 | 19 | 6 |
| 4 | 11 | 6 |
| 5 | 1 | 0 |

- The other 37 rows produced no judge prompts.
- **Result:** 90 of 100 rows have an `iconId`. 10 are stamped with `iconId` NULL because their search terms ran out: 不变价格, 不识字, 中和抗体, 中式英语, 世俗, 不识大体, 不近人情, 不速之客, 中值定理, 中气层顶.
- **Sample accepts:**
  - 中将 → Lieutenant General chevron (5)
  - 世卫组织 → World Health Organization (5)
  - 不露声色 → poker face (4)
  - 中国残联 → wheelchair (4)
  - 世纪 → "100" (3)
  - 中立派 → balance scale (3)
  - 中卷 → Octopus (2, a cephalopod stand-in)
  - 中宁 → China flag (2, weak)
- **Rejected on homograph keying:**
  - 不象话 → Elephant
  - 不负 → YouTube Live
  - 世职 → Office 365
  - 中沙群岛 → Bank Building
  - 中盘股 → Cap
  - 中卷 → Squid Game characters
- **Policy note:** 不雅 drew two obscene-gesture candidates. Both were rejected, and 不雅 was linked to "Clumsy" instead.
- **Low confidence:** 中宁 (China flag) and 中卷 (octopus) are weak matches that a human should re-check.

## §5
- discoverable rows without a level: 0
- validator-approved or flagged fields written: 0
- Clustering was not touched, so orphan drift was not affected.
- Content-policy drops: 0.
