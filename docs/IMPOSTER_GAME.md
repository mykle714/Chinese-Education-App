# Imposter

> **STATUS: DESIGN / DRAFT — only the word list is built** (§ 4, 2026-12-09). Flag `imposter` exists and is **OFF**
> (`server/contracts/featureFlags.ts` → `FEATURE_FLAGS.imposter`). When phase 1 is built it is
> meant to go ON **for feature testers only**, the same two-gate pattern as Sentence Tiles
> ([FEATURE_FLAGS.md](./FEATURE_FLAGS.md) § 2k, § 2m): the server refuses any account without
> `users."isFeatureTester"`, and the client entry shows only while `useTestingFeatures()` is true.
> No route, component, service or table exists yet; the build is [DEFERRED_WORK.md](./DEFERRED_WORK.md)
> § 69. Open questions: § 12.
>
> "Imposter" and the name for non-imposters are **working names** (owner will choose later).
> This doc says **crew** for non-imposters.

A real-time, matchmade social deduction word game for **7 players: 5 crew and 2 imposters**.
The crew is shown a **target word**; the imposters are told they are imposters and shown a
**hint word** (a word loosely related to the target) instead. Over **2 rounds**, players take
turns giving one **emitted word** each in a fixed order. The group then discusses, votes someone
out, and — if that player is an imposter — the imposter gets one 30-second chance to guess the
target.

**Language scope:** the design is **language-agnostic**: the target word, hint word, every
emitted word and the guess are in the room's target language (chat is **any** language).
**Built and verified for `zh` only** while Spanish is paused (CLAUDE.md); the es side goes in
[DEFERRED_WORK.md](./DEFERRED_WORK.md) when built.

It is not a `GAME_REGISTRY` game (not an flp break), so it has a feature flag rather than a
`GAME_FLAGS` entry — the same reasoning as Sentence Tiles ([GAMES_FEATURE.md](./GAMES_FEATURE.md)).

### Terms

| Term | Meaning |
|---|---|
| **Target word** | The word the crew is shown. An object noun at the room's level (§ 4a) |
| **Hint words** | A target's short list (a couple) of **loosely related** det words, AI-chosen offline (§ 4b). One is picked per game and shown to **both** imposters; the list also feeds AFK auto-emits (§ 2h) |
| **Emitted word** | The word (≤ 4 characters) a player gives on their turn in a round (§ 2b). ⚠️ Not "hint": *hint* means only the hint words |
| **Auto-emit** | A hint-list word emitted for a seat that did not produce a valid word itself: AFK, an empty box at timeout, or rule-breaking text at timeout (§ 2b). **Every turn emits something** |
| **Quick dictionary** | The in-game lookup tray, revived from Immersive World's hint tray (§ 5) |
| **AFK** | A player who left or disconnected mid-game. Their seat is kept and played for them (§ 2h) |
| **Active game** | Role reveal → results. Not the queue, not the open room. Only this earns minute points (§ 6) |

---

## 1. Decisions (owner)

