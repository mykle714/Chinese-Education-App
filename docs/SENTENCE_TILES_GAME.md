# Sentence Tiles

> **STATUS: BUILT 2026-11-22, flag `sentenceTiles` ON, feature testers only. Deployed to PPE
> 2026-11-23** (migration **204**; [DEPLOY_RUNBOOKS.md](./DEPLOY_RUNBOOKS.md)); judge versioning
> (migration **208**) and judge v4 + the verdict popup (migration **209**) deployed 2026-12-07;
> the players' chat (migration **217**, § 9 "Chat") deployed 2026-12-12.
> **Not yet deployed:** vs Strangers (migration **221**, § 3a; expand-only, safe before the new code),
> and topics, credits and the quick dictionary in place of racks (migration **222**, § 2; run before the
> new code, and it **ends every unfinished game**), and solo mode (migration **223**, § 3b; before the new code). Steps: [SENTENCE_TILES_DEPLOY_RUNBOOK.md](./SENTENCE_TILES_DEPLOY_RUNBOOK.md).
> The backend needs the env var **`SENTENCE_TILES_AI_API_KEY`**. Without the key the game still
> loads and cached lines still play; any new line answers "judging is unavailable".
>
> "Scrabble" is a trademark, so it must not appear in the game's user-facing name.

A two-player **correspondence** word-tile game between two players (friends until 2026-12-14; now anyone not blocked either way). Each turn
gives the player a random **topic** and **750 credits**. They look words up in an in-game dictionary,
buy any of them with credits, and lay them as one straight line of tiles through the words already on
the board. The line must read as a **natural, complete Chinese sentence**: one AI judge rules on
that, and a second rates how well it fits the topic, which scales the points. It exercises
composition (choosing and ordering words), which no other game does. **Solo mode** (§ 3b) plays the same
rules alone, turn after turn, for a high score.

**Language scope:** `zh` only.

**Where the design came from:** the viability pilot in `server/scripts/analysis/wordScrabblePilot/`
(README there) and the Claude Doc
[Scrabble Viability Framework](https://claude.ai/artifact/9rm7EehdaZ2fiJqpzTRH1o). Backlog entry:
[BACKLOG.md § 10](./BACKLOG.md). The pilot's round-3 configuration (connectivity ≥ 3 bag,
rack 11) measured racks, which the game no longer has (2026-12-19). No whole game has been simulated:
that is what the testing phase is for.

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
| 2026-12-19 | **A rejection explains why** (§ 4, judge v11): 1–3 short sentences giving the cause, not a bare rule |
| 2026-12-19 | **vs Strangers** (§ 3a): matchmaking by **exact** level (the app's 1–6 estimate); hunt for an open game first and go second, else create one and go first. `/sentence-tiles` becomes a page of just two options, Challenge a friend and vs Strangers. **Chat stays on** in stranger games. Migration 221 |
| 2026-12-19 | **No rack** (it limited sentences too much): any dictionary word may be played, discoverable or not. Supersedes every rack, bag and swap decision above. The board stays, because fitting a sentence around it brings variety |
| 2026-12-19 | **A random topic per turn** (§ 2b), different for each player, and a **second judge** rating topic fit 1–5 → ×0 / 0.25 / 0.5 / 0.75 / 1 of the points (§ 4a) |
| 2026-12-19 | **Credits** (§ 2): 500 a turn, unspent ones carry over. A word's cost and value are shown before it is chosen, are continuous (no tiers), and come from how often example sentences use it. The aim is to make very common grammatical words pay little and to push players into different topics, **not** to reward obscure words, so every word the sentences never use costs the same. **No bonus for long lines**; conjunctions have no special price, since the budget keeps compound sentences rare |
| 2026-12-19 | **Quick dictionary** in the game (§ 9 → Words). Unfinished games were cancelled by migration 222 |
| 2026-12-19 | **Solo mode** (§ 3b), instead of a bots mode: play alone, turn after turn, until you finish or run out of turns. The turn limit should be loose enough that the board usually fills first; tune it later. The button is green |
| 2026-12-19 | **The AI finds a line** (§ 4b), an experiment in solo: a reasonable legal line, not the highest-scoring one |
| 2026-12-19 | **Daily AI checks 10 → 30** (§ 6), shared by all modes. The number only limits what testers can spend during development |
| 2026-12-20 | **Prices vary more** (§ 2): a curve instead of a straight line, so costs run about 10–254 (they ran 33–187). **The Free button is removed**: free words are picked from Words like any other and still cost nothing. The **Words** sheet opens at 90% of the screen |
| 2026-12-20 | **Credits 500 → 750**, at the start and every turn, in every mode (`SENTENCE_TILES_CREDITS_PER_TURN`). One turn can now buy a compound sentence |
| 2026-12-20 | **The sentence box** (§ 9): type a sentence above the hand and its words become tiles as you type, split by the gsa |
| 2026-12-20 | **The sentence box is also the dictionary** (§ 9): English or pinyin in it raises dictionary results, and choosing one swaps it into the text. The **Words** button and its sheet are removed |

No marks, no minute points, no Study Challenge eligibility. It is not a `GAME_REGISTRY` game (not an
flp break), so it has a feature flag rather than a `GAME_FLAGS` entry.

---

## 2. Words, prices and credits

| Piece | Where |
|---|---|
| A word's price | `server/services/sentenceTiles/wordPrices.ts` → `wordPrice` |
| How often example sentences use each word | `server/services/sentenceTiles/wordCounts.zh.ts` (**generated**, never hand-edit) ← `server/scripts/sentenceTiles/build-word-counts.ts` |
| Credits per turn | `server/contracts/sentenceTiles.ts` → `SENTENCE_TILES_CREDITS_PER_TURN` |
| What can be a tile | `sentenceTiles.ts` → `isTileShaped` (1–4 Chinese characters), plus a det row (`SentenceTilesService.assertRealWords`) |
| Search with prices | `SentenceTilesService.lookupWords` → `DictionaryService.searchDictionary`, `english-first` |

**Any det headword** of 1–4 characters can be played, discoverable or not: many basic words (把 让 觉得
这个 自己) are not discoverable yet. About 5,400 longer headwords don't fit a square; the quick
dictionary lists them as unplayable.

**Price.** `cost = 5 + 20 × log10(67,000 / (f + 20))²` and `points = cost × √(cost / 100)`, where `f` is
the word's uses per million words of example sentences. Cost falls smoothly as a word gets commoner.
Points rise faster than cost, so a less common word pays more per credit. The square
widens the spread: basic words are nearly free, specific ones dear. The `+ 20` flattens the
rare end: a word the sentences never use costs little more than one they rarely use.

| Word | Cost | Points | | Line | Cost | Points |
|---|---|---|---|---|---|---|
| 是 | 10 | 3 | | 我喜欢吃中国菜 | 294 | 245 |
| 我 | 17 | 7 | | 这个餐厅的菜很难吃 | 497 | 641 |
| 喜欢 | 48 | 33 | | 服务员忘了给我发票 | 567 | 704 |
| 但是 | 114 | 122 | | 虽然我很累但是我还想去 | 452 | 426 |
| 餐厅 | 131 | 150 | | 因为服务员很慢所以我不喜欢这个餐厅 | 693 | 732 |
| 发票 | 220 | 326 | | | | |
| 动车, 放射虫 (never used) | 254 | 405 | | | | |

**The counts** cover every segment of every det row's `exampleSentences`, **except** a word's uses in
its own example sentences: each headword has a few written for it, which would make every
discoverable word look used. Rebuild them from time to time as the cron adds sentences, with
`docker exec cow-backend npx tsx scripts/sentenceTiles/build-word-counts.ts` (read-only on the DB;
commit the file). Prices then shift slightly. Logged moves keep the prices they were played at
(`placements[].cost` / `.points`).

**Credits.** Both players start with 750 and get 750 more whenever they complete a turn, a pass
included (`advanceTurn`), so `creditsA` / `creditsB` always hold what that player can spend on their
current or next turn. An accepted line spends the cost of the words **placed**, even if its topic
rating zeroes the points. A rejected line spends nothing. Leftover credits count for nothing at the
end.

**Display facts** (pinyin + dd) come from det at read time, for only the words a view shows
(`SentenceTilesService.wordInfo`, cached per process; server twins `resolveDisplayDefinition` /
`resolveDisplayPronunciation` in `server/utils/definitions.ts`). Two lists override det, whose first
sense is often wrong for function words (被 → "quilt", 跟 → "heel"): the free words (§ 2a) and
`server/services/sentenceTiles/authoredWords.ts` → `AUTHORED_WORDS`. No learner sense pick applies,
since tiles are not cards.

### 2a. Free tiles (particles, measure words, misc)

| Piece | Where |
|---|---|
| The list, with each word's grammar-reading pinyin and definition | `server/contracts/sentenceTiles.ts` → `SENTENCE_TILES_FREE_WORDS`, `SENTENCE_TILES_FREE_WORD_SET` |
| Placement rule | `server/services/sentenceTiles/rules.ts` → `resolvePlay` |
| Cost 0, worth 0 | `server/services/sentenceTiles/wordPrices.ts` → `wordPrice` |
| Display facts | `SentenceTilesService.ts` → `wordFacts` (the authored entry overrides det) |

Twenty-two words, entered in the sentence box (§ 9) like any other; they have no menu of
their own (owner, 2026-12-20). **Particles** — 了 的 吗 吧 呢
得 地 着 过 啊; **Measure words** — **个** gè, **本** běn, **只** zhī, **杯** bēi, **次** cì, **些** xiē;
and **Misc**, six **helper words** — **都** dōu "all", **也** yě "also", **就** jiù "then", **很** hěn
"very", **不** bù "not", **还** hái "still", which a line often needs to sound natural. Any player may
place any number of copies on any turn, alongside bought words.

- **Cost 0, worth 0, wherever they sit.** The dictionary results show them as "Free".
- **A play must use at least one bought word** (`resolvePlay`): a turn can't be spent on 吗 alone.
- **Authored readings, not det's.** det's default sense for 得 / 过 / 地 is the content word
  (dé "to get", guò "to cross", dì "ground"), and 啊 is not yet discoverable, so the list carries
  each word's grammar reading (the particles' neutral tone; 都 dōu not dū "capital", 还 hái not huán "return") and a short gloss.

