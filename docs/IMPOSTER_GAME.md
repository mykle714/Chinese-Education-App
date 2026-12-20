# Imposter

> **STATUS: PHASE 1 BUILT 2026-12-12 (dev only; not deployed). Flag `imposter` is ON** (2026-12-12,
> for the owner's playtest; `server/contracts/featureFlags.ts` → `FEATURE_FLAGS.imposter`), **for
> feature testers only**, the same two-gate pattern as Sentence Tiles
> ([FEATURE_FLAGS.md](./FEATURE_FLAGS.md) § 2k, § 2m): the server refuses any account without
> `users."isFeatureTester"`, and the Menu row shows only while `useTestingFeatures()` is true.
> Migration **216** (`imposter_queue_usage`) is expand-only, so a standard `/deploy` ships it.
> **Bots** (§ 3b) were added to the design at build time. Open questions: § 12.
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
| 2026-12-12 | The game opens on a **role reveal**: a solid page (strong teal for crew, deep salmon for an imposter) with your word, "You are …" and the dd, each randomly tilted and placed in a square box 40% of the page's width (§ 2a; since 2026-12-13 the box holds the pieces' centres and the pieces grow to fill the page). Tuned in an artifact lab, not an app route |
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
| 2026-12-12 | **Bots**: once a queue wait passes a threshold, the empty seats are **filled with bots that never chat** (§ 3b). Real 7-human games still form first |
| 2026-12-12 | **Bots are hidden**: Arena filler names, no label, and the snapshot never says which seats are bots (§ 3b) |
| 2026-12-12 | **Play with bots**: a tester can skip the queue and play at once against 6 bots (§ 3b) |
| 2026-12-12 | **Bot words**: a bot does not emit a word already emitted; a repeat is only the fallback (§ 3b) |
| 2026-12-12 | **Bot voting**: a bot votes at random, then may switch to the most-voted player — at random among those tied for most votes (§ 3b) |
| 2026-12-12 | Every shown word displays its **pinyin** (§ 2b) |
| 2026-12-12 | Every shown word is **tappable**: the est popup with its dd, linked to the word's eip (§ 2b) |
| 2026-12-12 | **Chat mode**: focusing the chat field raises the tray above the keyboard; on your move the tray **glows** (soft red, inside edge) so a chatting player notices their turn; the eip glows too (§ 2f) |
| 2026-12-12 | **No footer** on `/imposter`; the chat is a **static tray** pinned to the bottom of the screen, always visible while you hold a seat (§ 2f) |

---

## 2. The game

### 2a. Roles
- 7 players: 5 **crew**, 2 **imposters**, assigned at random when the game starts.
- Crew see the **target word**. Imposters see *"you are an imposter"* plus **one hint word**
  picked at random from the target's list (§ 4b). Both imposters see the same hint word.
- The crew does not know who the imposters are.

### The role reveal (owner, 2026-12-12)
For the whole `roles` phase (`IMPOSTER_ROLES_MS`, 6 s) the page is covered by a solid card in
the viewer's reveal fill (`imposterStyles.ts` → `REVEAL_FILL`): **strong teal** for crew (the tea
ramp's strongest tier, `RAMP.tea.mid` / `teaM` #70FAFA) and **deep salmon** for an imposter
(`COLORS.keywordInk` #E8604C — out of the ramp and already used for something else; see
Q-reveal-salmon). It is drawn in NodePage's `overlay` slot, so it hides the header and the chat
tray too, and fades out when the turns start. The role card in `ImposterStatus` stays below it
for the rest of the game, still in `ROLE_HUE` (blue / red).

- **Three pieces**: the viewer's word (the target for crew, the hint for an imposter) as a cpcd
  row with pinyin, *"You are crew"* / *"You are an imposter"*, and the word's dd (`room.gloss`,
  parentheses stripped). The word here is not tappable.
- **Placement** (owner, 2026-12-13): each piece gets a random tilt (± `maxTiltDeg`) and a random
  **centre** inside a centred square box `boxShare` of the page's width (**40%**, owner). The box
  bounds the centres (spawn points) only; a piece may reach out of it as far as the page's edge
  less `edgePx`. No two overlap (their rotated bounding boxes stay `gapPx` apart). Rejection
  sampling; a piece that already landed keeps its spot and size when a later one arrives (the dd
  or pinyin can come in a later snapshot) unless the newcomer cannot fit, which re-lays them all.
  The fallback, below `minGrow`, is a vertical stack down the page's middle.