| Date | Decision |
|---|---|
| 2026-12-08 | The game exists behind the `imposter` feature flag plus the feature-tester gate. Names are placeholders |
| 2026-12-08 | **Matchmaking + queue**, not friends/room codes. Every game is **5 crew + 2 imposters** (7 players) |
| 2026-12-08 | **2 rounds** of emitted words |
| 2026-12-08 | Imposters are told they are imposters **and** shown a **hint word**. Hint words are **AI-chosen** offline; **both imposters see the same one** |
| 2026-12-09 | Each target has **a couple of hint words**: det entries **at a similar level**, **loosely related in concept**, and **far enough from the target not to give it away** |
| 2026-12-08 | The target word is drawn from the **room's level** (HSK for zh). The players need not know it; they learn it during the game |
| 2026-12-08 | Target words are **objects only**: a curated list of every object noun in the det, **checked into the repo** as a generated file (§ 4a) |
| 2026-12-09 | Target words are **at most 4 characters**, so a guess (also capped at 4) can always match |
| 2026-12-08 | Player level = `StarterPacksService.estimateLevel`. Room level = the **rounded mean** of its players' levels |
| 2026-12-09 | **Levels 1 and 2 are one target pool**: a level-1 or level-2 room draws from both (55 objects), because each alone is too thin (§ 4a) |
| 2026-12-08 | The queue **targets a game within 30 s**, widening the allowed level gap adaptively from the expected queue length (usage by **time of week**) |
| 2026-12-09 | Time-of-week usage history is **a new table** (`imposter_queue_usage`, § 3a — name and columns approved 2026-12-09). **2 min is not a hard cap**: if 7 players do not exist at 2 min, the wait simply continues |
| 2026-12-08 | **Turn order is set at game start and never changes** |
| 2026-12-09 | Each turn is **30 s**. The input box holds **at most 4 characters**. When the timer runs out the box's **current value is emitted**; if the box is empty, the **most recent non-empty value** it held is emitted (§ 2b) |
| 2026-12-09 | **Something is always emitted.** A box that never held anything, or timeout text that breaks a rule, falls back to an **auto-emit**: any word from the target's hint-word list. The crew is never shown which hint word the imposters got |
| 2026-12-08 | An emitted word is **free text**, but **target-language script only** where that is checkable (zh: Chinese characters only; unenforceable for es). **Banned:** the target word itself and any word that **contains the whole target** |
| 2026-12-09 | **No uniqueness rule**: a player may emit the same word again, or one someone else emitted |
| 2026-12-09 | The **object list is discoverable entries only**. The quick dictionary sits above the emitted-word and guess boxes, not chat (details to be adjusted by the owner) |
| 2026-12-08 | Every player has the **quick dictionary** (English or pinyin in, target-language word out) for emitted words and the guess — Immersive World's hint tray, revived and restyled for td (§ 5) |
| 2026-12-08 | Discussion is **not timed**: it ends when **5 players** press **Ready to vote** — or a **majority of present players** while anyone is AFK |
| 2026-12-08 | Voting is **live**: everyone sees who voted for whom. One vote each, **changeable until the vote timer runs out**. The phase ends **only on the timer**, even when every vote is in |
| 2026-12-09 | The vote phase is **30 s**. Players **may vote for themselves**. **Imposters vote; AFK players do not.** If **nobody votes**, nobody is chosen and the **imposters win** |
| 2026-12-08 | A tie triggers a **runoff between the tied players only**, repeated until one player is chosen |
| 2026-12-08 | After the vote, **the imposters' identities are revealed**. A caught imposter gets a **30 s guess**, in the target language, while the global and imposter chats are **merged and live**. The other imposter **may help publicly** — intended. The guess is revealed right or wrong, then the winners are announced |
| 2026-12-09 | A correct guess is an **exact match** only. The guess box is capped at **4 characters** |
| 2026-12-08 | **Global chat is open the whole game.** The **imposter chat is open the whole game** until it merges into global chat |
| 2026-12-09 | The chats merge for the **result reveal** too when crew was voted out (no guess phase) |
| 2026-12-09 | Chat is **any language**. The target-word **warning** is passive text shown **near the chat box** while the draft contains the target word **or any of its English definitions** (every one in the det's list) — no confirmation, no blocking. **Crew only**; imposters never see it |
| 2026-12-08 | A player who leaves mid-game is marked **AFK**; the game carries on short-handed until they come back |
| 2026-12-09 | AFK players **can be voted for**. Their turn is **not skipped**: a word from the target's hint-word list is emitted for them. If the voted imposter is AFK, the **guess phase is skipped**. Too many AFK players **never ends the game** |
| 2026-12-08 | After a game, players can press **Play again**. Once everyone left in the room has pressed it or left, matchmaking **refills the room** to 7, so players who like each other can keep playing together |
| 2026-12-08 | **No game state is stored** in the database (the usage-history table is queue statistics, not game state). Metrics come from structured **logs** |
| 2026-12-09 | Metrics as `[ImposterEvent]` JSON log lines — OK. Real-time transport: **WebSocket**. A server restart **may end every room** |
| 2026-12-09 | **No rewards**. Minute points are earned **only during an active game** — not while queued or in the open room |
| 2026-12-08 | Entry point: a **Menu popover row**, like Sentence Tiles |

---

## 2. The game

### 2a. Roles
- 7 players: 5 **crew**, 2 **imposters**, assigned at random when the game starts.
- Crew see the **target word**. Imposters see *"you are an imposter"* plus **one hint word**
  picked at random from the target's list (§ 4b). Both imposters see the same hint word.
- The crew does not know who the imposters are.

### 2b. Emitted-word rounds (2)
- The turn order is randomised at game start and stays fixed for the whole game.
- On their turn, a player types an **emitted word** into a box capped at **4 characters**,
  against a **30 s** timer. They can submit early.
- An emitted word shows the giver is crew but also leaks the target to the imposters. Imposters
  bluff, starting from the hint word.
- **Submitting early:** an empty box cannot be submitted; text that breaks a rule is refused
  with the reason and the player can retype.
- **Timeout:** the box's current value is emitted. If the box is empty, the **most recent
  non-empty value it held this turn** is emitted.
- **Auto-emit fallback:** if the box never held anything, or the timeout text breaks a rule, a
  random word from the target's **hint-word list** (§ 4b) is emitted — the same fallback as an
  AFK seat (§ 2h). **A turn never emits nothing.** The board does not mark auto-emits, and the
  crew is never shown which hint word the imposters got.
- 2 full rounds → every seat emits 2 words (always 14; AFK seats included).

**Emitted-word rules** (checked by the service, `zh` first):

| Rule | zh | es |
|---|---|---|
| At most 4 characters | enforced (the box and the server) | 4 letters is too short for es — deferred (§ 12, Q-es-cap) |
| Target-language script only | enforced: Chinese characters only | not enforceable (Latin script is shared with English) |
| Not the target word | enforced | enforced |
| Does not contain the whole target (`杯子` bans `杯子套`, allows `杯`) | enforced, substring match | enforced, substring match (case/accent folding deferred) |
| A dictionary word | **not required** (free text) | not required |
| Unique | **not required** — repeats are allowed | not required |


### 2c. Discussion
- Every seat's emitted words from both rounds are shown together, by player and round.
- **Untimed.** The phase ends when **5 players** have pressed **Ready to vote**. While anyone is
  AFK the bar falls to a **majority of present players** (§ 2h).

### 2d. Vote
- **30 s**, and the phase ends **only when the timer runs out**, even if every vote is in.
- **Live**: everyone sees who has voted for whom, as it happens.
- One vote each, **changeable** until the timer runs out. Voting for **yourself** is allowed.
- **Imposters vote. AFK seats cast no vote** but can be voted for.
- The seat with the most votes is chosen. **Tie** → a 30 s runoff between the tied seats only;
  repeated until one is chosen.
- **No votes cast** (in a vote or a runoff) → nobody is chosen, so the **imposters win**; the
  imposters are revealed and the chats merge for the result reveal.
- When the vote resolves, **both imposters' identities are revealed** to everyone.
- Chosen seat is **crew** → the **imposters win**; the chats merge for the result reveal.
- Chosen seat is an imposter who is **present** → § 2e.
- Chosen seat is an imposter who is **AFK** → the guess is skipped and the **crew wins**.

### 2e. The imposter's guess
- The caught imposter has **30 s** to guess the target word, typed in the target language, with
  the quick dictionary (§ 5) to help.
- During the guess the global chat and the imposter chat are **merged** into one live chat. The
  other imposter **helping in public is intended**.
- The guess box is capped at **4 characters**, like the emitted-word box; every target is
  ≤ 4 characters (§ 4a), so the cap never rules out the answer.
- **Correct = an exact match** with the target's `word1`. Correct → **imposters win**; wrong or
  timed out → **crew wins**.
- The winners are announced.

### 2f. Chat
- **Global chat**: everyone, the whole game and the open room after it. **Any language.**
- **Imposter chat**: the 2 imposters, from game start until it merges into global chat — at the
  guess (§ 2e), or at the result reveal when there is no guess.
- **The warning** (crew only): while a crew member's draft contains the **target word** or
  **any** of the target's **English definitions** (every gloss in the det `definitions` list), a
  line of text shows near the chat box. It never blocks or asks for confirmation. Imposters
  never see it. Matching (planned): case-insensitive, whole words, parenthetical notes stripped
  from each gloss (`"cup (for tea)"` → `cup`).

### 2g. After the game: the open room
- The room and its chat stay open while anyone is in it.
- Each player can leave or press **Play again**. When every player still in the room has pressed
  **Play again**, matchmaking fills the empty seats back to 7 and a new game starts (new roles,
  new word, new turn order).

### 2h. AFK (leaving mid-game)
- A player who leaves or disconnects mid-game is marked **AFK**. Their seat and role stay
  theirs; the game does **not** end, however many seats are AFK, and no seat is filled from the
  queue.
- **Their turn still happens:** a random word from the target's hint-word list (§ 4b) is
  auto-emitted for them (§ 2b). Any word on the list may be picked, including the imposters'.
- They **can be voted for** but **cast no vote**. An AFK imposter who is chosen gets **no guess** (§ 2d).
- The Ready-to-vote bar becomes a **majority of present players** (§ 2c).
- When the AFK player returns, they resume their seat and role.

---

## 3. Matchmaking and the queue

- A player joins a queue for their language.
- **Player level** = `StarterPacksService.estimateLevel`, the same estimate that drives
  provisional-card lending ([PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md)).
- A room forms from **7** queued players whose levels are within the allowed **level gap**.
- **Room level** = the **rounded mean** of its 7 players' levels. The target word is drawn at
  that level (§ 4a).
- **Adaptive widening.** The goal is a game within **30 s**. The matcher estimates how many
  players will arrive soon from the usage history (§ 3a). When the queue is expected to be busy
  it holds the gap tight; when it is expected to be thin it widens early. The gap reaches "any
  level" by 30 s at the latest.
- **No hard cap.** 2 min is the expected worst case, not a cutoff: if 7 players do not exist,
  the player keeps waiting until they do or they leave the queue.
- A Play-again refill (§ 2g) draws from the same queue, matched against the room's level.

### 3a. Usage history (the one new table)

**Approved 2026-12-09** (name and columns). Not created yet: it arrives as a migration with the
build.

| Column | Type | Meaning |
|---|---|---|
| `language` | text | Queue language |
| `"hourOfWeek"` | smallint, 0–167 | UTC hour slot of the week (Monday 00:00 UTC = 0) |
| `"arrivalsPerMinute"` | real | Smoothed (EWMA) queue-join rate for that slot |
| `"updatedAt"` | timestamptz | Last fold-in |

Primary key (`language`, `"hourOfWeek"`) — at most 168 rows per language. The matchmaker counts
joins in memory and folds each finished hour into its slot. Losing the in-memory count on a
restart only loses part of one hour.

---

## 4. Words

### 4a. The object list — BUILT 2026-12-09
- **`server/services/imposter/objectList.zh.ts` → `ZH_OBJECTS`**: a generated file checked into
  the repo (the same kind of artifact as `server/services/sentenceTiles/tileSet.zh.ts`). No det
  column. Each entry: `word`, `level` (its det `difficulty`, 1–6 —
  `server/contracts/wire.ts` → `DifficultyLevel`), `hints`.
- Built by `server/scripts/analysis/imposterObjects/` (its README has the steps, cost and rules):
  every **discoverable** zh noun of **≤ 4 characters**, proper names dropped (16,219), AI-classified
  as object / not object (2,038 objects), given hint words (1,824 with ≥ 2 valid), then AI-reviewed
  (`review-list.mjs`): **generic** targets dropped and **too-close** hints struck (**1,680**).
- **Not generic** (owner, 2026-12-09): a target must be one recognisable kind of thing, not a
  category or catch-all — 东西, 食物, 家电, 武器, 水果 are out. Judged by the model in the review step.
- **What counts as an object:** a concrete, inanimate thing with a fixed form — tools, containers,
  furniture, clothing, vehicles, devices, food and drink, plants, natural objects. Not people,
  animals, body parts, places or buildings, abstract ideas, events, time words, units, shapeless
  substances (water, sand), weather or names. Judged by the word's first gloss.
- **Per level** (2026-12-09): L1 16 · L2 39 · L3 121 · L4 313 · L5 494 · L6 697. Levels 1–2 are
  thin, so **levels 1 and 2 are merged into one target pool** (owner, 2026-12-09; 55 objects).
- **Discoverable entries only** (owner, 2026-12-09). The discoverable set grows with the backfill
  (CLAUDE.md), so the pipeline is **re-run and the file re-committed** to pick up newly
  discoverable objects; only new ids cost a model call. A target not in the file is never drawn.
- The target is drawn at random from the list at the room's level — for a level-1 or level-2 room,
  from every level-1 **and** level-2 object. Each object keeps its own det level in the file; the
  merge is a draw rule in the room service, not a data change.

### 4b. Hint words — BUILT 2026-12-09
- Each object carries **2–3 hint words**, AI-chosen offline in the same build.
- Rules, **enforced by the build script, not trusted to the model**
  (`server/scripts/analysis/imposterObjects/pick-hints.mjs` → `validHint`):
  - a **discoverable det noun** of ≤ 4 characters, proper names excluded;
  - within **±1 level** of the target;
  - shares **no character** with the target (杯子 → 茶杯 would hand over 杯), and is not the target.
- Judged by the model: **loosely related in concept**, and **far enough away not to give the
  target away** — no synonym, variant, kind-of, category name or obvious pair partner. Asked for in
  `pick-hints.mjs`, then **checked again** by `review-list.mjs`, which strikes any hint that all but
  names the target (电话 → 手机, 黑板 → 粉笔). The export refills from the object's next valid
  candidate, so a struck hint costs no re-pick.
- **Why the model picks from a list:** only discoverable rows have a level, and the natural hints
  for hard targets (键盘, 鼠标, 玫瑰) are rows the backfill has not reached yet. Each prompt carries
  the allowed pool for its level, so the model chooses only from valid words.
- Per game, one is picked at random and shown to **both imposters**. The list also supplies
  auto-emits (§ 2b, § 2h).

---

## 5. The quick dictionary

Every player has a lookup tray for composing emitted words and the guess. It is Immersive
World's hint tray, which is archived ([ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md),
branch `archive/night-market-immersive-world`), **revived and restyled for td**:

- Type **English or pinyin**; results come from the ordinary `/api/dictionary/search` with the
  `english-first` ranking (`server/contracts/wire.ts` → `DictionarySearchRanking`). That
  ranking stayed on `main` with no caller ([DEFERRED_WORK.md](./DEFERRED_WORK.md) § 18 (c)); this
  is its planned reader.
- Results are a horizontal strip of bare cpcd rows (word + pinyin, **no gloss**), paged by
  scrolling to the right edge; desktop gets the scroll arrows (`useHorizontalScrollArrows`).
  Tapping a row puts the word in the input.
- Source on the archive branch: `src/features/immersiveworld/play/IWLookupResults.tsx` (the
  strip) and `play/IWComposer.tsx` (the query and paging state). Both were labelled throwaway
  in IW; reviving them means moving them out of IW's folder and into `src/features/imposter/`.
- **Placement:** a strip above the emitted-word and guess boxes only — **not chat**, which is any
  language. (Owner will adjust the details later, incl. how it coexists with the Beginner
  Keyboard, which also raises on focus for zh.)
- No gloss is shown, so the tray never makes a learner choose between English glosses and
  `ddCollisionKey` ([GLOSS_CONFUSABILITY.md](./GLOSS_CONFUSABILITY.md)) does not apply.

---