### 2b. Topics

`server/services/sentenceTiles/topics.ts` → `ALL_TOPICS`, `findTopic`, `drawTopicId`. 500 short
English topics ("At the airport", "A difficult boss"). Each turn's topic is drawn at random when the
turn starts (`insertDraft`, `SentenceTilesService.nextTurn`), skipping any already used in that game,
so the players write about different things. It is stored as `"currentTopicId"`, then on the move
(`"topicId"`).

- **Only the player on turn sees it.** The opponent reads it in the History sheet once the line is played.
- A rejected line keeps the same topic. There is no way to redraw one; a pass gets a new one next turn.
- **Ids are permanent** (moves and cached ratings refer to them). Rewording a topic needs a new id. A
  turn whose topic was removed from the list skips the topic judge and scores in full.

---

## 3. Rules

Code: `server/services/sentenceTiles/rules.ts` → `resolvePlay`, `pricePlay`, `scorePlay`; the end of a turn is
`SentenceTilesService.ts` → `advanceTurn`. Constants: `server/contracts/sentenceTiles.ts`.

| Rule | Value |
|---|---|
| Board | 13 × 13 (solo: 9 × 9, § 3b), one tile per square (multi-character words included) |
| Opening | The first line on an empty board covers the centre square (`sentenceTilesCentre`; row 6, col 6 on a 13 × 13 board) and holds ≥ 2 tiles |
| Every later line | Includes ≥ 1 tile already on the board |
| Every play | Places ≥ 1 bought word (free words alone are refused), and costs no more than your credits |
| A play | Any dictionary words, plus any free words (§ 2a), in one row (across, read left→right) or one column (down, read top→bottom), no gaps. The **line** is that run extended through adjacent board tiles in both directions. Only the line is judged |
| Score | The points of the words **placed this turn**, × the topic multiplier, rounded. Board tiles a line runs through cost nothing and score nothing: otherwise one cheap word added to a long line would collect the whole line's points again |
| Rejected line | Tiles go back, no credits are spent, and the turn does **not** pass. No limit per turn (the 3-per-turn cap was removed 2026-12-09); only the daily AI checks (§ 6 guard 6) bound retries |
| Pass | Scores 0; you still get the next turn's credits |
| Ending | After **10 turns each** (`SENTENCE_TILES_TURNS_PER_PLAYER`; turn 20 = the 20th play or pass; rejected lines not counted; `SentenceTilesService.ts` → `advanceTurn`). Higher score wins; equal is a draw. |
| Resign | Active games only; the opponent wins |
| One game per pair | **Two players may have only one pending or active game between them**, whoever started it (owner, 2026-12-09). Checked under the pair's advisory lock when a game is created and when a draft's opening (play or pass) sends it, so two crossing drafts can't both go out; a draft itself doesn't count. Error: "You already have a game going with this player. Finish it first." (`SentenceTilesService.ts` → `assertNoOpenGameBetween`, `openDraftOrThrow`; `ISentenceTilesDAL` → `countOpenGamesBetween`). The opponent picker shows **Open game** for such a player and goes to that game (`SentenceTilesFriendSheet.tsx` → `openGameByOpponent`) |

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
exists only because the challenger needs a topic and a board to compose the opening. Leaving it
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

