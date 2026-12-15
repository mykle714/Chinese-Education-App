# Sentence Tiles

> **STATUS: BUILT 2026-11-22, flag `sentenceTiles` ON, feature testers only. Deployed to PPE
> 2026-11-23** (migration **204**; [DEPLOY_RUNBOOKS.md](./DEPLOY_RUNBOOKS.md)); judge versioning
> (migration **208**) and judge v4 + the verdict popup (migration **209**) deployed 2026-12-07.
> **Not yet deployed:** the players' chat (migration **217**, § 9 "Chat"; additive, auto-run by
> `migrate.sh`).
> The backend needs the env var **`SENTENCE_TILES_AI_API_KEY`**. Without the key the game still
> loads and cached lines still play; any new line answers "judging is unavailable".
>
> "Scrabble" is a trademark, so it must not appear in the game's user-facing name.

A two-player **correspondence** word-tile game between two players (friends until 2026-12-14; now anyone not blocked either way). Each tile is one whole HSK 1–3
det word of 1–2 characters (`SENTENCE_TILES_MAX_WORD_CHARS`, § 2). A play is a straight line of tiles, and the line must
read as a **natural, complete Chinese sentence**. An AI judge on the server decides that, because
sentences cannot be checked against a dictionary. It exercises composition (choosing and ordering
words), which no other game does.

**Language scope:** `zh` only.

**Where the design came from:** the viability pilot in `server/scripts/analysis/wordScrabblePilot/`
(README there) and the Claude Doc
[Scrabble Viability Framework](https://claude.ai/artifact/9rm7EehdaZ2fiJqpzTRH1o). Backlog entry:
[BACKLOG.md § 10](./BACKLOG.md). The pilot's round-3 configuration (connectivity ≥ 3 bag,
rack 11) measured 0% dead racks and a mean best line of ~4 tiles. It never simulated a whole game.
That is what the testing phase is for.

---

## 1. Decisions (owner)

| Date | Decision |
|---|---|
| 2026-11-21 | Whole-word tiles; AI judge; casual players; soft quality scores for the pilot |
| 2026-11-21 | **Crossing rule lifted**: only the line a player places is judged; tiles that end up side by side across it are not |
| 2026-11-21 | Judge consistency is not a goal. Correspondence play, so a few seconds of judging is fine. Every verdict is logged as training data for a future in-house scorer |
| 2026-11-22 | Bag admits only tiles with connectivity ≥ 3; rack 11 (raised to 12 the same day for an even two-row layout); stuck nouns stay in, priced by play rate |
| 2026-11-22 | **Friends only** — superseded 2026-12-14 by the follow system: **anyone not blocked either way** may be challenged, the picker lists the people you follow, and blocking cancels the pair's open games (`SentenceTilesService.endSharedStateForBlock`, docs/FOLLOW_FEATURE.md). The challenger plays the first turn to send the challenge; the friend's first move is the accept |
| 2026-11-22 | Spend limits as in § 6; four new tables (§ 7); feature testers only while testing |
| 2026-11-22 | Updates by **polling** (a cheap heartbeat), not a WebSocket |
| 2026-12-02 | **Four bottomless POS bags** (§ 2): noun (+ pronouns) / verb / describer / misc, repeats allowed. Core words keep their old per-rack frequency; the rest are weighted by playability, interjections down-weighted. The rack is split 3 per bag and refilled per slot from the same bag. The game ends after **10 turns each**; going out and the 4-scoreless-turn end are gone |
| 2026-12-02 | Judge v3 (§ 4): `medium` effort; try every reading (greetings / forms of address before an imagined comma); one optional free-grammar-word tip folded into `reason` |
| 2026-12-02 | **Free grammar tiles** (§ 2a): 了 的 吗 吧 呢 得 地 着 过 啊 can be spawned at will from a Grammar menu. They score 0, leave the bag, and a play must still use ≥ 1 rack tile. Unsent tiles can be dragged around the board, and dragged back onto the rack to take them off it (a rack tile returns to its slot, a free tile is gone). This replaced a same-day tap-to-delete balloon |
| 2026-12-02 | **Misc bag reworked** (§ 2): interjections, 哈哈 and 等等 leave the bags; 41 hand-authored words (conjunctions, prepositions, measure words, numbers, demonstratives) at 4 or 8 points, with authored readings. The conjunction share, the one-conjunction-per-rack cap and the interjection down-weight are gone |
| 2026-12-02 | **Verdict popup** (§ 9): the judge's ruling opens as a popup (MinimizablePopup, **not** minimizable) with inline cpcd instead of a banner, and any judged move can be reopened from the move log (your plays and rejections, and the opponent's plays). Judge v4 (§ 4) returns a **more natural phrasing** with any words, framed as a note because the rack may not have held them, plus the particle tip as its own field. Migration 209: `naturalPhrasing`, `grammarTip`, `sentence_tile_moves."verdictId"` |
| 2026-12-02 | **Plain language** (judge v5, § 4): everything the judge writes is for laypeople and names no grammar term beyond the parts of speech |
| 2026-12-08 | **Bolt-ons and clause connectors leave the bags** (§ 2, `UNDEALT_WORDS`): 对 谢谢 没事 不行 加油 行 算了 (a reply the judge reads as an opener before an imagined comma makes any line legal), and the 14 clause-joining conjunctions (they push lines toward two sentences). 快点 and 早 stay; 和 或者 还是 stay |
| 2026-12-08 | Judge v6 (§ 4): `reason` never restates the line (no "Read as …" / "As laid, …"); the verdict popup already shows it |
| 2026-12-02 | **Only 1–2-character words are dealt** (`SENTENCE_TILES_MAX_WORD_CHARS`), and a tile shows its word as a cpcd **row** with pinyin inside the tile (§ 9 → Tiles) |
| 2026-12-09 | **Rack split 4 noun / 2 misc / 3 verb / 3 describer** (was 3 each; § 2). Rows: noun + misc on top, verb + describer below. Games already dealt keep their split |
| 2026-12-09 | **Helper words become free grammar words** (§ 2a): 都 也 就 很 不 还, the first non-particles — free words now include everyday helper words a line needs to sound natural. Out of the Desc bag, worth 0. Judge v7 (§ 4): the prompt says "free grammar words", and `tipWord` admits them |
| 2026-12-09 | **One free swap per turn** (§ 3): a swap no longer uses the turn; once per turn, then Swap is disabled. New move kind `swap` (migration 212). **The 3-rejections-per-turn cap is removed**, and the daily AI checks drop from **40 to 10** (§ 6) |
| 2026-12-09 | **One sentence, one usage** (§ 4, judge v8): when the judge explains how a word is used, it explains only the use its one natural sentence demonstrates |
| 2026-12-09 | **Judge the language, never the content** (§ 4, judge v9): no ruling on truth, plausibility or who the line is said to; only how the words fit together |
| 2026-12-09 | **Measure words become free tiles** (§ 2a, judge v10): 个 本 只 杯 次 些 leave the misc bag (too hard to use without the right noun); the Free menu gets three tabs — Particles, Measure words, Misc |
| 2026-12-09 | **One open game per pair** (§ 3): at most one pending / active game between two players |

No marks, no minute points, no Study Challenge eligibility. It is not a `GAME_REGISTRY` game (not an
flp break), so it has a feature flag rather than a `GAME_FLAGS` entry.

---

## 2. Tiles and the bags

