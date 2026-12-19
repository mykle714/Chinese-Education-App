# Oracle run 20261203T091709Z — shard 1/4 (zh, --new)

- **Scope:** zh `--new`, shard 1/4, one round. The worker role was NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T091709Z-shard1-4-new.sql.gz` was taken at the start of the round. It has since been rotated out by `backup-det.sh` (`DET_BACKUP_KEEP=1`) when shard 3/4's backup at 09:47 was taken.
- **Usage at end:** `weekly_all` 3% (2.5% precise), and `weekly_scoped` 0%.
- **Batch (25):** 双人滑, 香滑, 龙头股, 一呼百应, 一早, 一清早, 一黑早, 人设, 代销, 传呼电话, 出圈儿, 分设, 分销, 分录, 博尔顿, 卡尔顿, 卡顿, 反转录, 可读, 司马炎, 名录服务, 呼出, 呼应, 呼牛作马, 呼号
- **§3c drops:** none.
- **Scripts run (planner order):**
  - Early steps:
    - numbered-pinyin
    - breakdown
    - process-definitions
    - parts-of-speech
    - word-forms
    - hsk
    - frequency-score
    - cluster-definitions
  - long-definitions (25)
  - longdef-citations: 0 prompts; apply stamped the rows.
  - example-sentences (25)
  - classifier (25): 3 got a classifier, 22 none.
    - 传呼电话 部
    - 分录 笔
    - 龙头股 只/支
  - breakdown-senses (24)
  - breakdown-elaboration (25): 13 notes, 12 null.
  - superposition-groups: 0 prompts; apply stamped 25 of 25.
- **Result:** 25 of 25 promoted (dry run, then apply).
- **Convergence:** the planner re-run over the batch (`--shard=1/4`) returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Batch rows missing POS, long definition, example sentences, frequency score, breakdown, classifier, or difficulty | 0 of 25 |
  | Validations touching batch rows since run start | 0 |
  | Discoverable rows without a level (corpus-wide) | 0 |
  | Rows with an orphaned breakdown sense (corpus-wide) | 0 |

## Review flags
- ⚠ **CLUSTER REVIEW:**
  - Raised on 呼牛作马 and 呼号.
  - Probably also raised on 出圈儿, 分销 and 卡顿.
- ⚠ **SHORT GLOSS review:**
  - 人设 "character design"
  - 呼出 "to place a call"
- **Word forms:** 呼牛作马 was answered `{}`, because the idiom has no inflectable English head.
- **Low-confidence POS calls:**
  - 卡顿: adjective vs. verb.
  - 一早: time noun vs. adverb. It is tagged as a time noun in its sentences.
- **Example sentences:**
  - The reviewer rejected two sentences, and both rewrites were accepted:
    - 一早 s2 "今天的一早…" was unnatural. It became 今天【一早】就下起了大雨，路上几乎没人。
    - 香滑 s0 "这碗奶茶" used the wrong measure word. It became 这杯奶茶又【香滑】又好喝。
  - Segment audits split these segments: 一说, 上网, 我去, 的话, 得很, 要不, 个人, 真是 and 完了.
  - Weak segment tags (no candidate fits):
    - 一家 in 一家分销店 is number plus classifier. The only candidates are "whole family" senses, so "the whole family" is stored.
    - 下 in 下起了大雨 means "to fall (rain)". "down / below / downward" is stored.
- ⚠ **Breakdown sense review** (no candidate fits; best guess stored, never omitted):
  - 呼号 号: the in-word sense is háo "to howl". "bugle / horn" is stored.
  - 博尔顿 博/尔 and 卡尔顿 卡/尔 are phonetic transliterations; the stored senses are placeholders.
  - 司马炎 司/马 are part of the compound surname 司马.
  - 名录服务 服: "to serve (a term)" is the closest candidate to 服务's "service".
- **Breakdown elaboration:**
  - The validator (self-review) rejected 3 drafts:
    - 一清早 dropped 一 and used decorative imagery. The repair is null.
    - 一黑早 dropped 一. The repair is “All dark morning”.
    - 呼牛作马 attributed the line to Zhuangzi when Laozi says it in the Zhuangzi. The repair is corrected.
  - 13 notes stand:
    - image: 一呼百应, 一黑早, 人设, 传呼电话, 出圈儿, 卡顿, 呼应, 香滑, 龙头股
    - origin: 司马炎, 呼牛作马
    - sound: 博尔顿, 卡尔顿