- **Sizing** (owner, 2026-12-13: "drastically increase the font size to use up all the space"):
  the pieces are measured at BASE sizes (word cpcd `xl`, role `roleFontPx` 26, dd `ddFontPx` 22,
  wrapping at `ddMaxEm` 11 em so the lines do not change with scale) and then share one **grow**
  factor, searched down from `maxGrow` (4) by 7% steps; the first grow at which a random layout
  fits wins, applied as a CSS scale. A piece wider than the page at that grow is capped at the
  page, so the long imposter line does not hold the others back. Every number is in
  `REVEAL_DEFAULTS` (`imposterRevealLayout.ts`).
- **Fit at 40%** (an iPhone 16 page, 393 × 852 → a 157 px centres' box; simulation on estimated
  base sizes, 2026-12-13): the box's height is what limits the grow, because the three centres
  must stack inside 157 px. Median grow ≈ 1.25 for a 1-character crew word, ≈ 0.94 for 2
  characters, ≈ 0.70 for a 4-character imposter card with the longest dd; never stacked. At
  `boxShare` 0.6 or more the grow mostly reaches the page-width caps. Layout cost ≈ 5–9 ms.
- **dd lengths** (scan of all 2,617 targets + hints, dev det, 2026-12-12): every word has a dd.
  Targets: median 10 characters, p90 16, max 25 (单反相机 *single-lens reflex camera*). Hints:
  median 9, p90 15, max 28 (性病 *sexually transmitted disease*). Only two dd exceed 20
  characters.

### The reveal lab
An artifact, not an app route: **"Imposter reveal lab"** (claude.ai artifact, owner-private;
slug `1bcec07d-fa61-477d-87b0-1b5cd3edddf4`). A standalone page with the reveal on an iPhone 16
stage (393 × 852), sample words from the list (the two longest dd among them) plus a custom
word, a knob for every `RevealTuning` field, colour pickers for both fills, and a readout of how
often 500 fresh layouts of the current word fall back to the stack or shrink a piece. *Copy
settings* produces the `REVEAL_DEFAULTS` and `REVEAL_FILL` literals to paste back.

⚠️ The artifact carries its own **port** of `layoutRevealPieces` and of the cpcd sizes
(`cpcdLayout.ts`) and tone colours (`toneColors.ts`). A change to any of them in the app must be
ported to the artifact, or the lab stops predicting the game.

⚠️ **The lab is behind the app since 2026-12-13**: it still ports the old model (box bounds the
pieces, "auto" word size, `wordFitShare` / `ddMaxShare`), not the centres' box + grow search.

Code: `src/features/imposter/ImposterRoleReveal.tsx`, `imposterRevealLayout.ts` →
`REVEAL_DEFAULTS`, `layoutRevealPieces`, `randomTiltUnit`; `imposterStyles.ts` → `REVEAL_FILL`;
mounted by `ImposterPage`. Tests: `src/features/imposter/__tests__/imposterRevealLayout.test.ts`.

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