| Piece | Where |
|---|---|
| Tile set: 1,129 words with connectivity ≥ 3, each with its POS, points and rating | `server/services/sentenceTiles/tileSet.zh.ts` (**generated** by `server/scripts/analysis/wordScrabblePilot/export-tile-set.py` from the pilot's `data/tiles.tsv` + `data/r3-points-all.json`; never hand-edit) |
| The four bags, the draw, dealing and refilling a rack | `server/services/sentenceTiles/bag.ts` → `bagOf`, `drawWord`, `dealRack`, `refillInPlace` |
| Bag ids, rack split, turn limit, word-length cap | `server/contracts/sentenceTiles.ts` → `SentenceTilesBagId`, `SENTENCE_TILES_RACK_SPLIT`, `SENTENCE_TILES_TURNS_PER_PLAYER`, `SENTENCE_TILES_MAX_WORD_CHARS` |

**Points** are `1 + round(9 × (1 − play rate))`, the play rate measured at rack 11 in the pilot
(`tile-points.py`). Sampled tiles use their own rate, shrunk toward their rating's mean. The other
~1,040 tiles use only their rating's mean (rating 3 → 6 pts, 4 → 4, 5 → 2). The owner has said
point values will be tuned later; the verdict log (§ 7) is the data for that.

**Four bottomless POS bags** (owner, 2026-12-02; until then each game composed a finite 100-tile
bag from the pilot's recipe):

| Bag | POS | Words dealt (of the tile set's) | Rack slots |
|---|---|---|---|
| `noun` | noun, pronoun (你 我 他 …; moved here from the old `function` bag, owner 2026-12-02) | 535 (633) | 3 |
| `verb` | verb | 265 (319) | 3 |
| `describer` | adjective, adverb | 129 (151) | 3 |
| `misc` (was `function`) | hand-authored words: 3 conjunctions, 11 prepositions, 4 numbers, 3 demonstratives (no measure words since 2026-12-09: free tiles, § 2a) (no interjections, 哈哈 or 等等 since 2026-12-02; no 对 or clause connectors since 2026-12-08) | 21 (of 1 + 35) | 3 |

The free grammar words (§ 2a) are in no bag. Neither are the tile set's interjections, onomatopoeia
and particles (你好 再见 对了 有了 哈哈 等等; owner, 2026-12-02 — `bag.ts` → `UNDEALT_POS`): they rarely
sit inside a sentence. They stay in `ALL_TILES`, so racks and boards dealt earlier still show and
score them, and a slot one of them leaves refills from misc.

**Undealt single words** (owner, 2026-12-08 — `bag.ts` → `UNDEALT_WORDS`), kept in `ALL_TILES`
the same way:
- **Bolt-ons** — 对 谢谢 没事 不行 加油 行 算了. The judge accepts a greeting, interjection or reply
  standing before an imagined comma (§ 4, `sentenceJudge.ts`), so "对，" + any sentence is legal and
  the tile does no work in the line. 对 was a core word, so its fixed misc share went with it.
  快点 and 早 are kept (owner). Forms of address (妈妈, 老师 …) bolt on the same way but stay:
  they are real nouns.
- **Clause connectors** — 但是 可是 不过 因为 所以 然后 如果 虽然 还有 要是 不然 而且 只要 不但.
  Each joins two clauses, which pushes a line toward two sentences' length. 和 或者 还是 stay:
  they mostly join nouns.

**Word-length cap** (owner, 2026-12-02): a bag deals only words of at most
`SENTENCE_TILES_MAX_WORD_CHARS` (2) characters, because a tile shows its word as one cpcd row
with pinyin (§ 9 → Tiles) and a 3–4-character row does not fit the square. `bag.ts` → `POOLS`
skips the longer words; the generated tile set still lists them (162 three-character and 20
four-character words). Every core word is 1–2 characters, so core shares are unchanged. The cap
hit `misc` hardest: most of its interjections were 3–4 characters (对不起, 没关系, 生日快乐 …). Racks and boards dealt before the cap
keep any longer words.

**Hand-authored misc words** (owner, 2026-12-02; `bag.ts` → `MISC_EXTRA_TILES`, `ALL_TILES`,
`authoredReading`). The generated tile set has no conjunctions, prepositions or
numbers (nor measure words, which were misc tiles until 2026-12-09 and are now free tiles, § 2a): the pilot's raters scored such words 1–2 on connectivity (a conjunction needs a clause on
each side, a measure word a number and a noun), under the ≥ 3 floor. So they are hand-authored in
`bag.ts`, not added to `tileSet.zh.ts`, and `ALL_TILES` (tile set + these) is the list
`SentenceTilesService.wordInfo` loads display facts for.

| Group | Easy (4 points) | Hard (8 points) |
|---|---|---|
| Conjunctions | 和 或者 还是 | 但是 可是 不过 因为 所以 然后 如果 虽然 还有 要是 不然 而且 只要 不但 (**not dealt** since 2026-12-08, `UNDEALT_WORDS`) |
| Prepositions | 跟 给 从 往 离 比 | 把 被 除了 为了 关于 |
| Numbers | 一 两 三 几 | |
| Demonstratives | 那 那个 这个 (这 is a pronoun, in the noun bag) | |

- Each carries an **authored reading and meaning**, which `wordInfo` uses instead of det's (as
  the free grammar words do). det's first sense and default reading are often the wrong ones
  here: 被 → "quilt", 跟 → "heel" (and, for the measure words now in § 2a, 本 → "root", 只 → zhǐ
  instead of zhī).
- They are drawn by playability like every other non-core word (`drawWeight`, so 7 for an easy
  word, 3 for a hard one). **No rule within a bag** shapes the draw beyond core shares and
  playability (owner, 2026-12-02): the old fixed 25% conjunction share, the one-conjunction-per-
  rack cap and the interjection ×0.25 down-weight were all removed.
- Left out: 而 / 如 (literary), 不管 (needs 都), 比如 (introduces examples, not a clause).

Misc draws (computed from the weights, 2026-12-08): each easy word ≈ 4.1%, each hard word
(把 被 除了 为了 关于) ≈ 1.8%. The three conjunctions together ≈ 12% of misc draws.

- **Bottomless, repeats allowed.** A bag is that POS's whole slice of the tile set and never runs
  out. A word can be drawn any number of times, twice in one rack included. Nothing about the
  bags is stored per game.
- **Odds within a bag** (`bag.ts` → `POOLS`, `coreShare`):
  1. **Core words** (the pilot's skeleton `ZH_FORCED_COUNTS`, minus the free words) get a fixed
     share, set so a rack holds each one as often as the old 100-tile bag dealt it:
     `copies × 12 / 100 / (that bag's rack slots)`. Measured: 是 / 有 ≈ 8% of verb draws; 不 / 好 /
     很 ≈ 8% of describer draws; 你 / 我 ≈ 12% of noun draws. Core words fill about 48% of the
     noun bag (the pronouns), 28% of verb and 40% of describer; misc has none since 对 left (2026-12-08).
  2. **Every other word** splits the rest of its bag by playability: weight `11 − points`
     (`drawWeight`), 10 for a 1-point word down to 1 for a 10-pointer. (Interjections were
     weighted ×0.25 until 2026-12-02, when they left the bags.)
  Without (1), the ~1,000 words that share one of three point values drowned out the core:
  是 fell to 0.4% of verbs and racks lost their subjects and copulas.
- **Racks** are dealt in `SENTENCE_TILES_RACK_SPLIT` slot order: 4 noun, 2 misc | 3 verb,
  3 describer (since 2026-12-09; 3 each from 2026-12-02; briefly 4 / 2 / 4 / 2 before that), so each bag's band sits within one of the rack's two rows (§ 9 → rack zones). A slot keeps its bag for the whole game: a played or swapped tile is replaced in
  its own slot from the bag of the word that left. That also works for racks dealt from an old
  finite bag, which keep their own mix (and 11 slots, if they had 11).
- **Tile ids** are random integers (`newTileId`, ≥ 1,000), unique among the game's live tiles
  (both racks + the board). An id says nothing about its word.
- The pilot's "0% dead racks" was measured with the old curated bag and does not carry over.
  `ZH_POS_QUOTA` is no longer read
  ([DEFERRED_WORK.md § 67](./DEFERRED_WORK.md)).

**Display facts** (pinyin + dd) come from det at read time, except for the free grammar words,
which use their authored particle reading (§ 2a). `SentenceTilesService.wordInfo` loads
every tile word once per process via `IDictionaryDAL.findMultipleByWord1`. It resolves them with
the server twins `resolveDisplayDefinition` / `resolveDisplayPronunciation`
(`server/utils/definitions.ts`). No learner sense pick applies, since tiles are not cards.

### 2a. Free tiles (particles, measure words, misc)

| Piece | Where |
|---|---|
| The list, with each word's tab (`group`), grammar-reading pinyin, menu caption and info-strip definition | `server/contracts/sentenceTiles.ts` → `SENTENCE_TILES_FREE_WORDS`, `SENTENCE_TILES_FREE_WORD_SET` |
| The Free menu's tabs | `sentenceTiles.ts` → `SENTENCE_TILES_FREE_GROUPS`; `src/features/sentenceTiles/GrammarTray.tsx` |
| Placement rule | `server/services/sentenceTiles/rules.ts` → `resolvePlay` |
| Worth 0 | `server/services/sentenceTiles/bag.ts` → `tilePoints` |
| Kept out of every bag | `bag.ts` → `POOLS` (built once from the tile set) |
| Display facts | `SentenceTilesService.wordInfo` (the authored entry overrides det) |

Twenty-two words on three tabs of the Free menu (owner, 2026-12-09): **Particles** — 了 的 吗 吧 呢
得 地 着 过 啊; **Measure words** — **个** gè, **本** běn, **只** zhī, **杯** bēi, **次** cì, **些** xiē,
moved out of the misc bag because each needs the right noun (and usually a number) around it, which
made them too hard to use as dealt tiles; and **Misc**, six **helper words** —
**都** dōu "all", **也** yě "also", **就** jiù "then", **很** hěn "very", **不** bù "not", **还** hái
"still": not particles, but words a line often needs to sound natural (owner, 2026-12-09: free
words should include "words that are needed to make sentences sound more natural"). They were
Desc-bag adverbs until then (都 也 就 很 不 core words with a fixed share; 还 was never in the tile
set); joining the list takes them out of the bag and zeroes them, including copies already in racks. Any player may place any number of copies, on any
turn, alongside rack tiles. They come from no rack and no bag. On the board their `tileId` is
`null`; in a play body they go as `{ freeWord, row, col }`.

- **Worth 0, wherever they sit.** That includes bag copies of 了 / 的 / 吗 / 吧 / 呢 still in a
  rack or on the board in a game dealt before 2026-12-02 (`tilePoints` zeroes the word, not the
  tile). It also lowers those players' leftover-rack penalties.
- **A play must use at least one rack tile.** Without this, 吗 added to the end of a long line
  would re-score the whole line (a line scores its board tiles too) at no cost.
- **Still no client text reaches the judge**: the server checks every `freeWord` against its own
  list.
- **Authored readings, not det's.** det's default sense for 得 / 过 / 地 is the content word
  (dé "to get", guò "to cross", dì "ground"), and 啊 is not yet discoverable, so the list carries
  each word's grammar reading (the particles' neutral tone; 都 dōu not dū "capital", 还 hái not huán "return") and a short gloss.
- A play may hold up to 24 placements (a rack's worth plus free words between them).

---

## 3. Rules

Code: `server/services/sentenceTiles/rules.ts` → `resolvePlay`, `scoreLine`; the end of a turn is
`SentenceTilesService.ts` → `advanceTurn`. Constants: `server/contracts/sentenceTiles.ts`.

| Rule | Value |
|---|---|
| Board | 13 × 13, one tile per square (multi-character words included) |
| Rack | 12 tiles (`SENTENCE_TILES_RACK_SIZE`; the pilot measured 11 — raised 2026-11-22 for two even rows of 6. Games dealt earlier keep 11), split 4 noun / 2 misc / 3 verb / 3 describer, in that slot order (§ 2; 3 each before 2026-12-09 — a game keeps the split it was dealt) |
| Opening | The first line on an empty board covers the centre square (row 6, col 6) and holds ≥ 2 tiles |
| Every later line | Includes ≥ 1 tile already on the board |
| Every play | Places ≥ 1 tile from your rack (free tiles alone are refused) |
| A play | Tiles from your rack, plus any free grammar tiles (§ 2a), in one row (across, read left→right) or one column (down, read top→bottom), no gaps. The **line** is that run extended through adjacent board tiles in both directions. Only the line is judged |
| Score | Sum of every tile's points in the line (board tiles too), plus **10** for a line of **6+** tiles |
| Rejected line | Tiles go back; the turn does **not** pass. No limit per turn (the 3-per-turn cap was removed 2026-12-09); only the daily AI checks (§ 6 guard 6) bound retries |
| Swap | **One free swap per turn** (owner, 2026-12-09): trade any tiles for fresh draws from the same bags (the bags are bottomless). It does **not** use the turn — you still play or pass — and Swap is greyed out (`freeSwapUsed`) until your next turn. The button reads **1/1 Swap** (the count micro-sized, grey and tightly tracked, 2px left of the label; the pill keeps 12px side padding instead of 16px), then **0/1 Swap** once used (`SentenceTilesGamePage.tsx`, `.sentence-tiles-actions__swap-count`). Logged as kind `swap` (migration 212), which, like `rejected`, is not a turn (`SENTENCE_TILES_NON_TURN_KINDS`; `SentenceTilesService.exchange`). A swap alone never sends a draft or accepts a challenge. Before 2026-12-09 a swap was the turn-ending `exchange` (still in older games' history, and still counted as a turn there) |
| Pass | Scores 0 |
| Ending | After **10 turns each** (`SENTENCE_TILES_TURNS_PER_PLAYER`; turn 20 = the 20th play, pass or (pre-2026-12-09) exchange; rejected lines and free swaps not counted; `SentenceTilesService.ts` → `advanceTurn`). Higher score wins; equal is a draw. Nothing is added or taken for tiles left in a rack. A game dealt earlier that is already past turn 20 ends on its next completed move. (Until 2026-12-02: going out with the bag empty, or 4 scoreless turns in a row) |
| Resign | Active games only; the opponent wins |
| One game per pair | **Two players may have only one pending or active game between them**, whoever started it (owner, 2026-12-09). Checked under the pair's advisory lock when a game is created and when a draft's opening (play or pass) sends it, so two crossing drafts can't both go out; a draft itself doesn't count. Error: "You already have a game going with this player. Finish it first." (`SentenceTilesService.ts` → `assertNoOpenGameBetween`, `openDraftOrThrow`; `ISentenceTilesDAL` → `countOpenGamesBetween`). The opponent picker shows **Open game** for such a player and goes to that game (`SentenceTilesPage.tsx` → `openGameByOpponent`) |

There are no premium squares.

### Challenge lifecycle

| Status | Meaning | Who can see it |
|---|---|---|
| `draft` | Created; the challenger has not moved. **Not a game yet** — see below | Challenger only, and only on the game page (no list shows it) |
| `pending` | The challenger moved; waiting for the friend | Both. The friend can **decline** or make any move to accept |
| `active` | The friend accepted by moving | Both |
| `finished` | Ended by § 3 "Ending" or a resignation | Both |
| `declined` / `cancelled` | The opponent declined / the challenger withdrew before an accept, **or** either player blocked the other (any unfinished game, no winner — `SentenceTilesDAL.cancelOpenGamesBetween`, 2026-12-14) | Both |

The challenger can withdraw a `pending` game (`cancel` → `cancelled`).

**A game with no move played is not a legal state** (user call 2026-12-02). The `draft` row
exists only because the challenger needs a dealt rack to compose the opening. Leaving it
without an opening **hard-deletes** it, like abandoning an empty new doc. Its rejected
attempts in `sentence_tile_moves` go with it (`ON DELETE CASCADE`). The friend never saw it.
Code: `src/features/sentenceTiles/useDiscardDraftOnLeave.ts`,
`SentenceTilesService.ts` → `discardDraft`, `SentenceTilesDAL.ts` → `deleteDrafts`.

| Trigger | Where |
|---|---|
| The game page unmounts (Back, browser back, any in-app navigation) | `useDiscardDraftOnLeave` → `DELETE …/:id` |
| `pagehide` (tab close, reload, leaving the app's origin), sent with `keepalive` | same hook |
| The forfeit flag's **Withdraw** on a draft: it just leaves the page, which discards | `SentenceTilesGamePage.tsx` → `onSimple` |
| Backstop for a killed app or a lost request: every list read and every new game first deletes the caller's leftover drafts | `SentenceTilesService.ts` → `listGames`, `createGame` |

A draft whose opening is with the judge right now (`judgeStartedAt` newer than 60 s) is never
deleted, and the client skips the discard while a move is in flight: an accepted opening turns
the game `pending` and must survive. A concurrent cache-hit opening holds the row lock, so the
`DELETE` re-checks `status = 'draft'` after it commits and leaves the now-`pending` game alone.
The game page answers a 404 on load by replacing itself with `/sentence-tiles`. This is the usual
result of reloading a draft, because the reload's `pagehide` scraps it.
Other players' drafts against you do not count toward your 8-game cap (`countUnfinishedGames`).

---

## 4. The judge

Code: `server/services/sentenceTiles/sentenceJudge.ts` → `judgeLine`; client
`server/services/anthropicClient.ts` → `getSentenceTilesAiClient` (its own key,
`SENTENCE_TILES_AI_API_KEY`).

- **Claude Sonnet 5.5 at `medium` effort** (raised from `low` 2026-12-02; `max_tokens` 8000),
  structured output `{ legal, reason, natural, tip }` (v4; strings, `""` = none), parsed by
  `parseVerdictText` (empty → null, length caps, a `natural` that only repeats the line or holds
  no Han is dropped). All three are shown in the verdict popup (§ 9):
  - `reason`: one English sentence. What is wrong on a rejection, a translation on an acceptance.
    It never restates the line (v6, owner 2026-12-08: the verdict popup already shows the line
    above it): an acceptance is the bare translation, a rejection quotes only the words at fault.
  - `natural` → `naturalPhrasing`: how a native speaker would most naturally say it (for a
    rejection, what the player most plausibly meant), in Chinese, with **any** words. The prompt
    tells the judge that tiles are dealt at random from a small rack, so it must not mark a line
    down for a word the player may not have had. The popup frames it the same way ("Your tiles may
    not have allowed this. The line still counts."). It is **rack-blind** (owner, 2026-12-02): the
    judge never sees the rack, so verdicts stay cacheable per line.
  - `tip` → `grammarTip`: the grammar tip (below), with `tipWord`, an enum of the free words
    that names the particle the tip adds. `parseVerdictText` keeps the tip only when `tipWord` is
    a free word that the tip text mentions (v5; a probe tipped "Add 很 before 有趣", and 很 is not
    free).
- **The plain-language rule** (owner, 2026-12-02, version 5): the player is a casual learner, so
  `reason`, `tip` and every other learner-facing text may use no grammar word beyond the parts of
  speech (noun, verb, adjective, adverb, pronoun, conjunction, number, measure word). The prompt
  bans the terms v4 used ("adverbial particle", "fragment", "relative clause", "possessive",
  "subject" …) and asks for a friend's phrasing ("地 needs a verb after it", "this stops before the
  thought is finished"). A free grammar word is named by its character.
- The system prompt is frozen and cacheable. It started from the pilot's `judge-rules.md`: a natural,
  complete sentence or utterance; bizarre lines and fragments are illegal; order is as given.
- **Judge the language, never the content** (v9, owner 2026-12-09): the line was said to no one
  real and may come from a game, a story, a joke or a hypothetical, so the judge rules only on how
  the words fit together (word order, a missing or wrong word, a word used as a part of speech it
  can't be, a pairing no native speaker would make in any situation), never on whether what it says
  is true, likely, possible or kind. Trigger: 上周|你|死|了 was rejected in v8 because "you died"
  can't be said to a living person.
- **The "some ordinary situation" rule** (added 2026-12-02): a line arrives with no conversation
  around it, so the judge must imagine one. A line is legal if a native speaker would say it in
  *some* situation, real or imagined (widened from "everyday" in v9 — see the next rule). Leaving a subject or object implicit or generic (接人, 吃饭, 他走了)
  is not grounds for rejection, nor is a more common sentence existing. A rejection must say what
  is wrong with the line *as laid*, not rule on a sentence the judge would prefer. Trigger:
  家人在接人 was rejected and the judge offered 家人在接我, assuming who was being picked up. In an
  A/B run (2 samples each, `low` effort), the new prompt flipped 家人在接人 / 老师在接人 / 我在等
  to legal and still rejected every bizarre/fragment control (鞋子喝河, 桌子在接人, 我喝书, 我的, 很高).
- **The "try every reading" rule** (added 2026-12-02, version 3): before rejecting, the judge
  must try every split of the line, in particular an opening greeting/interjection (你好, 喂, 好的,
  对, 哈哈) or form of address (妈妈, 老师, a name) standing alone before an imagined comma. Legal
  if any reading works. Trigger: 你好|发音|真的|不|可爱 was rejected because the `low`-effort judge
  read 你好 only as the subject/possessor of 发音; v3 accepts it as 你好，发音真的不可爱.
- **The grammar tip** (added 2026-12-02, version 3; its own `tip` field since version 4): the
  prompt lists the free grammar words (built from `SENTENCE_TILES_FREE_WORDS`, so it cannot drift
  from the Grammar menu). After ruling on the line as laid, the judge may give ONE tip, "Add 了
  after 吃 — 我吃了饭.", when one particle would make a rejected line legal or an accepted line
  clearly more natural. A tip never changes the verdict, and `natural` must not repeat what the tip
  already covers. Version 3 appended it to `reason`; version 4 stores it in
  `sentence_tile_verdicts."grammarTip"` (migration 209). It is cached with the verdict, and the server does **not** check
  that it is placeable: the judge sees only the words, not which tiles were already on the board,
  so a tip may call for a slot between two fixed board tiles. On an accepted line the tip is
  advice for next time (the line is already played).
- The user message is the line only, shown as separated tiles and joined text.
- A refusal, truncation or API error returns `unavailable`. The player sees "Judging is
  unavailable right now"; nothing is recorded as illegal.
- **Not enabled: server-side refusal fallbacks.** The installed `@anthropic-ai/sdk` (0.77) predates
  the `fallbacks` parameter. Revisit on an SDK upgrade.

**Every verdict is cached by line and judge version** (`sentence_tile_verdicts`, unique on
`(language, line, "judgeVersion")`, where `line` is the words joined with `|`). Within one judge
version an identical line never costs a second call, which also makes rulings consistent across
games. The table doubles as the training log for the future scorer.

**Judge versioning** (migration 208): `sentenceJudge.ts` → `SENTENCE_JUDGE_VERSION` names the
judge setup, and the cache (`SentenceTilesDAL` → `findVerdict`) matches only rows from the current
version. **Bump it whenever anything that can change a ruling changes**: the prompt, the model, the
effort, or the user-message format. Each line is then judged once more on its next play; older
rows stay as training data. Version 1 = the original prompt; 2 = the "some ordinary situation" rule;
3 = `medium` effort + the "try every reading" rule + the grammar tip; 4 = structured `natural` +
`tip` fields and the rack-limit framing; 5 = the plain-language rule + `tipWord`; 6 = `reason` never restates the line; 7 = the helper words 都 也 就 很 不 还 join the free words ("free grammar words", not "particles"); 8 = "one sentence, one usage": when `reason` or `tip` explains how a word is used, it may describe only the use its one natural sentence demonstrates (`natural`, else the line itself; for a tip, its improved line), never other uses or a list of alternatives (owner, 2026-12-09). 9 = "judge the language, never the content": a line may come from a game, a story, a joke or a hypothetical, so it is ruled only on how the words fit together, never on whether what it says is true, plausible or kind to say (owner, 2026-12-09; v8 rejected 上周|你|死|了 as "can't be said to a living person"). The plain-language examples no longer include "an opinion can't be sad", a content ruling. 10 = the measure words join the free words (the prompt's list and `tipWord`), and the prompt says "free words". Verdicts from versions 1–3 have no `naturalPhrasing` (a
v3 tip is still inside their `reason`).

---

## 5. Concurrency

Code: `SentenceTilesService.playTiles`.

1. **Validate** against an unlocked snapshot: your turn, under the rejection cap, a legal shape.
2. **Verdict**: from the cache, or one guarded judge call (§ 6), made outside any transaction
   because it takes seconds.
3. **Apply** in a transaction holding the game row (`FOR UPDATE`). If the game's `version` moved
   since step 1, the play is refused with a 409. Otherwise the move is written and `version` bumps.
   A rejected line logs a `rejected` move and does not bump `version`.

Swap, pass, resign, decline and cancel are single transactions on the locked row. Game creation
takes advisory locks on both players (`ISentenceTilesDAL.lockUsers`, seed 204) to enforce the
active-games cap ([API_ABUSE_HARDENING.md § 1a](./API_ABUSE_HARDENING.md)).

---

## 6. Abuse protection (AI spend)

Constants: `server/contracts/sentenceTiles.ts`. Order of checks in `SentenceTilesService`
(`playTiles` → `judgeFresh`):

| # | Guard | How it is enforced |
|---|---|---|
| 0 | Feature testers only, both players, and neither may have blocked the other (migration 219; accepted friends until 2026-12-14) | `assertTester` on every endpoint; `createGame` checks `UserBlockDAL.isBlockedEitherWay` and the opponent's flag |
| 1 | **No client text reaches the model** | The client sends tile ids + cells (and free words, checked against `SENTENCE_TILES_FREE_WORD_SET`); the server builds the line from its own rack/board state (all words from the fixed tile set or the free list) |
| 2 | Cached lines are free | `findVerdict` before any call |
| 3 | ~~3 rejected lines per turn~~ — **removed 2026-12-09** (owner), when guard 6 dropped to 10; a player may retry a turn until their daily checks run out | — |
| 4 | **1,000 judge calls per rolling 24 h across all players** | `countVerdictsLastDay` |
| 5 | **One judge call in flight per game** | `claimJudge`: one `UPDATE … WHERE version = $v AND judgeStartedAt is null/stale(60 s)` |
| 6 | **10 judge calls per player per local day** (`SENTENCE_TILES_DAILY_JUDGE_LIMIT`; 40 until 2026-12-09) | `reserveJudgeCall`: one conditional upsert-increment on `sentence_tile_judge_usage`; refunded if the request never reached Anthropic |
| 7 | **8 unfinished games per player** (both sides checked at creation) | count under advisory locks |
| 8 | Raw request volume | the global `writeLimiter` (600 writes / 5 min / user) |
| 9 | Kill switch | revoke `SENTENCE_TILES_AI_API_KEY`: judging stops, the rest of the game keeps working |

Worst case at the global ceiling is about $10/day (owner's estimate, Sonnet pricing).

---

## 7. Data model (migration 204)

`database/migrations/204-create-sentence-tiles.sql`. DAL: `server/dal/interfaces/ISentenceTilesDAL.ts`,
`server/dal/implementations/SentenceTilesDAL.ts`. Per-user data; **not** on `/data-ppe-to-dev`.

| Table | Purpose |
|---|---|
| `sentence_tile_games` | One game: the two players (`playerAId` = challenger), `status`, `turnUserId`, `board`, `rackA`, `rackB`, `bag` (jsonb; **vestigial** since the bottomless bags: new games write `[]`, nothing reads it — [DEFERRED_WORK.md § 67](./DEFERRED_WORK.md)), scores, `scorelessTurns` (still counted, no longer ends anything), `version` (the poll compares it), `judgeStartedAt` (in-flight marker), `winnerId`, timestamps. **Racks are server-only**: a read returns only the caller's rack |
| `sentence_tile_moves` | Move log: `play`, `exchange` (old turn-ending swap), `swap` (the free swap, migration 212; not a turn), `pass`, `resign`, `rejected` (not a turn), with `turnNumber`, `placements`, `lineWords`, `points`, and `verdictId` (play / rejected: the verdict the move got, migration 209; NULL for older moves, which fall back to the newest verdict for their line, `ISentenceTilesDAL.findLatestVerdict`). The opponent's rejected attempts are never sent to a client |
| `sentence_tile_verdicts` | Verdict per `(language, line, "judgeVersion")` (migration 208): `legal`, `reason`, `naturalPhrasing`, `grammarTip` (judge v4+, migration 209), `model`, `requestedBy`. Cache + training log |
| `sentence_tile_judge_usage` | `(userId, usageDate)` → count: the per-player daily cap. `usageDate` is the 04:00-bounded local day (`utils/streakDate.ts` → `streakDateOf`), the dictionary AI cap's convention |
| `sentence_tile_messages` | The players' chat (migration 217, § 9 "Chat"): `gameId`, `userId` (sender), `body` (1–300 chars, `SENTENCE_TILES_CHAT_MAX_CHARS`), `createdAt`; index (`gameId`, `id`). Does **not** bump the game's `version`. No read state: unread is per device |

The current turn number is derived (completed moves + 1), not stored.

---

## 8. Endpoints

Router: `server/routes/sentenceTilesRoutes.ts` (mounted in `server.ts` behind the flag).
Controller: `server/controllers/SentenceTilesController.ts`. Wire types: `server/contracts/sentenceTiles.ts`.
Every request may carry `tz` (query on GET, body on POST) for the judge budget's local day.

| Method + path | Body | Returns |
|---|---|---|
| `GET /api/sentenceTiles/games` | — | `{ games: SentenceTilesGameSummary[] }` (never a draft; sweeps the caller's leftover drafts first) |
| `POST /api/sentenceTiles/games` | `{ opponentId }` | `SentenceTilesGameView` (a draft; you move first) |
| `GET /api/sentenceTiles/games/:id[?since=N[&chatSince=M]]` | — | `SentenceTilesGameView` (with `chat`, the thread), or **204** while still at version N — and, when `chatSince` is sent, while the newest chat message id is still M |
| `POST …/:id/messages` | `{ body }` | `SentenceTilesChatResponse` (`{ chat }`, the whole thread). Draft / pending / active games only; 400 empty, too long, or the thread full (`SENTENCE_TILES_CHAT_MAX_MESSAGES`). `SentenceTilesService.sendMessage` |
| `GET …/:id/moves/:moveId/verdict` | — | `SentenceTilesVerdictView` for one judged move (a play by either player, or **your own** rejection; anything else 404). `SentenceTilesService.getMoveVerdict` |
| `POST …/:id/play` | `{ placements: [{tileId,row,col} \| {freeWord,row,col}], direction }` | `SentenceTilesMoveResponse` (`outcome` accepted / rejected, `verdict`: the popup's `SentenceTilesVerdictView`, `game`) |
| `POST …/:id/exchange` | `{ tileIds }` | `SentenceTilesMoveResponse` |
| `POST …/:id/pass` · `/resign` · `/decline` · `/cancel` | — | `SentenceTilesMoveResponse` (`cancel`: a `pending` game only) |
| `DELETE /api/sentenceTiles/games/:id` | — | **204** always. Scraps the caller's draft; a no-op on anything else, so it is safe to fire blind on leave |

Errors: 403 non-tester, 404 not your game (or a draft you are not the challenger of), 400 rule
violations (player-facing message), 409 game moved / judge busy, 429 daily or global judge cap,
503 judge unavailable.

---

## 9. Pages

| Route | Page | Notes |
|---|---|---|
| `/sentence-tiles` | `src/features/sentenceTiles/SentenceTilesPage.tsx` | Node page with the footer (Menu tab); Back arrow (`navigateBackOr` → `/`). Groups: Your move / Their move — **live games only** (owner, 2026-12-09). The header's **Past games** button (`history` icon) raises `SentenceTilesPastGamesSheet.tsx`, a SheetPanel listing finished and declined games; **withdrawn challenges (`cancelled`) are shown nowhere**. Rows are shared through `SentenceTilesGameRows.tsx` (`GameGroup`). **New game** → inline picker of the people you follow (`fetchFollowing`) → creates the draft and opens it (a friend you already have a pending / active game with shows **Open game** instead, which opens that game) |
| `/sentence-tiles/:gameId` | `src/features/sentenceTiles/SentenceTilesGamePage.tsx` | Footerless, **non-scrolling** node page (`NodePage footerless scrollable={false}`; the board fills the free height so the rack and buttons stay pinned to the bottom edge, and only the board pans): Back arrow (`navigateBackOr` → `/sentence-tiles`), no title; header scores (left) + History button + judge counter + Pass + forfeit flag (right); board with the turn fraction over its top-right corner; tapped-word info strip (word, short definition, and at its right edge the Reader's **More Info** key — `src/reading/ReaderMoreInfoKey.tsx`, compact — which opens the word's eip in the Dictionary page's configuration via `src/hooks/useWordEip.ts` + `EipSheet`; owner, 2026-12-09); rack; Play / Recall / Swap / Free, or the waiting line in the same always-reserved row; the History sheet (`SentenceTilesHistorySheet.tsx`, the move log, below); the verdict popup (`SentenceTilesVerdictPopup.tsx`, below); the game-over popup (`SentenceTilesGameOverPopup.tsx`, below); the forfeit confirmation (`SentenceTilesForfeitPopup.tsx`, below); the judge-limit popup (`SentenceTilesJudgeLimitPopup.tsx`, below) |

Entry point: the Menu popover row **Sentence Tiles** (`menuDestinations.ts`), shown only when the
flag is on **and** testing features are on (`useTestingFeatures`). It wears the `moss` hue
(`COLORS.moss*` / `RAMP.moss`, a leafy green added for this game, outside the v2 ramp), which no
other Menu row uses. `sentenceTilesStyles.ts` → `TILES_HUE`.

- **No title** (owner, 2026-12-08): the header draws the Back arrow, the scores, and its right slot
  (NodePage `title=""`, also while loading or on a load error).
  The browser tab still reads "Sentence Tiles" (`usePageTitle`).
- **Header right slot** (`headerExtraActions`): **History** (the History sheet, below), **Chat** (`chat_bubble`, every state; the Chat sheet, § "Chat" below), the **judge counter** (below, in every game state), then
  **Pass** (`skip_next`, your turn, not in a draft) and the
  **forfeit flag** (`flag`): Resign in an active game, Decline a challenge you received, Withdraw
  your own draft/pending challenge (`forfeitMove`; on a draft, Withdraw just leaves the page, which discards it — § 3 "Challenge lifecycle"). A tap opens the **forfeit confirmation**
  (`SentenceTilesForfeitPopup.tsx`, owner 2026-12-09; it replaced a tap-twice "armed flag"): the
  verdict / game-over card with a question headline ("Resign this game?", "Decline the
  challenge?", "Withdraw the challenge?", or "Discard this challenge?" for an unsent draft), a
  one-line consequence, and **Cancel** beside the action in the red ramp (`RAMP.red.mid`). Only
  that red button sends the move.
- **Scores, in the header** (owner, 2026-12-08): right of the Back arrow, two numbers split by
  a vertical hairline — yours left, the opponent's right, **no names**; each sits on a pill in its
  player hue's tint (`PLAYER_HUE`, below), ink on top (`SentenceTilesGamePage.tsx`
  → `HeaderScores` / `ScorePill`, through NodePage `headerLeadingContent` → PageHeader `leadingContent`, a slot
  drawn outside the back arrow's tap area). They used to be a labelled row on the page above the board.
- **No state line or banners** (owner, 2026-12-08): nothing sits between the header and the board, to give
  the board the space. The state line ("Waiting for X to accept.", "X challenged you.") and the
  move-outcome banners ("Your turn.", "Swapped N tiles.", "You passed.") are gone. What
  replaced the parts that mattered:
  - **The waiting line** (owner, 2026-12-09): the action row (Play / Recall / Swap / Free) is
    **always reserved** at one pill's height (`PILL_BUTTON_HEIGHT_PX`), in every state, so the
    rack and board never move when the turn passes. When it isn't your turn to play, the row holds
    a muted status line instead: "Waiting for X to play…", "Waiting for X to accept…" (your own
    pending challenge), or "Game over" (`SentenceTilesGamePage.tsx` → `waitingMessage`). A
    challenge you received is your turn (your first move accepts it), so it shows the buttons.
  - **Errors** (a refused move, a failed verdict fetch, "The board is full.") raise an error toast
    through the app notification system (`useNotify`, id `sentence-tiles-error`, so a retry replaces
    it in place; docs/NOTIFICATIONS.md). A network failure raises nothing of its own (the app-wide connection notice covers it). `SentenceTilesGamePage.tsx` → `notifyError`, `notifyCallError`.
  - **An ended game** opens the game-over popup (below).
- **Board** (`SentenceTilesBoard.tsx`): 48 px cells in their own scroller panning both ways
  (`touch-action: pan-x pan-y`; the page sets `horizontalPan`), centred on the middle square at
  mount. The scroller has no fixed height (it was capped at `min(58vh, 640px)` until 2026-12-08,
  which let the page itself scroll): it fills `.sentence-tiles-play-area`, a `flex: 1` box, so
  the window is whatever height the header and the bottom group (info strip, rack, buttons) leave. On desktop a mouse click-and-drag pans it on both axes (`src/hooks/useDragScroll.ts` →
  `useDragScroll` with `axis: "both"`; grab / grabbing cursor, which the cells inherit); a press that
  moves under 4 px stays a click, and the click ending a drag is swallowed. No visible scrollbars,
  and all four edges of the visible window fade out (two intersected
  `mask-image` gradients).
- **Pinch zoom** (owner, 2026-12-09; `SentenceTilesBoard.tsx` § Pinch zoom): two fingers zoom the
  grid from 0.6× to 2× (`ZOOM_MIN`, `ZOOM_MAX`) around the point between them, and moving both
  fingers pans; a desktop trackpad pinch (ctrl + wheel) does the same. The grid is scaled with a
  CSS transform inside a sizer box sized to the scaled board, so tile text scales with the tiles and
  the scroll area follows the zoom. Mid-pinch it writes to the DOM directly; the zoom goes to
  state on release, where `cellAt` (from the grid's live rect) and dragged unsent tiles
  (`DraggableBoardTile` `zoom`, finger travel ÷ zoom) use it. The browser's own page pinch is
  blocked on the board. The zoom is not remembered between visits.
- **Player colours** (owner, 2026-12-08; `sentenceTilesStyles.ts` → `PLAYER_HUE`, `RAMP.blu` yours,
  `RAMP.org` the opponent's — **placeholders**, changed in that one constant). Everything a player
  owns wears their hue: the History rows and score pills (`tint`), and every tile — a committed
  board tile in the hue of whoever played it (its `turn` matched to that turn's play in the move
  log, `SentenceTilesGamePage.tsx` → `committedFace`), and your unsent tiles (the rack and the
  tiles placed this turn, `UNSENT_FACE`), **all at the same pale `tint`**: no tile is ever drawn in
  a stronger shade (owner, 2026-12-09). A swap pick turns red at the same strength
  (`SWAP_PICK_FACE`, `RAMP.red.tint`). The most recent play is told apart by motion (below), not
  colour; it was a stronger `mid` until 2026-12-09.
- **The last play hops** (owner, 2026-12-09; replaced a stronger shade for it): the most recent
  play's tiles run the play wave **once** — hop one after another in reading order — when the
  page opens, when a new play lands (except your own just-accepted play, which has just waved
  while being judged), and every 30 s after (`SentenceTilesGamePage.tsx` § LAST PLAY WAVE,
  `LAST_PLAY_WAVE_MS`; `SentenceTilesBoard.tsx` → `SeatedTile`; the shared hop is
  `usePlayWave.ts`). Not under `prefers-reduced-motion`.
- **Selection is an outline only** (owner, 2026-12-08): a selected tile (a rack tile, an exchange
  pick, or a tapped **board** tile, committed or unsent) keeps its fill and gains the icon editor's **design-tray pick ring** — a 2px ink band traced round
  the whole slab, face and stepped wall (`tileStockShadow(face, lift, selected)`, the same recipe as
  `components/miniCardStock.ts` → `cardStockSelectedShadow`, rebuilt because features/ are
  exclusive). It replaced the moss-MID fill. Board selection is `selectedCell` on the game page
  (`SentenceTilesBoard` → `SeatedTile` / `DraggableBoardTile` `selected`, which also lift the
  tile above its neighbours so they don't paint over the ring). One selection at a time: tapping
  a board tile clears the rack's and vice versa; tapping it again, or an empty square, deselects;
  a selected unsent tile stays selected when dragged to another square, and the selection is
  dropped once its square empties (recalled, returned to the rack).
- **Tiles** (`TileFace.tsx`): the add-cards page's **card stock** (acp,
  `src/components/miniCardStock.ts`) rebuilt in `sentenceTilesStyles.ts` → `tileStockShadow`:
  a face (cream by default; in play, the owner's player hue — see Player colours) on a 3 px iso wall stepped down-right, the rounded edge, and the app's 1px outline (`COLORS.border`) as an inset ring on the face with the rim light just inside it (`roundedEdgeRimLight(face, 1)`) — added because the cream face lacked contrast on the light page. Rack tiles
  sit straight on the page (no tray), sized from the rack's measured width so a full rack (12) always fits two rows of 6 (`SentenceTilesGamePage.tsx` → `rackTilePx`, max 50px), and float with a translucent ink cast shadow (theme/shadows.ts → `shadowInk`; `SHADOW.raised` at rest, spreading toward `SHADOW.float` while held — not acp's solid ground-tone blot); board tiles are grounded (wall only). A board tile is **seated** halfway into its square: drawn shifted up-left by half the wall thickness, so the empty squares' plane bisects the tile's depth — the face overhangs the square up-left by 1.5 px and the footprint (the wall's bottom edge) overhangs it down-right by the same (`SentenceTilesBoard.tsx` → `SEAT_SHIFT_PX`, `SeatedTile`). The squares are 5 px apart (`GAP_PX`), so a seated tile still leaves white before an empty neighbour.
  **Rack zones** (`RackZones.tsx`, layout in `rackZoneLayout.ts`): the rack shows two rows of 6.
  Each run of slots that draws from one POS bag sits on a coloured band with a micro-caps caption:
  NOUN (`blu`) and DESC (`pur`) on the top row, VERB (`org`) and MISC (`yel`) on the bottom. Colours
  are RAMP's `surface` tier, because `tint` vanished against the page. Bands have no outline. A band
  is drawn per run, from each tile's `bag` (the game view adds it: `SentenceTilesService.buildView`
  → `bagOf`), so racks dealt before the POS bags still get truthful colours, in shorter runs. A slot
  emptied this turn keeps its spot on its band. The tile size is the largest that fits every row
  (`rackZoneTilePx`, max 50 px).
  The rack is **positional**: a tile placed this turn leaves an empty slot (its neighbours do not
  close up), and after a play or swap the server draws each replacement into the slot it vacated
  (`server/services/sentenceTiles/bag.ts` → `refillInPlace`, from the same POS bag), so kept tiles never move.
  The word is set in cpcd's **row** layout (`ForeignText layout="row"`) with its pinyin over each
  character **inside the tile**, always `xs` (two 22 px columns fit the square; 1-char tiles are
  `xs` too, so every glyph on the board and rack is one size). Tone colour follows the learner's
  `showPinyinColor` setting (`useFlashcardLearnSettings`, the toggle the flp and other games
  honour). Pinyin and that setting come from `TilePinyinContext.tsx` (the game page provides
  `game.words`; a free word falls back to its authored reading), so no tile host threads them. A 3–4-character word from a game dealt before
  the word-length cap (§ 2) falls back to the **block** layout (triangle / 2×2), pinyin hidden.
  Two long syllables (e.g. *shuāng chuáng*) can spill past the tile's edges. **No point values
  are printed** — scoring is provisional while the AI judges lines.
- **Placing — drag and drop** (`DraggableRackTile.tsx`, acp's gesture from `AddCardsPage.tsx` →
  `DraggableCard`): pick up a rack tile and it scales to 1.12× while its shadow eases out; it
  tracks the finger 1:1; the board lights the free square under it (the ink ring alone; the moss fill was dropped 2026-12-09) through
  its imperative handle (`cellAt`, `setHover` — hover state lives in the board so a drag never
  re-renders the page or the tile). Released on a free square it lands as an unsent tile; anywhere
  else it springs home. Taps still work as a fallback: tap a rack tile to select it, then an empty
  square. Tap a committed tile to see its pinyin + dd. **Play** sends tile ids and free words; the
  direction is inferred (`inferDirection`). **Swap** switches the rack into select-to-return mode
  (drag is off while swapping).
- **Free** (the fourth action button, labelled "Grammar" until 2026-12-09; `GrammarTray.tsx`, still called the Grammar menu in code and below): raises a card-stock tray just above
  the button, listing the free tiles (§ 2a) on three **tabs** — Particles, Measure words, Misc —
  each two rows of five so switching never resizes the card; the selected tab wears the footer
  selector's look (flat `cardBeige`, hairline outline) and the menu reopens on the last tab used, each with its pinyin inside the tile and a
  one-word caption under it. It is not a dim: a transparent catcher closes it on an outside tap. Tapping a word
  closes the tray and drops the tile on the free square nearest the middle of the visible board
  window (`SentenceTilesGamePage.tsx` → `spawnFreeTile`; the board reports the square via its
  handle's `visibleCentre`). From there the player drags it into place.
  **Or drag it straight out** (owner, 2026-12-09): moving a tray tile more than 6 px lifts a
  board-size ghost in your hue that follows the finger, and the panel fades **at once** (kept
  mounted so the gesture lives; until 2026-12-09 it waited for the finger to leave the panel).
  The board lights the free square under the ghost. Releasing places the tile there (off the
  board: nothing) and closes the tray either way; there is no cancel. (`GrammarTray.tsx` § DRAG OUT;
  `SentenceTilesGamePage.tsx` → `onFreeDragHover`, `onFreeDragDrop`.)
- **Play while judging** (owner, 2026-12-09): the Play button keeps its "Play" width and shows a
  small spinner over the hidden label, instead of switching to "Judging…", which widened the
  button and wrapped the action row. When Play is tapped the **play wave** runs **once**: the
  placed tiles hop (rise with a small cast shadow, drop back) one after another in reading order,
  and the result waits for that pass to finish so even a cached verdict shows which tiles went
  (it looped until the verdict landed until owner, 2026-12-09) (`sentenceTilesStyles.ts` → `PLAY_WAVE`, `playWavePassMs`;
  `DraggableBoardTile.tsx` § PLAY WAVE, via `usePlayWave.ts`; `SentenceTilesGamePage.tsx` → `onPlay`, `playing`).
- **Swap motion** (owner, 2026-12-09; `SentenceTilesGamePage.tsx` § SWAP_ANIM): switching the action
  row into or out of swap mode remounts its button group, which rises in button by button.
  Confirming a swap sinks and shrinks the picked tiles out of their slots, staggered, while the
  call runs; the new rack waits until that has played out, then every tile new to the rack pops
  up into its slot (`rackSlotMotionSx`). The pop-in also plays for the refill after a play, and
  for the picked tiles if the swap fails. None of this, nor the play wave, plays under
  `prefers-reduced-motion`.
- **Moving unsent tiles** (`DraggableBoardTile.tsx`): every tile placed this turn, rack or free,
  can be picked up with the same pickup look and dropped on another free square. It sets
  `touch-action: none` so a finger drags the tile, not the board, and `data-drag-scroll="off"` so a
  desktop mouse press doesn't start the board's drag-pan (`useDragScroll` skips such targets). The
  board scroller clips, so a tile dragged past the visible window's edge is hidden under the fade
  until it comes back. While the tile is off its square (held, or springing back home), that
  square shows what is beneath it — the empty card face, plus the moss centre dot on the centre
  square — not a blank hole (`DraggableBoardTile` → `onLiftChange`, `SentenceTilesBoard` →
  `lifted`). The square reverts once the tile lands elsewhere or settles back home. It still
  counts as taken, so it never lights as a drop target. The centre dot is a `radial-gradient`
  background on the cell rather than a child element, so it can sit under a lifted tile without
  shifting it.
- **Taking a tile back — drag it onto the rack** (`SentenceTilesGamePage.tsx` → `overRack`,
  `setRackSlotHover`, `onPendingDrop`): the whole rack box is one drop target, but only the spot
  the tile would land in is outlined: while a rack tile is held over the rack, its own empty slot
  lights in the board's drop-target look (the ink ring alone). A free grammar tile has no slot,
  so nothing lights for it. The outline is a `data-drop-target` attribute set on the slot's DOM
  node (found by `data-slot-id`) rather than state, so the page never re-renders mid-gesture. Released there, a rack tile reappears in its own slot and a
  free grammar tile is gone. Released anywhere else that isn't a free square (its own square
  included) the tile springs back. **Recall** still returns every unsent tile at once. Tapping an
  unsent tile only shows its word in the info strip. (A tap-to-delete balloon did this job briefly
  on 2026-12-02 and was removed the same day.)
- **The verdict popup** (`SentenceTilesVerdictPopup.tsx`; owner, 2026-12-02). Every line you send
  to the judge, accepted or rejected, opens the ruling as a popup instead of a banner. It is a
  `MinimizablePopup` (`src/components/MinimizablePopup.tsx`) with **no minimize**, so Close is the
  only exit. Top to bottom:
  1. the outcome (**Accepted · +N** in `successInk` / **Not a sentence** in `dangerInk`) and "You ·
     turn N" / "<opponent> · turn N"
  2. the line as an `sm` cpcd row, one segment per **tile** (the server builds it from the tile
     words' pinyin + dd, so its boundaries match the board). Tap a word for its meaning
  3. the judge's `reason`
  4. **MORE NATURAL**: `naturalPhrasing` as an `sm` cpcd row, captioned "Your tiles may not have
     allowed this. The line still counts." (accepted) or "How it would usually be said. Your tiles
     may not have held these words." (rejected; "Their" for the opponent's line). Hidden when null
  5. **GRAMMAR TIP**: `grammarTip`
  Every Chinese run in 3–5 is inline cpcd: the server segments the judge's texts with the shared
  mixed English/Chinese segmenter (`IDictionaryDAL.segmentTexts`, the Compare panel's and Voice's
  path) into `LongDefinitionPart[]`, rendered by `LongDefinitionDisplay` (prose) or the popup's
  `CpcdParts` (standalone lines). If segmentation fails the popup shows the plain strings.
  Composed by `SentenceTilesService.ts` → `buildVerdictView`.
- **The game-over popup** (`SentenceTilesGameOverPopup.tsx`; owner, 2026-12-08). The verdict
  popup's card (`MinimizablePopup`, no minimize, Close only) for a game whose status is
  `finished`, `declined` or `cancelled` (`sentenceTilesStatus.ts` → `SENTENCE_TILES_ENDED_STATUSES`). Headline: **You won!**
  (`successInk`) / **X won** (`dangerInk`) / **A draw** / **X declined** / **Challenge withdrawn**;
  byline: who resigned (when the last move is a resign), or who withdrew; a finished game also
  shows both final scores (`describeEnding`). It opens once per visit (`gameOverClosed`):
  on opening an already-ended game, or when a move or the heartbeat ends it. It never covers an
  open verdict popup: the final play's ruling shows first, and this follows when it closes.
- **The History sheet** (`SentenceTilesHistorySheet.tsx`; owner, 2026-12-08). The header's first
  action, the `history` glyph, raises a modal `SheetPanel` titled **History** holding the move log
  (`SentenceTilesMoveLog.tsx`, newest first; "No moves yet." when empty). The log used to sit on
  the page under the action buttons; it moved into the sheet to give the board and rack the
  height. The sheet is mounted only while open and reads the live game, so a heartbeat update
  shows in place. The verdict popup's `zIndex` (1210) clears SheetPanel's layers (1200/1201), so
  a verdict opened from the sheet stacks over it and Close lands back on the list.
- **Move log** (`SentenceTilesMoveLog.tsx`, inside the History sheet): every judged row (a play by either player, or your own
  rejection) is a button with a chevron that **reopens that move's verdict popup**. This is the
  only way back to a verdict after Close. The page fetches it once per move
  (`GET …/moves/:moveId/verdict`) and keeps it in `verdictCache`, seeded by each play's own
  response. Exchanges, passes and resignations are plain rows.
  Rows **don't name the player** (owner, 2026-12-08): each row is tinted by who made the move
  (`sentenceTilesStyles.ts` → `HISTORY_ROW_TINT`, the `tint` of each `PLAYER_HUE` — see Player
  colours above). A play shows just its line,
  a rejection "<line> — rejected", the rest "Swapped N tiles" / "Passed" / "Resigned". The
  player's name stays in each row's aria-label.
- **The judge counter** (`SentenceTilesJudgeCounter.tsx`; owner, 2026-12-08). The second item in
  the header's right slot (after History): a borderless 36px-tall button (the outline was dropped to
  save header width; owner, 2026-12-12) with the filled `auto_awesome` glyph in
  `COLORS.aiGenerated` and today's checks as used/limit (`judgeUsedToday` /
  `SENTENCE_TILES_DAILY_JUDGE_LIMIT`); both turn `dangerInk` at the cap. A tap toggles the
  **judge-limit popup** (`SentenceTilesJudgeLimitPopup.tsx`): "N AI checks left today", "U of L
  used", and the rules in plain words — every new line is judged; L checks a day across all
  games, reset at 4 am (the 04:00 local day of `sentence_tile_judge_usage`); a line judged before
  is free (§ 6 guard 2); a rejected line doesn't end your turn, so fix it and retry while checks
  last (the per-turn rejection rule and its "this turn: N of 3" count left with the cap,
  2026-12-09). Close or a scrim tap closes it.
  **Motion = td's menu** (`src/theme/tuckFlight.ts`, shared with DECK_TOWER.md § "The menu
  row"): the card shoots out of the counter overshooting into place, and tucks back into it
  (wind-up, dive, fade at the end), each flight measured at its start so a re-tap mid-flight
  turns it around; none under reduced motion. Its card copies MinimizablePopup's sheet
  (`flashCard`, 20px, `SHADOW.popover`, 340px) but is its own component, because
  MinimizablePopup has no origin-anchored flight and unmounts with its caller.
- **Turn counter** (owner, 2026-12-08): a small "N/20" fraction (caption, semibold, `textSecondary`)
  floating over the board's top-right corner (`.sentence-tiles-play-area` →
  `.sentence-tiles-turn-counter`, `pointer-events: none`, so it never blocks a tap or drop). The
  board's edge fade keeps it off any tile. It replaced the "Turn N of 20" line at the screen's
  bottom edge; a bare spacer (`.sentence-tiles-bottom-inset`) still clears the home indicator.
  (Today's judge usage and this turn's rejection count live in the judge counter and its popup.)
- Leaf rules: `useBlockEdgeSwipe(true)`; load effects key on `user?.id`, never `token`.

### Chat

Owner, 2026-12-12. The two players' free-text chat for one game.

- **Button.** `ChatButton` in `SentenceTilesGamePage.tsx`: a bare `chat_bubble` HeaderIconButton
  after History, in every game state. A dot in the opponent's
  hue (`PLAYER_HUE.opponent.mark`) marks an unread opponent message.
- **Unread is per device** (owner's choice): `useChatUnread.ts` keeps the last-read message id in
  localStorage (`sentenceTiles.chatRead.<gameId>`); an open sheet marks everything in it read. The
  server stores no read state.
- **Sheet.** `SentenceTilesChatSheet.tsx`: a modal SheetPanel titled "Chat" (the History sheet's
  pattern). Bubbles wear the players' pale tints (`PLAYER_HUE.*.tint`, the score pills' fill) with
  the 1px outline: yours on the right, the opponent's on the left; a faint time label heads the
  thread and any message sent 15+ minutes after the one before. The composer (`InputBase`,
  multiline up to 4 rows, Enter posts, Shift+Enter breaks a line) caps input at
  `SENTENCE_TILES_CHAT_MAX_CHARS`; a failed send keeps the draft and shows the server's message.
  On a finished / declined / cancelled game the composer becomes a read-only note.
- **Delivery.** A send answers with the thread alone, which the page swaps into `game.chat`
  (`adoptChat`) without replacing the rest of the game state. The opponent's messages arrive by
  the heartbeat (below). **A message never bumps the game's `version`**: `version` is the moves'
  optimistic lock (§ 5), so a message posted while the other player's line is with the judge
  would otherwise 409 that play and waste a judge check. The poll sends `chatSince` (the newest
  message id on screen) next to `since`, and the server answers 204 only when neither moved.
- **Limits.** 300 characters a message, 300 messages a game (`SENTENCE_TILES_CHAT_MAX_MESSAGES`,
  a storage bound; the COUNT-then-INSERT may overshoot by one under a race), plus the global
  `writeLimiter`. No moderation: players are already friends (§ 1).
- **Who can post.** Either player while the game is `draft`, `pending` or `active`
  (`SentenceTilesService.sendMessage`).
- **Messages on a draft** (owner, 2026-12-12). The challenger can write before sending the
  opening move; the sheet says the opponent will see them once it's sent. The opponent can't see
  a draft, so they read the messages when the challenge arrives. A draft that is never sent is
  hard-deleted (`deleteDrafts`), and `sentence_tile_messages."gameId"` ON DELETE CASCADE removes
  its messages with it. The thread rides every game view (`buildView` → `chat`),
  so it stays readable after the game ends.

### Updates: a heartbeat, not a socket

`src/features/sentenceTiles/useGameHeartbeat.ts`. The page loads the game once. Then, every
**10 s while the tab is visible**, it calls `GET …/:id?since=<version>`; the server answers **204**
(one row read) when nothing changed. It checks at once when the tab becomes visible again, pauses
while a move is in flight (the move's response carries the new state), and stops once the game is
over. It also sends `chatSince` and adopts a response when either the version or the
newest chat message id moved forward (§ "Chat"). A WebSocket was rejected: correspondence play doesn't need instant updates, and the app's one
socket (voice) needs reconnect and auth handling this doesn't. The list page does not poll.

---

## 10. Layers

| Layer | Component |
|---|---|
| Contract | `server/contracts/sentenceTiles.ts` (rules constants, limits, wire types); `featureFlags.ts` → `sentenceTiles` |
| Route / Controller | `sentenceTilesRoutes.ts`, `SentenceTilesController.ts` |
| Service | `SentenceTilesService.ts` (lifecycle, turns, limits, views); pure helpers `sentenceTiles/bag.ts`, `sentenceTiles/rules.ts`; external I/O `sentenceTiles/sentenceJudge.ts` |
| DAL | `ISentenceTilesDAL.ts`, `SentenceTilesDAL.ts` |
| Generated asset | `sentenceTiles/tileSet.zh.ts` ← `export-tile-set.py` |
| Client API | `src/api/sentenceTiles.ts` |
| Client pages | `src/features/sentenceTiles/*` |
| Shared client util | `src/hooks/useDragScroll.ts` (the `data-drag-scroll="off"` opt-out) |
| Tests | `server/__tests__/sentenceTilesRules.test.ts` (POS bags + racks, word-length cap, the misc bag's hand-authored words + their authored readings, placement rules, free tiles, scoring, the turn-limit ending); `server/__tests__/sentenceJudgeParse.test.ts` (judge v4 answer parsing: `parseVerdictText`) |

---

## 11. Open items

| # | Item |
|---|---|
| 1 | **No expiry for abandoned games.** A game nobody moves in stays unfinished and counts toward the 8-game cap until someone resigns or withdraws. A turn deadline (an hourly cron, like the challenge expiry) is the likely fix. (Drafts are exempt: a draft left without an opening is deleted — § 3 "Challenge lifecycle".) |
| 2 | **No notification** when it becomes your turn; you see it when you open the list or the game |
| 3 | Point values are provisional (§ 2); tune from the verdict log |
| 4 | Board size 13 × 13 is a guess; no whole game has been simulated |
| 5 | Refusal fallbacks need an SDK upgrade (§ 4) |
| 6 | Bag composition ignores the learner's own cards and level |
| 7 | Matching with non-friends, and a solo mode, are out of scope for v1 |
