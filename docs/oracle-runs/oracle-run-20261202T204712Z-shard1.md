# Oracle run 20261202T204712Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. The worker was role NEW, so the discoverable scope was skipped.
- **Backup:** `server/backups/det-20261202T204712Z-20261202T204712Z-shard1-new.sql.gz`
- **Usage:** session ≤45% → 51%, weekly 72% → 73%.
- **Batch (23):** 土财主, 基测, 失察, 客店, 密封, 察哈尔, 察察, 察布查尔, 察看, 实体店, 封, 封三, 封入, 封刀, 封印, 封口费, 封国, 封地, 封底, 封建, 封建主义, 封建思想, 封建社会
- **§3c drops:** none.
- **Result:** 23 of 23 promoted (dry run and apply). The planner convergence check over the batch returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Validations touched | 0 |
  | Discoverable rows without a level | 0 |
  | Orphan breakdown senses (corpus-wide) | 0 |
  | Promoted rows missing a required column | 0 |

## Review flags
- **CLUSTER REVIEW:** 封 and 封建. 封 now has 3 clusters: to seal, classifier for letters, to confer a title.
- **SHORT GLOSS REVIEW:**
  - 封's classifier cluster.
  - 8 more flags came from process-definitions.
- **Long definitions:** the reviewer rejected 察察 (comments_on_register) and 封印 (covers_other_sense). The adjudicator picked the retry for both.
- **Example sentences:** the validator rejected 4 sentences. All 4 were rewritten and the rewrites were accepted.

  | Sentence | Rule | Rewrite |
  |---|---|---|
  | 客店#1 | translation_mismatch | Same Chinese, English fixed |
  | 封建#1 | unnatural_phrasing | 在旧社会，很多【封建】的规矩让女人很痛苦。 |
  | 失察#2 | translation_mismatch | 这次事故是领导【失察】造成的。 |
  | 察察#2 | unnatural_phrasing | 屈原说，他不愿让【察察】的身体沾上污泥。 |
- **Segmentation exceptions stored:** 管理人, 人们, 的话, 多年, 百年, 奶奶的 (in 他奶奶的封建思想).
- **Segmenter limit:** in 察布查尔在新疆伊犁, the segmenter split 新疆 and 伊犁 into single characters. An audit can only split segments, not merge them, so this could not be fixed. The characters were tagged as nouns, with 伊 tagged "surname Yi".
- **BREAKDOWN SENSE REVIEW:** none of these characters has a fitting candidate sense.
  - Phonetic only: 察哈尔's 哈 and 尔, and all four characters of 察布查尔.
  - 察察: 察 was tagged "clearly evident"; the word means "spotless".
  - 封三 and 封底: 封 means "book cover", tagged "to seal".
  - 封建主义: 主 and 义 form the "-ism" suffix.
  - 封 has no "cover" cluster, so it is worth adding one.
- **Breakdown-elaboration:**
  - 10 notes were drafted. 9 were accepted.
  - The 封底 draft was rejected for invented imagery and repaired to no note.
  - 12 words have no note by design.
  - 察哈尔 and 察布查尔 got "sound" notes.
- **Classifier:** 7 of 23 words got a measure word.
- **Superposition:** all 33 characters were already current, so there were 0 prompts.
- **Carry-over blocks (not in this batch):** 皇恩 and 偏偏 remain blocked on breakdown-senses until shard 0 clusters their component characters.