## 6. Gating and minute points (planned)

| Layer | Site (planned) |
|---|---|
| Flag | `server/contracts/featureFlags.ts` → `FEATURE_FLAGS.imposter` (**exists**, OFF) |
| Server mount | `server/server.ts` → `if (isFeatureEnabled('imposter')) …` around the game's router **and** its WebSocket (the second chokepoint, as `attachVoiceSocket` is for Voice) |
| Server tester gate | the service refuses (403) any account without `users."isFeatureTester"`, on every endpoint and on socket connect |
| Routes | `src/routes/routeMeta.ts` → the game's routes, removed via `FLAGGED_OFF_PATHS` when off |
| Client entry | `src/components/menuPopover/menuDestinations.ts` → a Menu popover row behind `isFeatureEnabled("imposter") && testingFeatures` |
| Minute points | the game route in `src/constants.ts` → `MINUTE_POINTS_ELIGIBLE_PAGES` **and** `MINUTE_POINTS_AUTO_ACTIVE_PAGES` (a player may only watch and chat for long stretches). Outside an active game (queue, open room) the page holds `src/minutePoints/minutePointsPause.ts` → `setMinutePointsPaused(true)`, the same switch the card-icon editor uses |

---

## 7. Layering (planned)

| Layer | Piece |
|---|---|
| Contract | `server/contracts/imposter.ts` — phases, room view, client↔server socket messages |
| Route / controller | a **WebSocket** (`ws`, like Voice) for queue, phases, emitted words, chat, votes and guesses; the handler only parses and forwards to the service |
| Service | the **matchmaker** (queue + adaptive gap widening from usage history) and the **room state machine** (§ 8): role assignment, word pick, emitted-word checks (§ 2b), timeout auto-emit, AFK auto-emit, vote tally, guess check |
| Data | `server/services/imposter/objectList.zh.ts` → `ZH_OBJECTS` — targets + hint words, generated, checked in (§ 4; **built**) |
| DAL | player levels (via `estimateLevel`); read/upsert of the usage-history table (§ 3a). **No game tables** |
| Logs | one `[ImposterEvent]` JSON line per game event, for metrics (§ 9) |
| Client | `src/features/imposter/` — queue, emitted-word board, discussion, vote, guess, results, chat + warning line, quick dictionary |