### Pinyin and gloss on shown words (owner, 2026-12-12)
Every Chinese word the game shows (the role card's target or hint, the board's emitted words,
the results' target / hint / guess) displays its pinyin, and is **tappable**: a tap floats the
est's definition popup (`CpcdPopup`, in its linked form with the chevron) captioned with the
word's dd, and a tap on the popup opens the word's eip (the deip, with Add) and dismisses the popup (it closes
when the eip opens, and the word ignores the touch's trailing ghost click for `GHOST_TAP_MS`).

The snapshot carries two maps holding only the words that recipient is shown:
- `ImposterRoomView.pinyin` (word → tone-marked syllables): the det reading
  (`resolveDefaultPronunciation`, no sense chosen), or — for an emitted word that is not a det
  headword — each character's own reading; no reading if any character lacks one.
- `ImposterRoomView.gloss` (word → dd): `resolveDisplayDefinition` on the default sense. Only
  a det headword has one; a word without a gloss renders untappable (no caption, and no det row
  for the eip).

The server resolves each word once and caches both (`wordFactsCache`). A word not yet looked up
is missing from both maps; the room is re-broadcast when the lookup lands.

A tap on a board word never votes: `ImposterWord` stops propagation and forces
`pointer-events: auto` (a disabled seat ButtonBase turns pointer events off for its subtree). The seat row renders as a `div` (`ImposterBoard` → `component="div"`): a disabled native `<button>` swallows clicks on its descendants, which left the board's words untappable outside a vote.

Code: `server/services/imposter/ImposterService.ts` → `wordFactsFor`, `resolveWordFacts`;
`ImposterRoom.viewFor` leaves both maps empty; `src/features/imposter/ImposterWord.tsx` renders
every shown word (used by `ImposterBoard` and `ImposterStatus`); `ImposterPage` owns the eip
(`useWordEip` + `EipSheet`) and provides `openWord` through `imposterWordContext.ts` →
`ImposterOpenWordContext`.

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
- **Placement: a static tray** pinned to the bottom of the screen (owner, 2026-12-12). `/imposter`
  is footerless and does not scroll as a page: the game (status, word box, board) scrolls in its
  own area above the tray, and the tray holds a fixed-height message list plus the composer. It
  shows whenever you hold a seat (the game, the results, the open room), not in the lobby or
  the queue. Code: `src/features/imposter/ImposterPage.tsx` (`.imposter-page__scroller`,
  `showChat`), `src/features/imposter/ImposterChat.tsx` (`CHAT_LIST_HEIGHT`); the route's
  missing `footerTab` in `src/routes/routeMeta.ts` is what removes the footer.
- **The chat field's keyboard**: it opens on the OS keyboard with the Beginner Keyboard's
  switch bar on top (`data-beginner-keyboard-default="os"`), so 写 / ā are one tap away; the
  composer is a `keep` region, so Send leaves the keyboard up. (It used to opt out with
  `data-beginner-keyboard="off"`, which raised nothing where there is no OS keyboard.)
- **Chat mode** (owner, 2026-12-12): focusing the message field raises the tray above the
  keyboard (bottom padding = `useKeyboardInset()`, so the game's area above shrinks) and scrolls
  the list to its newest line, so the player sees what they type and the chat. The tray's
  buttons keep focus on the field (`keepFieldFocus`), so sending does not drop the tray. **On
  your move** (your emit turn or your guess) the tray's **inside edge glows** while in chat mode,
  a reminder to play. The **eip** opened from a word (§ 2b) glows the same way on your move.
  The glow is a soft, breathing inset ring in `RAMP.red.mid` (owner, 2026-12-12: "lighter and
  red"; static under reduced motion). Code: `src/features/imposter/imposterStyles.ts` →
  `turnGlowSx`, `TURN_GLOW_HUE`; `ImposterChat.tsx` (`focused`, `lift`); the eip's via
  `EipSheet` → `InfoCardSection` → `SheetPanel` `edgeOverlaySx` (an overlay above the sheet's
  content, since the content's own fills would cover an inset shadow on the sheet itself);
  `ImposterPage` passes `myTurn || myGuess`.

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

**Built** (`server/services/imposter/matchmaking.ts`, pure; `ImposterMatchmaker.ts`, the stateful
queue, ticked once a second by `ImposterService`):
- `allowedLevelGap` widens one level per **12 s** when this time-of-week slot expects enough
  arrivals within 30 s to fill the room, down to one per **4 s** when it expects none, and is
  "any level" (5) at 30 s.
- `formRooms` tries each queued unit, oldest first, as an anchor and packs the oldest compatible
  units in. A **unit** is a solo player or a Play-again **group** (never split, matched at its
  room's level).
- Room level = `roomLevel` over the **humans'** levels only (bots have none).

### 3a. Usage history (the one new table)

**Approved 2026-12-09** (name and columns). **Migration 216**
(`database/migrations/216-create-imposter-queue-usage.sql`; renumbered from 215, which Calendar
Stickers had taken). Read/written by `ImposterMatchmaker` through `ImposterQueueUsageDAL`.

| Column | Type | Meaning |
|---|---|---|
| `language` | text | Queue language |
| `"hourOfWeek"` | smallint, 0–167 | UTC hour slot of the week (Monday 00:00 UTC = 0) |
| `"arrivalsPerMinute"` | real | Smoothed (EWMA) queue-join rate for that slot |
| `"updatedAt"` | timestamptz | Last fold-in |

Primary key (`language`, `"hourOfWeek"`) — at most 168 rows per language. The matchmaker counts
joins in memory and folds each finished hour into its slot. Losing the in-memory count on a
restart only loses part of one hour.

### 3b. Bots (owner, 2026-12-12)

- When the oldest member of a would-be room has waited **`DEFAULT_BOT_FILL_AFTER_MS` = 45 s**
  (`matchmaking.ts`; env `IMPOSTER_BOT_FILL_AFTER_MS` overrides it, e.g. for dev testing), the room
  forms with whoever is compatible and **bots fill the empty seats**. 45 s is past the 30 s target
  on purpose: by then the gap is "any level", so every waiting human was offered a seat first.
- Bots are **hidden** (owner, 2026-12-12: "a hidden concept"): each takes an ordinary name from
  the **Arena's filler pool** (`server/services/arenaSynthetic.ts` → `SYNTHETIC_NAMES`, via
  `ImposterService.ts` → `fillerNames`, never a name a human in the room has), there is **no
  label or badge**, and the snapshot does not say which seats are bots (`ImposterSeatView` has no
  `isBot`; the flag stays server-side on `ImposterRoom`'s seats). The queue screen shows the
  bot-fill moment as "Starting within Ns" (`ImposterLobby.tsx`). Bots **never chat**. They play like an AFK seat with a
  human-ish delay (`server/services/imposter/ImposterRoom.ts`):
  - a bot's turn auto-emits a random **hint-list** word after 2.5–6 s — one **not already
    emitted** this game; a repeat only as a fallback once every hint word is on the board, then
    the least-used (owner, 2026-12-12; `ImposterRoom.ts` → `botWordChoices`). AFK and timeout
    auto-emits are still any hint word;
  - bots press **Ready to vote** 1–3 s after the first present human does (so they never cut a
    discussion short), or at once when no human is present;
  - **voting** (owner, 2026-12-12): each bot first votes for a **random** seat (4–14 s into the
    vote), then reconsiders once (17–27 s): with a 50 % chance (`BOT_FOLLOW_CROWD_CHANCE`) it
    switches to the **most-voted** seat, at random among seats **tied** for most votes
    (`ImposterRoom.ts` → `mostVotedSeats`; its own vote is not counted). Never for itself, and an
    imposter bot never for its partner. Following the crowd also lets runoffs settle;
  - a caught imposter **bot cannot guess** → crew wins (`imposterAway`), like an AFK imposter.
- Bots can be either role. They do not stay for Play again: the refill waits for humans, then
  bots again after the threshold.

**Play with bots** (owner, 2026-12-12): the lobby's second button. The client sends `playBots`;
`ImposterService.startBotGame` seats the player with **6 bots at once**, no queue (not counted
as a queue arrival). Testers only, like the whole game (the gate is `connect`). **Play again** in
a bot game starts the next bot game at once instead of a refill (`ImposterService.botGames`).

---

## 4. Words

### 4a. The object list — BUILT 2026-12-09
- **`server/services/imposter/objectList.zh.ts` → `ZH_OBJECTS`**: a generated file checked into
  the repo (the same kind of artifact as `server/services/sentenceTiles/wordCounts.zh.ts`). No det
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
- The query + paging state is `src/hooks/usePagedLookup.ts`, shared with Sentence Tiles' sentence box
  ([SENTENCE_TILES_GAME.md](./SENTENCE_TILES_GAME.md) § 9 → the sentence box).
- **Placement:** a strip above the emitted-word and guess boxes only — **not chat**, which is any
  language. (Owner will adjust the details later, incl. how it coexists with the Beginner
  Keyboard, which also raises on focus for zh.)
- No gloss is shown, so the tray never makes a learner choose between English glosses and
  `ddCollisionKey` ([GLOSS_CONFUSABILITY.md](./GLOSS_CONFUSABILITY.md)) does not apply.

---

## 6. Gating and minute points

| Layer | Site |
|---|---|
| Flag | `server/contracts/featureFlags.ts` → `FEATURE_FLAGS.imposter` (ON since 2026-12-12, testers only) |
| Server mount | `server/server.ts` → `if (isFeatureEnabled('imposter')) attachImposterSocket(httpServer)`. The game has **no REST router**: the socket is its only server entry point. Upgrades go through `server/routes/socketUpgrade.ts` → `registerSocketPath` (shared with Voice; an unregistered path is refused) |
| Server tester gate | `ImposterService.connect` refuses (socket close **4403**) any account without `users."isFeatureTester"` |
| Routes | `src/routes/routeMeta.ts` → `/imposter` (Menu node page), removed via `FLAGGED_OFF_PATHS` when off; `src/routes/registry.ts` |
| Client entry | `src/components/menuPopover/menuDestinations.ts` → the Imposter row (`theater_comedy`, hue `tea`) behind `isFeatureEnabled("imposter") && testingFeatures` |
| Minute points | `/imposter` is in `src/constants.ts` → `MINUTE_POINTS_ELIGIBLE_PAGES` (not `MINUTE_POINTS_AUTO_ACTIVE_PAGES`, which is redundant since 2026-12-12). `ImposterPage` holds `setMinutePointsPaused(true)` outside an active game (idle, queue, results, refill), and during one fires `src/minutePoints/activityPulse.ts` → `pulseMinutePointsActivity()` every 10 s while the tab is visible, because a player may only watch and read for longer than the 15 s idle window |

## 7. Layering

| Layer | Piece |
|---|---|
| Contract | `server/contracts/imposter.ts` — rule constants and timers, the shared word rules (`checkEmittedWord`, `checkGuess`), the warning matcher (`warningPhrasesFromGlosses`, `chatDraftMentionsTarget`), the snapshot (`ImposterView`) and the socket messages |
| Route | `server/routes/imposterRoutes.ts` → `attachImposterSocket` (`ws`, path `IMPOSTER_SOCKET_PATH`) |
| Controller | `server/controllers/ImposterController.ts` — `hello` auth (first-frame token or the upgrade cookie, `server/utils/socketAuth.ts`, shared with Voice), then parse + forward |
| Service | `server/services/imposter/ImposterService.ts` — connections (one per account; a second tab closes the first with 4409), tester gate, queue ticks, room creation, AFK/rejoin, Play-again groups, per-player snapshots (coalesced per microtask), `[ImposterEvent]` logs. `ImposterMatchmaker.ts` (queue + usage history), `matchmaking.ts` (pure: gap, room forming, level, target draw, EWMA fold), `ImposterRoom.ts` (the pure state machine on an injected clock + RNG) |
| Data | `server/services/imposter/objectList.zh.ts` → `ZH_OBJECTS` (§ 4) |
| DAL | `server/dal/implementations/ImposterQueueUsageDAL.ts` (`IImposterQueueUsageDAL`) for migration 216. Player level via `StarterPacksService.estimateLevel`; display name + tester flag via `UserDAL.findById`; the target's glosses via `DictionaryDAL.findByWord1`. **No game tables** |
| Client | `src/api/imposterSocket.ts`; `src/features/imposter/` — `ImposterPage` (the one route), `useImposterGame` (socket, snapshot, reconnect, server clock), `ImposterLobby`, `ImposterStatus` (role card, phase line, results), `ImposterBoard` (seats in turn order, words, live votes), `ImposterWordBox` (emit + guess), `ImposterQuickDictionary` + `ImposterLookupResults` (§ 5), `ImposterChat`, `imposterStyles` |
| Tests | `server/__tests__/imposterRoom.test.ts` (state machine on a fake clock), `server/__tests__/imposterMatchmaking.test.ts` (matchmaking, word rules, warning) |

The snapshot is **per recipient**: the server fills only what that player may see (crew: target +
warning phrases; imposters: hint + the imposter channel + their partner), so no secret reaches a
client that may not see it. Every server message is a full snapshot, so a reconnect needs no replay.

## 8. Phase machine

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

Built as `ImposterPhase` (contract): `idle → queue → roles (6 s) → turns → discussion → vote → [guess] → results → [refill]`.
The 6 s `roles` phase is a reading pause for the role reveal (§ 2a; not an owner number). `results` is the
open room; `refill` is the open room after everyone left pressed Play again. The next game is a
**new room**: the old chat does not carry over.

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
| `server/contracts/imposter.ts` → constants, `checkEmittedWord`, `checkGuess`, `warningPhrasesFromGlosses`, `chatDraftMentionsTarget`, `ImposterView` | § 2, § 7, § 8 |
| `server/services/imposter/ImposterRoom.ts` → `ImposterRoom`, `BOT_*` delays, `BOT_FOLLOW_CROWD_CHANCE`, `mostVotedSeats`, `botWordChoices` | § 2, § 3b, § 8 |
| `server/services/imposter/ImposterService.ts` → `startBotGame`, `createBotRoom`, `botGames` (Play with bots) | § 3b |
| `server/services/imposter/ImposterService.ts` → `wordFactsFor`, `resolveWordFacts`; `server/utils/definitions.ts` → `resolveDefaultPronunciation`, `resolveDisplayDefinition`; `src/features/imposter/ImposterWord.tsx` | § 2b (Pinyin and gloss) |
| `server/services/imposter/matchmaking.ts` → `allowedLevelGap`, `formRooms`, `roomLevel`, `drawTarget`, `foldArrivals`, `DEFAULT_BOT_FILL_AFTER_MS` | § 3, § 3a, § 3b, § 4a |
| `server/services/imposter/ImposterMatchmaker.ts`, `ImposterService.ts` | § 3, § 6, § 7, § 9 |
| `server/controllers/ImposterController.ts`, `server/routes/imposterRoutes.ts`, `server/routes/socketUpgrade.ts`, `server/utils/socketAuth.ts` | § 6, § 7 |
| `server/dal/implementations/ImposterQueueUsageDAL.ts`, `database/migrations/216-create-imposter-queue-usage.sql` | § 3a |
| `server/services/StarterPacksService.ts` → `estimateLevel` | § 3 |
| `server/contracts/wire.ts` → `DifficultyLevel`, `DictionarySearchRanking` (`english-first`) | § 4a, § 5 |
| `server/services/imposter/objectList.zh.ts` → `ZH_OBJECTS`, `ImposterObject` (generated) | § 4 |
| `server/scripts/analysis/imposterObjects/` → `classify-objects.mjs`, `pick-hints.mjs`, `review-list.mjs`, `export-object-list.mjs`; `lib.mjs` → `validHint`, `validCandidates` | § 4 |
| `src/features/imposter/ImposterRoleReveal.tsx`, `imposterRevealLayout.ts` → `REVEAL_DEFAULTS`, `layoutRevealPieces`; `imposterStyles.ts` → `REVEAL_FILL` (ported into the "Imposter reveal lab" artifact) | § 2a (The role reveal, The reveal lab) |
| `src/features/imposter/*`, `src/api/imposterSocket.ts` | § 2, § 5, § 7 |
| `src/hooks/useHorizontalScrollArrows.ts` (read by `ImposterLookupResults`) | § 5 |
| `src/constants.ts` → `MINUTE_POINTS_ELIGIBLE_PAGES`; `src/minutePoints/minutePointsPause.ts` → `setMinutePointsPaused`; `src/minutePoints/activityPulse.ts` | § 6 |
| `src/routes/routeMeta.ts`, `src/routes/registry.ts`, `src/components/menuPopover/menuDestinations.ts` | § 6 |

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
| Q-bot-words | Bots emit only **hint-list** words, so a bot-heavy board repeats the same 2–3 words and a crew bot's words look like an imposter's. Should crew bots draw from a separate "related to the target" list instead? | — |
| Q-bot-fill | Is 45 s the right bot-fill threshold (§ 3b)? | — |
| Q-pinyin | The role card, board and results show words **without pinyin**: the snapshot carries none. Add the target's / hint's / emitted words' pinyin to the snapshot? | **Yes** (owner, 2026-12-12): every shown word carries its pinyin, and a tap popup with its dd that opens the eip (§ 2b "Pinyin and gloss") |
| Q-bot-tells | Bots are hidden (§ 3b), but three tells remain: they **never chat**; the queue's "N waiting" count can be lower than the 7 who then play; and the tester-only **Play with bots** button names them. Address any of these? | — |
| Q-reveal-salmon | The imposter's reveal fill borrows `COLORS.keywordInk` (#E8604C), the app's one deep salmon. It is outside the ramp and already means "a button named in help copy". Mint a dedicated token (e.g. `COLORS.imposterSalmon`), or keep sharing? And should the role colours elsewhere (role card, results banner: `ROLE_HUE` blue / red) move to teal / salmon too? | — |
| Q-glow-hue | The your-move glow is **red**, which is also the **imposter** role hue (`ROLE_HUE.imposter`). Could a crew player read the glow as "you are an imposter"? Keep red, or pick a hue no role uses (e.g. `org`, the app's attention hue)? | — |
| Q-flag | Turn `imposter` ON for feature testers? | **ON** 2026-12-12 (owner: "enable it") |