A draft whose opening is with the judge right now (`judgeStartedAt` newer than 120 s, `JUDGE_STALE_SECONDS`) is never
deleted, and the client skips the discard while a move is in flight: an accepted opening turns
the game `pending` and must survive. A concurrent cache-hit opening holds the row lock, so the
`DELETE` re-checks `status = 'draft'` after it commits and leaves the now-`pending` game alone.
The game page answers a 404 on load by replacing itself with `/sentence-tiles`. This is the usual
result of reloading a draft, because the reload's `pagehide` scraps it.
Other players' drafts against you do not count toward your 8-game cap (`countUnfinishedGames`).

### 3a. vs Strangers (matchmaking)

Code: `SentenceTilesService.ts` → `matchStranger`, `insertDraft`; `SentenceTilesDAL.ts` →
`claimOpenSeat`, `findOwnOpenSeat`, `lockMatchmaking`. Schema: migration 221. Tests:
`server/__tests__/sentenceTilesMatch.test.ts` (service order only; the SQL has no fixture DB).

An **open seat** is a stranger game (`"matchLevel"` set) whose `"playerBId"` is NULL. One search
does the first of these that applies:

| # | Outcome | What happens |
|---|---|---|
| 1 | `joined` | Takes the longest-waiting `pending` open seat at **exactly** the searcher's level (`StarterPacksService.estimateLevel`, 1–6). The game turns `active` on their turn: they play second |
| 2 | `waiting` | None fits and the searcher's own open seat is still waiting: returns that game. One waiting stranger game per player |
| 3 | `created` | A new draft with an open seat at their level. They play first; the opening makes it `pending`, and only then can anyone join |

- The hunt skips the searcher's own games, creators blocked either way, and creators they already
  have a pending / active game with.
- While the seat is open nobody is on turn (`turnUserId` NULL), and only the creator can see the
  game. The client reads an open seat as `opponent.userId === null`.
- **Joining is the accept**, so a joined game can be resigned but not declined. The creator can
  withdraw while the seat is open, and leaving the draft without an opening scraps it as usual.
- At the 8-game cap a search neither joins nor creates.
- Matching is serialized app-wide by one advisory lock, so two waiting players can't each take the
  other's seat at once. `claimOpenSeat` also uses `FOR UPDATE SKIP LOCKED`, so it passes over a
  game being withdrawn.
- `"matchLevel"` is fixed at creation: the game keeps it if the creator's level later changes.
- An open seat **never expires**. At a level with no other players it waits until withdrawn.

### 3b. Solo

Code: `SentenceTilesService.ts` → `startSolo`, `finishSolo`, `advanceTurn`; `sentenceTiles/rules.ts` →
`isSoloGame`, `boardSizeOf`, `turnLimitOf`; `SentenceTilesDAL.ts` → `findActiveSolo`, `bestSoloScore`. Schema: migration 223.
Tests: `server/__tests__/sentenceTilesSolo.test.ts`.

A solo game has `"playerBId"` **and** `"matchLevel"` NULL (an open stranger seat has a level). The words,
prices, credits, topics, placement rules and both judges are the same as against a player. What differs:

| | Solo |
|---|---|
| Board | **9 × 9** (`SENTENCE_TILES_SOLO_BOARD_SIZE`), so one player can fill it. The client draws whatever `boardSize` the game view carries |
| Turns | Every turn is yours, each with a new topic and 750 more credits |
| Lifecycle | `draft` → `active` on the opening → `finished`. Never `pending`, `declined` or `cancelled` |
| Ending | After **20 turns** (`SENTENCE_TILES_SOLO_TURNS`), or when you say so (`finishSolo`, the header flag). Both keep the score; there is no winner. The server does not detect a full board: you finish |
| High score | The best `scoreA` of your other finished solo games, read live (`soloBest`). Nothing separate is stored |
| How many | One at a time: the Solo button reopens the game in progress. It counts toward the 8-game cap |
| Chat, resign | None |

The size and the limit were 13 × 13 and 40 turns for a few hours on 2026-12-19 (owner: make both smaller).
20 is meant to be loose: in one run of the line finder alone, 13 turns covered 50 of the 81 squares and it
then found nothing more. Neither number is stored with a game, so changing the size affects solo games
in progress: a smaller board would cut off their outer tiles.
Lines the AI found count toward the high score like any other.

---

## 4. The sentence judge

Code: `server/services/sentenceTiles/sentenceJudge.ts` → `judgeLine`; client
`server/services/anthropicClient.ts` → `getSentenceTilesAiClient` (its own key,
`SENTENCE_TILES_AI_API_KEY`).

The first of two judges: is the line a natural sentence? The topic plays no part here (§ 4a), so a
verdict is cached per line and reused on any topic.

- **Claude Sonnet 5.5 at `medium` effort** (raised from `low` 2026-12-02; `max_tokens` 8000),
  structured output `{ legal, reason, natural, tip }` (v4; strings, `""` = none), parsed by
  `parseVerdictText` (empty → null, length caps, a `natural` that only repeats the line or holds
  no Han is dropped). All three are shown in the verdict popup (§ 9):
  - `reason`: a one-sentence translation on an acceptance; on a rejection, 1–3 short sentences on
    **why** it doesn't work (see "A rejection explains why" below). Capped at `REASON_MAX_CHARS`.
    It never restates the line (v6, owner 2026-12-08: the verdict popup already shows the line
    above it): an acceptance is the bare translation, a rejection quotes only the words at fault.
  - `natural` → `naturalPhrasing`: how a native speaker would most naturally say it (for a
    rejection, what the player most plausibly meant), in Chinese, with **any** words. The prompt
    tells the judge that words cost credits and the line must run through words already on the
    board, so it must not mark a line down for a less ideal word. It never sees the player's
    credits or the board, so verdicts stay cacheable per line.
  - `tip` → `grammarTip`: the grammar tip (below), with `tipWord`, an enum of the free words
    that names the particle the tip adds. `parseVerdictText` keeps the tip only when `tipWord` is
    a free word that the tip text mentions (v5; a probe tipped "Add 很 before 有趣", and 很 is not
    free).