---

## 8. Phase machine (draft)

```
queue ──7 matched (aim 30 s, no cap)──▶ rounds 1, 2 (fixed order, 30 s per turn, auto-emit on timeout / AFK)
      ──▶ discussion (ends at 5 × "Ready to vote"; majority of present while anyone is AFK)
      ──▶ vote (30 s, live, changeable, ends on timer) ──tie──▶ 30 s runoff among tied (repeat)
      ──▶ reveal imposters ──┬─ chose crew / no votes cast ─────────▶ results, chats merged (imposters win)
                             ├─ chose AFK imposter ─────────────────▶ results, chats merged (crew wins)
                             └─ chose present imposter ─▶ guess (30 s, chats merged) ─▶ results (by guess)
results ──▶ open room ── everyone left pressed Play again ──▶ refill from queue ──▶ rounds …
```

Rooms live **in server memory only**. A server restart or deploy ends every room — accepted.

---

## 9. Metrics

No game tables. Each game emits `[ImposterEvent]` JSON log lines to the backend log (game start
with level gap and queue wait, emitted words incl. auto-emits, votes, outcome, guess result,
AFKs, Play-again rate), aggregated offline.

---

## 10. Not in scope

No marks, no rewards, no Study Challenge eligibility. Minute points **are** earned during an
active game (§ 6).