- **The plain-language rule** (owner, 2026-12-02, version 5): the player is a casual learner, so
  `reason`, `tip` and every other learner-facing text may use no grammar word beyond the parts of
  speech (noun, verb, adjective, adverb, pronoun, conjunction, number, measure word). The prompt
  bans the terms v4 used ("adverbial particle", "fragment", "relative clause", "possessive",
  "subject" …) and asks for a friend's phrasing ("地 tells us how something is done, but nothing is being done
  here"). A free grammar word is named by its character.
- **A rejection explains why** (v11, owner 2026-12-19): a bare rule teaches nothing. The judge
  starts with the main cause (folding problems that share it into one explanation), says what the
  word at fault means and why that clashes here, says why `natural` leaves out a content word the
  player laid, and claims only what is true of this line. Trigger: 你|和|客人|认真|去|热水 got
  "认真 can't go right before 去", which explains nothing and is too broad (认真去做 is fine).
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
  from the list). After ruling on the line as laid, the judge may give ONE tip, "Add 了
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
`tip` fields and the rack-limit framing; 5 = the plain-language rule + `tipWord`; 6 = `reason` never restates the line; 7 = the helper words 都 也 就 很 不 还 join the free words ("free grammar words", not "particles"); 8 = "one sentence, one usage": when `reason` or `tip` explains how a word is used, it may describe only the use its one natural sentence demonstrates (`natural`, else the line itself; for a tip, its improved line), never other uses or a list of alternatives (owner, 2026-12-09). 9 = "judge the language, never the content": a line may come from a game, a story, a joke or a hypothetical, so it is ruled only on how the words fit together, never on whether what it says is true, plausible or kind to say (owner, 2026-12-09; v8 rejected 上周|你|死|了 as "can't be said to a living person"). The plain-language examples no longer include "an opinion can't be sad", a content ruling. 10 = the measure words join the free words (the prompt's list and `tipWord`), and the prompt says "free words". 11 = a rejection explains why, in 1–3 sentences (owner, 2026-12-19). 12 = racks are gone: the prompt no longer says tiles are dealt at random or that the game is HSK 1–3 (2026-12-19). Verdicts from versions 1–3 have no `naturalPhrasing` (a
v3 tip is still inside their `reason`).

### 4a. The topic judge

Code: `server/services/sentenceTiles/topicJudge.ts` → `judgeTopic`, `parseTopicRating`. Claude Sonnet 5.5
at `low` effort, on the same key. It runs **only on a line the sentence judge accepted**, and returns
`{ rating, reason }`:

| Rating | Meaning | Points kept (`topicMultiplier`) |
|---|---|---|
| 5 | Fits: someone in that situation could easily say it, even if it fits other topics too | 100% |
| 4 | Fits loosely: the topic is in it, but it is mainly about something else | 75% |
| 3 | Related, one easy step away | 50% |
| 2 | Barely related: shares only a word, a setting or a mood | 25% |
| 1 | Not related | 0 |

- It rates topic fit only, never grammar, truth, length or simplicity. Any angle counts (a complaint, a
  question, a joke).
- A separate call, not a field on the sentence judge, so that naturalness stays cacheable across
  topics and neither question colours the other. A fresh line therefore takes two calls in a row.