---

## 11. Code ↔ doc dependencies

| Code | Section |
|---|---|
| `server/contracts/featureFlags.ts` → `FEATURE_FLAGS.imposter` | header, § 6 |
| `server/services/StarterPacksService.ts` → `estimateLevel` (planned reader) | § 3 |
| `server/contracts/wire.ts` → `DifficultyLevel` | § 4a |
| `server/contracts/wire.ts` → `DictionarySearchRanking` (`english-first`, planned reader) | § 5 |
| `server/services/imposter/objectList.zh.ts` → `ZH_OBJECTS`, `ImposterObject` (generated) | § 4 |
| `server/scripts/analysis/imposterObjects/` → `classify-objects.mjs`, `pick-hints.mjs`, `review-list.mjs`, `export-object-list.mjs`; `lib.mjs` → `validHint`, `validCandidates` | § 4 |
| `server/services/sentenceTiles/tileSet.zh.ts` (precedent for the checked-in word file) | § 4a |
| `server/routes/voiceRoutes.ts` → `attachVoiceSocket` (precedent for the WebSocket) | § 6, § 7 |
| `archive/night-market-immersive-world` → `src/features/immersiveworld/play/IWLookupResults.tsx`, `IWComposer.tsx` (to revive) | § 5 |
| `src/hooks/useHorizontalScrollArrows.ts` (planned reader) | § 5 |
| `src/constants.ts` → `MINUTE_POINTS_ELIGIBLE_PAGES`, `MINUTE_POINTS_AUTO_ACTIVE_PAGES` (planned entries) | § 6 |
| `src/minutePoints/minutePointsPause.ts` → `setMinutePointsPaused` (planned caller) | § 6 |

---

## 12. Question log

Answered (now in § 1): players/matchmaking, imposter count, hint words, word source and
length (objects, ≤ 4 characters), player/room level, queue widening and no hard cap, usage
table (`imposter_queue_usage`, approved), turn and vote timers (30 s), the 4-character boxes, timeout and
auto-emit (always something; hint-list fallback), emitted-word rules, quick dictionary,
discussion, live vote (visible, changeable, self-votes, imposters vote, AFK do not, no votes →
imposters win), tie rule, AFK, guess (30 s, exact match, public help), chats, warning (crew
only, passive, target or any English definition), persistence, restart, transport, metrics,
minutes (active game only), object scope (discoverable only), quick-dictionary placement, entry,
testing, naming, thin low levels (levels 1 and 2 merged into one pool).

Still open:

| Id | Question | Answer |
|---|---|---|
| Q-es-cap | es: what replaces the 4-character cap? (Deferred with Spanish) | — |