- Cached per `(language, line, "topicId", "judgeVersion")` in `sentence_tile_topic_verdicts`. Bump
  `TOPIC_JUDGE_VERSION` on any change that can move a rating. 2 (owner, 2026-12-20) = more generous:
  start from 5, take the higher of two ratings, and never treat the topic's wording as a checklist
  (我想吃牛肉面 had got a 4 for a menu topic because it didn't show weighing choices).
- If it is unavailable the play fails as a whole (503): nothing is spent, the turn stays. The
  sentence verdict is already cached, so a retry only repeats the topic call.

### 4b. The line finder (solo's AI button)

Code: `SentenceTilesService.ts` → `suggestLine`, `playableLines`; `sentenceTiles/lineSlots.ts` (pure);
`sentenceTiles/lineFinder.ts` → `proposeLines` (Claude Sonnet 5.5, `low` effort, the judges' key).

1. `findLineSlots` lists where a line could go: every run of neighbouring tiles with room beside it, and
   every two runs at most 4 squares apart. `pickLineSlots` keeps 30, favouring room and short fixed phrases.
2. The model never sees coordinates. It reads each slot as words ("up to 3 words, then [喜欢], then up to
   5 words"), the topic and the credits, and proposes 8 whole lines, best first.
3. `playableLines` drops any line that doesn't fit its slot, breaks a rule (`resolvePlay`), uses a word
   det lacks, or costs too much.
4. The rest go through **both judges** like a played line, at most 4 of them, until one is accepted and
   rated 3 or more on topic. Failing that, the best accepted line is offered.

The answer is placements, **not a move**: the client lays them as unsent tiles. Their rulings are now
cached, so playing the line unchanged is instant and takes no further check. One tap takes **one
daily check**, also when nothing was found (refunded only if no request reached Anthropic). On
2026-12-19 it took 5–16 s a line. It starts to fail as the board fills, and the fallback line can be
rated 1, which scores 0.

---

## 5. Concurrency

Code: `SentenceTilesService.playTiles`.

1. **Validate** against an unlocked snapshot: your turn, a legal shape, words in the dictionary, enough credits.
2. **Verdicts**: the sentence ruling, then for an accepted line the topic rating, each from its cache or
   a guarded call (§ 6), made outside any transaction because they take seconds.
3. **Apply** in a transaction holding the game row (`FOR UPDATE`). If the game's `version` moved
   since step 1, the play is refused with a 409. Otherwise the move is written and `version` bumps.
   A rejected line logs a `rejected` move and does not bump `version`.

Pass, resign, decline and cancel are single transactions on the locked row. Game creation
takes advisory locks on both players (`ISentenceTilesDAL.lockUsers`, seed 204) to enforce the
active-games cap ([API_ABUSE_HARDENING.md § 1a](./API_ABUSE_HARDENING.md)).

---

## 6. Abuse protection (AI spend)

Constants: `server/contracts/sentenceTiles.ts`. Order of checks in `SentenceTilesService`
(`playTiles` → `claimJudging`):

| # | Guard | How it is enforced |
|---|---|---|
| 0 | Feature testers only, both players, and neither may have blocked the other (migration 219; accepted friends until 2026-12-14) | `assertTester` on every endpoint; `createGame` checks `UserBlockDAL.isBlockedEitherWay` and the opponent's flag |
| 1 | **No client text reaches the model** | The client sends words + cells. The server refuses any word that is not 1–4 Chinese characters (`isTileShaped`) **and** a det headword or free word (`assertRealWords`). Topics are the server's own text |
| 2 | Cached rulings are free | `findVerdict` / `findTopicVerdict` before any call |
| 3 | ~~3 rejected lines per turn~~ — **removed 2026-12-09** (owner), when guard 6 dropped to 10 (30 since 2026-12-19); a player may retry a turn until their daily checks run out | — |
| 4 | **1,000 judge calls per rolling 24 h across all players**, both judges together | `countVerdictsLastDay` (sums both verdict tables), checked before a play's first call |
| 5 | **One judge call in flight per game** | `claimJudge`: one `UPDATE … WHERE version = $v AND judgeStartedAt is null/stale(120 s)`. One claim covers both judges (`JudgeTicket`) |
| 6 | **30 checks per player per local day**, all modes together; one play is one check, whether it needs one call or two, and so is one tap of solo's AI button (`SENTENCE_TILES_DAILY_JUDGE_LIMIT`; 40 until 2026-12-09, 10 until 2026-12-19). It limits testers' spend during development | `reserveJudgeCall`: one conditional upsert-increment on `sentence_tile_judge_usage`; refunded if no request of that play reached Anthropic |
| 7 | **8 unfinished games per player** (both sides checked at creation) | count under advisory locks |
| 8 | Raw request volume | the global `writeLimiter` (600 writes / 5 min / user) |
| 9 | Kill switch | revoke `SENTENCE_TILES_AI_API_KEY`: judging stops, the rest of the game keeps working |

Worst case at the global ceiling is about $10/day (owner's estimate, Sonnet pricing); the ceiling counts
calls, so the second judge does not raise it. The line finder's own call (§ 4b) leaves no verdict row, so
guard 4 does not count it: solo's AI button can add up to one call per daily check on top.

---

## 7. Data model (migrations 204, 222, 223)

`database/migrations/204-create-sentence-tiles.sql`. DAL: `server/dal/interfaces/ISentenceTilesDAL.ts`,
`server/dal/implementations/SentenceTilesDAL.ts`. Per-user data; **not** on `/data-ppe-to-dev`.

| Table | Purpose |
|---|---|
| `sentence_tile_games` | One game: the two players (`playerAId` = challenger; `playerBId` NULL = an open stranger seat, and `matchLevel` the stranger game's level, NULL for a challenge — migration 221, § 3a; both NULL = a solo game — migration 223, § 3b), `status`, `turnUserId`, `board`, `creditsA` / `creditsB` (§ 2), `currentTopicId` (§ 2b), scores, `version` (the poll compares it), `judgeStartedAt` (in-flight marker), `winnerId`, timestamps. `rackA`, `rackB`, `bag` and `scorelessTurns` are **retired** (migration 222): nothing reads or writes them until a contract migration drops them ([DEFERRED_WORK.md § 67](./DEFERRED_WORK.md)). A read returns only the caller's own credits |
| `sentence_tile_moves` | Move log: `play`, `pass`, `resign`, `rejected` (not a turn), and in older games `exchange` and `swap` (rack trades), with `turnNumber`, `placements`, `lineWords`, `points`, and `verdictId` (play / rejected: the verdict the move got, migration 209; NULL for older moves, which fall back to the newest verdict for their line, `ISentenceTilesDAL.findLatestVerdict`). Since migration 222 also `topicId`, `creditsSpent`, `topicVerdictId`, and each placement's own `cost` / `points`. The opponent's rejected attempts are never sent to a client |
| `sentence_tile_verdicts` | Verdict per `(language, line, "judgeVersion")` (migration 208): `legal`, `reason`, `naturalPhrasing`, `grammarTip` (judge v4+, migration 209), `model`, `requestedBy`. Cache + training log |
| `sentence_tile_topic_verdicts` | Topic rating per `(language, line, "topicId", "judgeVersion")` (migration 222): `rating` 1–5, `reason`, `model`, `requestedBy`. Cache + training log (§ 4a) |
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
| `POST /api/sentenceTiles/match` | — | `SentenceTilesMatchResponse` (`{ outcome: joined \| created \| waiting, game }`; "vs Strangers", § 3a) |
| `POST /api/sentenceTiles/solo` | — | `SentenceTilesGameView`: your solo game in progress, or a new draft (§ 3b) |
| `POST …/:id/suggest` | — | `SentenceTilesSuggestResponse` (`{ placements, words, judgeUsedToday }`): a line the AI found, not played. Solo only (§ 4b) |
| `POST …/:id/finish` | — | `SentenceTilesMoveResponse`. Solo, `active` only |
| `GET /api/sentenceTiles/words?term=&page=` | — | `SentenceTilesLookupResponse`: 20 results a page from the whole dictionary, each with pinyin, meaning, `cost`, `points`, `playable`. `SentenceTilesService.lookupWords` |
| `GET /api/sentenceTiles/segment?text=` | — | `SentenceTilesSegmentResponse`: the text's words in order (at most 60 characters read), same fields as above. Punctuation, Latin letters and characters not in the dictionary are left out. `SentenceTilesService.segmentText` |
| `GET /api/sentenceTiles/games/:id[?since=N[&chatSince=M]]` | — | `SentenceTilesGameView` (with `chat`, the thread), or **204** while still at version N — and, when `chatSince` is sent, while the newest chat message id is still M |
| `POST …/:id/messages` | `{ body }` | `SentenceTilesChatResponse` (`{ chat }`, the whole thread). Draft / pending / active games only; 400 empty, too long, or the thread full (`SENTENCE_TILES_CHAT_MAX_MESSAGES`). `SentenceTilesService.sendMessage` |
| `GET …/:id/moves/:moveId/verdict` | — | `SentenceTilesVerdictView` for one judged move (a play by either player, or **your own** rejection; anything else 404). `SentenceTilesService.getMoveVerdict` |
| `POST …/:id/play` | `{ placements: [{word,row,col}], direction }` | `SentenceTilesMoveResponse` (`outcome` accepted / rejected, `verdict`: the popup's `SentenceTilesVerdictView`, `game`) |
| `POST …/:id/pass` · `/resign` · `/decline` · `/cancel` | — | `SentenceTilesMoveResponse` (`cancel`: a `pending` game only) |
| `DELETE /api/sentenceTiles/games/:id` | — | **204** always. Scraps the caller's draft; a no-op on anything else, so it is safe to fire blind on leave |

Errors: 403 non-tester, 404 not your game (or a draft you are not the challenger of), 400 rule
violations (player-facing message), 409 game moved / judge busy, 429 daily or global judge cap,
503 judge unavailable.

---

## 9. Pages

| Route | Page | Notes |
|---|---|---|
| `/sentence-tiles` | `src/features/sentenceTiles/SentenceTilesPage.tsx` | Node page with the footer (Menu tab); Back arrow (`navigateBackOr` → `/`). **Only three options** (owner, 2026-12-19; it was the games list until then), each a `ModeCard`: a landscape flashcard (`FLP_CARD_ASPECT` flipped, max 240 px wide) in the tiles' card stock, green for solo, purple for friends and yellow for strangers (`RAMP.grn` / `RAMP.pur` / `RAMP.yel`), centred between header and footer. **Solo** calls `POST /api/sentenceTiles/solo` and opens the game; its blurb says Continue while one is under way. **Challenge a friend** raises `SentenceTilesFriendSheet.tsx`, the picker of people you follow (`fetchFollowing`): picking one creates the draft and opens it, and a player you already have a pending / active game with shows **Open game** instead. **vs Strangers** calls `POST /api/sentenceTiles/match` (§ 3a) and opens the game it returns, with no notification (owner, 2026-12-19); only a failed search raises an error toast. The header's **Your games** button (`list` icon, with a dot while a game is on your move — `HeaderDotButton.tsx`) raises `SentenceTilesGamesSheet.tsx`: Your move / Their move / Past games, rows from `SentenceTilesGameRows.tsx` (`GameGroup`). **Withdrawn games (`cancelled`) are shown nowhere** |
| `/sentence-tiles/:gameId` | `src/features/sentenceTiles/SentenceTilesGamePage.tsx` | Footerless, **non-scrolling** node page (`NodePage footerless scrollable={false}`; the board fills the free height so the hand and buttons stay pinned to the bottom edge, and only the board pans): Back arrow (`navigateBackOr` → `/sentence-tiles`), no title; header scores (left) + History button + judge counter + Pass + forfeit flag (right); board with the turn fraction over its top-right corner; tapped-word info strip (word, short definition, and at its right edge the Reader's **More Info** key — `src/reading/ReaderMoreInfoKey.tsx`, compact — which opens the word's eip in the Dictionary page's configuration via `src/hooks/useWordEip.ts` + `EipSheet`; owner, 2026-12-09), its price, and Remove for a selected hand word; turn bar; hand; Play / Recall / Words, or the waiting line and Words in the same always-reserved row; the History sheet (`SentenceTilesHistorySheet.tsx`, the move log, below); the verdict popup (`SentenceTilesVerdictPopup.tsx`, below); the game-over popup (`SentenceTilesGameOverPopup.tsx`, below); the forfeit confirmation (`SentenceTilesForfeitPopup.tsx`, below); the judge-limit popup (`SentenceTilesJudgeLimitPopup.tsx`, below) |

Entry point: the Menu popover row **Sentence Tiles** (`menuDestinations.ts`), shown only when the
flag is on **and** testing features are on (`useTestingFeatures`). It wears the `moss` hue
(`COLORS.moss*` / `RAMP.moss`, a leafy green added for this game, outside the v2 ramp), which no
other Menu row uses. `sentenceTilesStyles.ts` → `TILES_HUE`.

- **No title** (owner, 2026-12-08): the header draws the Back arrow, the scores, and its right slot
  (NodePage `title=""`, also while loading or on a load error).
  The browser tab still reads "Sentence Tiles" (`usePageTitle`).
- **Solo** (§ 3b; `game.isSolo`): the header shows your score and "Best N" once you have one
  (`SoloScores`), there is no Chat button, and the flag is **Finish game**, confirmed in the forfeit popup with an
  ordinary (not red) button. The action row gains **AI** (`onFindLine`): it replaces any unsent tiles with the
  line the server found, with a spinner on the key meanwhile. Those tiles never belonged to the hand, so dragging one
  onto it removes it. The game-over popup says **New high score!** or **Game finished**, with your score and
  your previous best.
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
  move-outcome banners ("Your turn.", "You passed.") are gone. What
  replaced the parts that mattered:
  - **The waiting line** (owner, 2026-12-09): the action row (Play / Recall) is
    **always reserved** at one pill's height (`PILL_BUTTON_HEIGHT_PX`), in every state, so the
    hand and board never move when the turn passes. When it isn't your turn to play, the row holds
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
  the window is whatever height the header and the bottom group (info strip, turn bar, hand, buttons) leave. On desktop a mouse click-and-drag pans it on both axes (`src/hooks/useDragScroll.ts` →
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
  blocked on the board. The zoom is not remembered between visits. A small
  board (solo) stops zooming out once its whole width shows (`applyZoom`).
- **Player colours** (owner, 2026-12-08; `sentenceTilesStyles.ts` → `PLAYER_HUE`, `RAMP.blu` yours,
  `RAMP.org` the opponent's — **placeholders**, changed in that one constant). Everything a player
  owns wears their hue: the History rows and score pills (`tint`), and every tile — a committed
  board tile in the hue of whoever played it (its `turn` matched to that turn's play in the move
  log, `SentenceTilesGamePage.tsx` → `committedFace`), and your unsent tiles (the hand and the
  tiles placed this turn, `UNSENT_FACE`), **all at the same pale `tint`**: no tile is ever drawn in
  a stronger shade (owner, 2026-12-09). The most recent play is told apart by motion (below), not
  colour; it was a stronger `mid` until 2026-12-09.
- **The last play hops** (owner, 2026-12-09; replaced a stronger shade for it): the most recent
  play's tiles run the play wave **once** — hop one after another in reading order — when the
  page opens, when a new play lands (except your own just-accepted play, which has just waved
  while being judged), and every 30 s after (`SentenceTilesGamePage.tsx` § LAST PLAY WAVE,
  `LAST_PLAY_WAVE_MS`; `SentenceTilesBoard.tsx` → `SeatedTile`; the shared hop is
  `usePlayWave.ts`). Not under `prefers-reduced-motion`.
- **Selection is an outline only** (owner, 2026-12-08): a selected tile (a hand word or a tapped **board** tile, committed or unsent) keeps its fill and gains the icon editor's **design-tray pick ring** — a 2px ink band traced round
  the whole slab, face and stepped wall (`tileStockShadow(face, lift, selected)`, the same recipe as
  `components/miniCardStock.ts` → `cardStockSelectedShadow`, rebuilt because features/ are
  exclusive). It replaced the moss-MID fill. Board selection is `selectedCell` on the game page
  (`SentenceTilesBoard` → `SeatedTile` / `DraggableBoardTile` `selected`, which also lift the
  tile above its neighbours so they don't paint over the ring). One selection at a time: tapping
  a board tile clears the hand's and vice versa; tapping it again, or an empty square, deselects;
  a selected unsent tile stays selected when dragged to another square, and the selection is
  dropped once its square empties (recalled, returned to the hand).
- **Tiles** (`TileFace.tsx`): the add-cards page's **card stock** (acp,
  `src/components/miniCardStock.ts`) rebuilt in `sentenceTilesStyles.ts` → `tileStockShadow`:
  a face (cream by default; in play, the owner's player hue — see Player colours) on a 3 px iso wall stepped down-right, the rounded edge, and the app's 1px outline (`COLORS.border`) as an inset ring on the face with the rim light just inside it (`roundedEdgeRimLight(face, 1)`) — added because the cream face lacked contrast on the light page. Hand tiles
  sit straight on the page and float with a translucent ink cast shadow (theme/shadows.ts → `shadowInk`; `SHADOW.raised` at rest, spreading toward `SHADOW.float` while held — not acp's solid ground-tone blot); board tiles are grounded (wall only). A board tile is **seated** halfway into its square: drawn shifted up-left by half the wall thickness, so the empty squares' plane bisects the tile's depth — the face overhangs the square up-left by 1.5 px and the footprint (the wall's bottom edge) overhangs it down-right by the same (`SentenceTilesBoard.tsx` → `SEAT_SHIFT_PX`, `SeatedTile`). The squares are 5 px apart (`GAP_PX`), so a seated tile still leaves white before an empty neighbour.
  The word is set in cpcd's **row** layout (`ForeignText layout="row"`) with its pinyin over each
  character **inside the tile**, always `xs` (two 22 px columns fit the square; 1-char tiles are
  `xs` too, so every glyph on the board and in the hand is one size). Tone colour follows the learner's
  `showPinyinColor` setting (`useFlashcardLearnSettings`, the toggle the flp and other games
  honour). Pinyin and that setting come from `TilePinyinContext.tsx` (the game page provides
  `game.words` plus the hand's words; a free word falls back to its authored reading), so no tile host
  threads them. A 3–4-character word uses the **block** layout (triangle / 2×2) with pinyin hidden
  (`SENTENCE_TILES_ROW_WORD_CHARS`); tap the tile to see its pinyin in the info strip.
  Two long syllables (e.g. *shuāng chuáng*) can spill past the tile's edges. **No prices are
  printed on tiles**: they are in the info strip, the dictionary results and the turn bar.
- **The turn bar** (`SentenceTilesTurnBar.tsx`), between the info strip and the hand: the topic on the
  left ("Comes with your next turn" while waiting) and the budget on the right, as the credits left
  after the words now on the board, over "This line +N pts" (before the topic rating). Over budget it
  reads "N over" in `dangerInk` and **Play** is off. Always two lines tall.
- **The sentence box** (`SentenceTilesTextField.tsx`; owner, 2026-12-20), between the turn bar and the
  hand, on either player's turn. 250 ms after each edit the text goes to `GET /api/sentenceTiles/segment`
  (the shared gsa) and its words become hand tiles. These **typed** tiles mirror the text
  (`sentenceHandSync.ts` → `syncTypedWords`): a word the text still holds keeps its tile, one it
  no longer holds goes, except that a tile already on the board is never removed. Removing a typed tile takes its word out of the text. An accepted line that used a
  typed tile empties the box and the rest of its tiles. Past 12 tiles the box says "No room for more
  tiles". The page gives up the keyboard's height while it is up, so the board shrinks.
- **The hand** (`useSentenceHand.ts`): the words you have typed, up to `HAND_MAX_WORDS` (12, `sentenceHandSync.ts`), in two
  always-reserved rows of six (`.sentence-tiles-hand`; tiles sized from its measured width, max 50 px).
  It is **client-only**: the server never sees it, and picking costs nothing. Kept per game in
  localStorage (`sentenceTiles.hand.<gameId>`, and the box's text in `sentenceTiles.text.<gameId>`; not for a draft, cleared when the game ends), so words
  can be gathered while waiting. It is positional: a word placed this turn leaves an empty slot. An
  accepted play removes the placed words and keeps the rest. Remove one with the info strip's
  `delete` key while it is selected.
- **The dictionary** (`SentenceTilesWordResults.tsx`; owner, 2026-12-20): the last non-Chinese stretch
  of the box's text (`sentenceHandSync.ts` → `searchInText`; English or pinyin, "train station"
  included) is a search. Its results cover everything above the box (`.sentence-tiles-upper`), leaving the
  box and hand in view. Each row shows the word, its meaning, and its cost over its points
  (`WordPrice.tsx`, the cost in `dangerInk` when it is more than you have left); the credits left
  after the hand are counted at the top. A tap swaps the word into the text in place of the search
  (`replaceSearch`), so 我想吃 noodles becomes 我想吃 面条 and its tile appears. The **spaces** around it are
  word boundaries: the gsa can't join the word to its neighbours, so the tile is the one that was
  tapped. A player can type a space for the same reason (得 很 stays two free tiles). Close drops the
  search from the text. Words too long for a tile are listed but disabled. Paging:
  `src/hooks/usePagedLookup.ts`, shared with Imposter's quick dictionary.
- **Placing — drag and drop** (`DraggableHandTile.tsx`, acp's gesture from `AddCardsPage.tsx` →
  `DraggableCard`): pick up a hand word and it scales to 1.12× while its shadow eases out; it
  tracks the finger 1:1; the board lights the free square under it (the ink ring alone; the moss fill was dropped 2026-12-09) through
  its imperative handle (`cellAt`, `setHover` — hover state lives in the board so a drag never
  re-renders the page or the tile). Released on a free square it lands as an unsent tile; anywhere
  else it springs home. Taps still work as a fallback: tap a hand word to select it, then an empty
  square. Tap a committed tile to see its pinyin + dd. **Play** sends words and squares; the
  direction is inferred (`inferDirection`).
- **Play while judging** (owner, 2026-12-09): the Play button keeps its "Play" width and shows a
  small spinner over the hidden label, instead of switching to "Judging…", which widened the
  button and wrapped the action row. When Play is tapped the **play wave** runs **once**: the
  placed tiles hop (rise with a small cast shadow, drop back) one after another in reading order,
  and the result waits for that pass to finish so even a cached verdict shows which tiles went
  (it looped until the verdict landed until owner, 2026-12-09) (`sentenceTilesStyles.ts` → `PLAY_WAVE`, `playWavePassMs`;
  `DraggableBoardTile.tsx` § PLAY WAVE, via `usePlayWave.ts`; `SentenceTilesGamePage.tsx` → `onPlay`, `playing`).
- **Moving unsent tiles** (`DraggableBoardTile.tsx`): every tile placed this turn, bought or free,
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
- **Taking a tile back — drag it onto the hand** (`SentenceTilesGamePage.tsx` → `overHand`,
  `setHandSlotHover`, `onPendingDrop`): the whole hand box is one drop target, but only the spot
  the tile would land in is outlined: while a hand word is held over the hand, its own empty slot
  lights in the board's drop-target look (the ink ring alone). A tile the solo AI laid has no slot,
  so nothing lights for it. The outline is a `data-drop-target` attribute set on the slot's DOM
  node (found by `data-slot-id`) rather than state, so the page never re-renders mid-gesture. Released there, a hand word reappears in its own slot and a
  tile the AI laid is gone. Released anywhere else that isn't a free square (its own square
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
  4. **TOPIC** (accepted lines): the topic and its rating out of 5, the topic judge's reason, and the
     sum ("528 points × 75% = 396 · 464 credits spent")
  5. **MORE NATURAL**: `naturalPhrasing` as an `sm` cpcd row, captioned "Another way to say it. The
     line still counts." (accepted) or "How it would usually be said." (rejected). Hidden when null
  6. **GRAMMAR TIP**: `grammarTip`
  Every Chinese run in 3–6 is inline cpcd: the server segments the judge's texts with the shared
  mixed English/Chinese segmenter (`IDictionaryDAL.segmentTexts`, Compare's and Voice's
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
  the page under the action buttons; it moved into the sheet to give the board the
  height. The sheet is mounted only while open and reads the live game, so a heartbeat update
  shows in place. The verdict popup's `zIndex` (1210) clears SheetPanel's layers (1200/1201), so
  a verdict opened from the sheet stacks over it and Close lands back on the list.
- **Move log** (`SentenceTilesMoveLog.tsx`, inside the History sheet): every judged row (a play by either player, or your own
  rejection) is a button with a chevron that **reopens that move's verdict popup**. This is the
  only way back to a verdict after Close. The page fetches it once per move
  (`GET …/moves/:moveId/verdict`) and keeps it in `verdictCache`, seeded by each play's own
  response. A judged row carries the turn's topic under the line. Passes and resignations are plain rows.
  Rows **don't name the player** (owner, 2026-12-08): each row is tinted by who made the move
  (`sentenceTilesStyles.ts` → `HISTORY_ROW_TINT`, the `tint` of each `PLAYER_HUE` — see Player
  colours above). A play shows just its line,
  a rejection "<line> — rejected", the rest "Passed" / "Resigned" ("Swapped N tiles" in older games). The
  player's name stays in each row's aria-label.
- **The judge counter** (`SentenceTilesJudgeCounter.tsx`; owner, 2026-12-08). The second item in
  the header's right slot (after History): a borderless 36px-tall button (the outline was dropped to
  save header width; owner, 2026-12-12) with the filled `auto_awesome` glyph in
  `COLORS.aiGenerated` and today's checks as used/limit (`judgeUsedToday` /
  `SENTENCE_TILES_DAILY_JUDGE_LIMIT`); both turn `dangerInk` at the cap. A tap toggles the
  **judge-limit popup** (`SentenceTilesJudgeLimitPopup.tsx`): "N AI checks left today", "U of L
  used", and the rules in plain words — every new line is judged; the topic rating and what it keeps; L checks a day across all
  games, one per play, reset at 4 am (the 04:00 local day of `sentence_tile_judge_usage`); a line judged before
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

- **Button.** `HeaderDotButton.tsx` (shared with the Sentence Tiles page's Your games button) in `SentenceTilesGamePage.tsx`: a bare `chat_bubble` HeaderIconButton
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
| Service | `SentenceTilesService.ts` (lifecycle, turns, limits, views); pure helpers `sentenceTiles/rules.ts`, `wordPrices.ts`, `topics.ts`, `authoredWords.ts`, `lineSlots.ts`; external I/O `sentenceTiles/sentenceJudge.ts`, `topicJudge.ts`, `lineFinder.ts` |
| DAL | `ISentenceTilesDAL.ts`, `SentenceTilesDAL.ts` |
| Generated asset | `sentenceTiles/wordCounts.zh.ts` ← `server/scripts/sentenceTiles/build-word-counts.ts` |
| Client API | `src/api/sentenceTiles.ts` |
| Client pages | `src/features/sentenceTiles/*` |
| Shared client util | `src/hooks/usePagedLookup.ts`; `src/hooks/useDragScroll.ts` (the `data-drag-scroll="off"` opt-out) |
| Tests | `server/__tests__/sentenceTilesRules.test.ts` (prices, topics, placement, scoring, credits, the turn limit, topic-rating parsing); `sentenceTilesPlay.test.ts` (`playTiles` with both judges mocked); `sentenceTilesMatch.test.ts` (§ 3a); `sentenceTilesSolo.test.ts` (§ 3b, § 4b); `sentenceJudgeParse.test.ts` (`parseVerdictText`) |

---

## 11. Open items

| # | Item |
|---|---|
| 1 | **No expiry for abandoned games.** A game nobody moves in stays unfinished and counts toward the 8-game cap until someone resigns or withdraws. A turn deadline (an hourly cron, like the challenge expiry) is the likely fix. (Drafts are exempt: a draft left without an opening is deleted — § 3 "Challenge lifecycle".) |
| 2 | **No notification** when it becomes your turn; you see it when you open the list or the game |
| 3 | Prices, the 750-credit budget and the topic list are first guesses; tune them from the move log (`creditsSpent`, `points`, topic ratings) |
| 4 | Board size 13 × 13 is a guess; no whole game has been simulated |
| 5 | Refusal fallbacks need an SDK upgrade (§ 4) |
| 6 | The quick dictionary ignores the learner's own cards and level |
| 7 | Solo's 9 × 9 board and 20 turns are guesses; tune them once real games show when the board fills |
| 7 | A solo mode is out of scope for v1 |
