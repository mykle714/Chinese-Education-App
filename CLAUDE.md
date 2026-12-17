# Claude Development Guide

You are a detail oriented coding assistant with very artistic UI design taste. You are cautious and always double check assumptions with the user. You ask lots of questions. You value consistency in the design.

## Abbreviations
cpcd = CharacterPinyinColorDisplay
eip = Extra Info Panel
fc = Flashcard(s)
det = dictionary entries table
vet = vocab entries table
sct = shared characters tab (in the extra info card)
st = synonyms tab (in the extra info card)
bt = breakdown tab (in the extra info card)
est = example sentence tab (in the extra info card)
et = expansion tab (in the extra info card)
flp = the flashcard study session (`FlashcardsLearnPage`), run in place inside the Deck Tower — no route of its own since 2026-11-04
gsa = greedy segmentation algorithm
acp = add cards page (formerly ancp "add new cards page" → renamed 2026-11-05; before that scp, renamed 2026-11-04) — the drag-to-sort page at `/discover/sort/:language` (reached from the Deck Tower menu tray's Sort Cards key; Back returns to `/`, on the world it was opened from — the `/discover` hub was deleted 2026-10-17)
hp = hub menu — the Menu popover (`src/components/menuPopover/MenuPopover.tsx`; Reader, Tester Dashboard, …) raised by the footer Menu tab; there is no `/menu` route (the bento page was deleted 2026-11-06). `/` (footer Flashcards tab) is the Deck Tower (td)
tdp = tester dashboard page — `/tester-dashboard` (former landing content: study time, streak, calendar, leaderboard)
cdp = card detail page
pct = particles and classifiers table
cdet = chinese dictionary entries table
sdet = spanish dictionary entries table
cvet = chinese vocab entries table
svet = spanish vocab entries table
fie = flashcard icon editor
dd = display definition (the definition that we display on a flashcard)
ddt = display definition transformation
utcm = mastery progress (unfamiliar, target, comfortable, mastered)
mdp = mark discoverable pipeline (refers to the skill)
pbh = progress bar height
bk = beginner keyboard
shp = SteppedHelpPopup
rflp = reading flp (the td reading world's study session)
wflp = writing flp (the td writing world's study session)
coaw = classification of all words
deip = dictionary eip
si = soft introduction
rww = reading/writing world
td = tower deck
rdb = reader definition box
cyoa = choose your own adventure


## Terminology: "Learning" cards

**"Learning"** is the one word for cards still being learned — in UI copy, comments,
docs, client-side names, and when discussing the app. It replaced "Learn Now"
(consolidated 2026-10-26), which itself replaced "Library". Two different COUNTS share
the name; say which one when it matters:

| Where | What it counts | Read by |
|---|---|---|
| td cards page's Learning filter key, the `learn-now` built-in collection, the `'library'` starter-pack bucket | every non-mastered card (U+T+C), cooling or not | `builtinCollectionCount({ kind: "learn-now" })` |
| The Deck Tower's Learning deck (tower deck) | OFF-COOLDOWN cards in all four utcm bands (Mastered included) | `useFlpReadyCounts` + `bandTotal(…, TOWER_MODES.mix.bands)` — [docs/DECK_TOWER.md](./docs/DECK_TOWER.md) |

**Backend contracts keep the old ids** and must not be renamed: the `'learn-now'` /
`'learn-now-<bar>'` collection ids (wire values, also in URLs), `TowerDeckId`'s
`"learn-now"`, the server-owned `server/contracts/wire.ts` names
(`LEARN_NOW_COLLECTION_IDS`, `learnNowCollectionWorld`, `LEARN_NOW_LOW_THRESHOLD`,
`LEARN_NOW_ENOUGH_THRESHOLD`), the `StarterPackBucket` value `'library'`, API paths
(`/add-to-library`, `/non-mastered-library-cards`, …), and the `'already-in-library'`
status. Client-side names use `learning` (`LEARNING_HUE`, `LearningToggle`,
`useLearningToggle`, `learningCount`, `.learning-toggle`); some older `library` client
names (`onAddToLibrary`, `totalLibraryCards`, `flashcards-decks__library-*`) remain.

## Touch & Scroll (mobile)
→ Moved to [docs/UX_AND_NAVIGATION.md](./docs/UX_AND_NAVIGATION.md) — default components to `touchAction: "none"` (scrolling is opt-in per page via an inner container); the app shell never scrolls; text is app-wide `user-select: none` (cpcd is the desktop-only exception); every game page must call `useBlockEdgeSwipe(true)`.

## Buttons & cards
Every tappable button and card entity (game cards and their option tiles, the tip box, resume tiles, etc.) carries the app's outline: `border: 1px solid ${COLORS.border}` (--line2). Exceptions: Bento tiles/sub-tiles (large pastel tiles separated by their drop shadow — see docs/BENTO_SYSTEM.md), solid-ink controls (e.g. Superposition's exit pill), and selected tiles that already show a stronger ink ring. Small content-free pastel marks keep the separate inset `COLORS.markOutline` ring.
Every rectangular raised object (keycaps, plates, cards, slabs, iso solids) also draws the hairline **rounded edge** (`src/theme/roundedEdge.ts`) → see [docs/designGuidelines.md](./docs/designGuidelines.md) § "The rounded edge".

## Writing .md files
Do not write content descibing what you just completed; you should write the status/structure of the service/code. The files are meant to be for future AI  agents.

## 🚀 Getting Started

- **Project Goal**: See [docs/PROJECT_GOAL.md](./docs/PROJECT_GOAL.md)
- **Project Constructs**: See [docs/CONSTRUCTS.md](./docs/CONSTRUCTS.md) — consult this when encountering unfamiliar project-specific terms
- **Project Overview**: See [README.md](./README.md)
- **Docker Setup**: See [docs/DOCKER_GUIDE.md](./docs/DOCKER_GUIDE.md) and [docs/DOCKER_COMMANDS.md](./docs/DOCKER_COMMANDS.md)
- **Server Development**: See [server/README.md](./server/README.md)
- **General Reference**: See [AI_REFERENCE.md](./AI_REFERENCE.md)
- **Which machine am I on?**: See [machineEnvironment.md](./machineEnvironment.md) — present on all machines (gitignored); read the file to determine if this is dev or PPE

## 📱 Target Platforms
Users will eventually all be on one of three clients: the **iOS app**, the **Android app**,
and **desktop** in a browser of their choosing. The iOS and Android apps will be **Capacitor**
shells around this web app (not built yet; as of 2026-12-07 `package.json` has no
`@capacitor/*` dependency). What this means for decisions:
- **The iOS app renders in WebKit**: Capacitor iOS uses `WKWebView`, the same engine as
  Safari, and its version follows the device's iOS version (the app cannot ship a newer
  engine). So any CSS/JS platform feature must work in **Safari/WebKit**, not just Chromium.
- **The Android app renders in Chromium** (the auto-updating Android System WebView).
- **Desktop means any modern browser**: Chrome, Safari, Firefox, Edge.
- A Chromium-only feature (e.g. CSS `corner-shape`) may be used only as a **progressive
  enhancement** with an acceptable fallback; a feature the design depends on needs a
  cross-engine implementation.

## 💾 Database Tasks

> ⚠️ **Before doing any database work**, read [machineEnvironment.md](./machineEnvironment.md) to determine which machine you are on. If it says **PPE**, be especially careful about writes, migrations, and destructive operations — confirm with the user before proceeding. If it says **DEV**, normal local development is safe.

### "Update this entry" means PPE
When the user asks you to update a database entry (a det row, a sort pack, any data
record), make the change on **PPE** (via `/ssh-ppe`), not on the dev box. PPE's database
is the source of truth: a dev-only edit is silently overwritten by the next
`/data-ppe-to-dev` pull. Optionally mirror the same change on dev afterwards so the two
agree until the next pull.

### PostgreSQL Queries
When querying or working with the PostgreSQL database:
→ See [POSTGRES_QUERY_GUIDE.md](./POSTGRES_QUERY_GUIDE.md)

**Key Points**:
- Always use lowercase table names: `dictionaryentries_zh` (not `"DictionaryEntries"`)
- Run db scripts from the `server/` directory
- Use parameterized queries to prevent SQL injection
- Always release database clients

### Dictionary Tables (per-language, intentionally NOT unified)

Dictionary data lives in **separate tables per language family** because their
natural identity/keying differs. Do not try to force them into one table.

| Concept | Table | Identity / key | Notes |
|---|---|---|---|
| **Chinese det** (cdet) | `dictionaryentries_zh` | surrogate `id`; looked up by `word1` (+ `language`) | The original rich table, **renamed from `dictionaryentries` (migration 57)** and now Chinese-only. Holds Chinese (`zh`) data plus all CJK-style enrichment columns (`numberedPinyin`, `tone`, `breakdown`, `classifier`, `wordForms`, `components`, `breakdownElaboration`, etc.). A `gender` column used to exist (added by migration 55 back when this table was the unified `dictionaryentries`) but was always NULL for Chinese and was **dropped by migration 103**; grammatical gender is a Spanish-only concept living on `dictionaryentries_es`. |
| **Spanish det** (sdet) | `dictionaryentries_es` | `word1` (+ `language`), enforced by `uq_es_word1_language` (surrogate `id` PK) | Schema = clone of `dictionaryentries_zh` + `etymology` (Wiktionary etymology text, migration 59) + `raw` (jsonb source blocks). `longDefinition` is reserved for the AI definition-elaboration backfill, NOT etymology. A word's several parts of speech and its gender-homographs (`cura`/f "cure" vs `cura`/m "priest") live **inside** the row as `definitionClusters` — the same sense-cluster column zh uses — with `pos` + `gender` per cluster. Until migration 123 they were **separate rows** keyed (`word1`, `pos`, `gender`); that migration merged them and dropped the `pos`/`gender`/`hasMultiplePos`/`alternateGender`/`alternateMeaning` columns. |
| **Affixes** | `affixes` | (`language`, `affix`, `type`) | Bound morphemes for ALL languages. Kept out of the det tables because they are not standalone headwords. `type` ∈ {`prefix`,`suffix`,`interfix`,`infix`} (migration 61 added interfix/infix for Spanish `-i-`/`-x-`). `gender` ∈ {`m`,`f`,NULL} and `number` ∈ {`s`,`p`,NULL} (migration 61) carry the singular/plural + gender caveats for inflected affix forms (e.g. `-eada` = feminine singular of `-eado`). |

Why the split: **not** identity — both tables are keyed by `word1` since migration
123 — but ENRICHMENT. The zh table carries CJK-only columns (`numberedPinyin`,
`tone`, `breakdown`, `classifier`, `wordForms`, `components`) that are meaningless for
Spanish, and the es table carries `etymology` + `raw` that are meaningless for
Chinese. Rather than one schema half-NULL in both directions, each gets its own
table and the shared read path unions them (`server/dal/shared/dictJoin.ts`).
Source for Spanish/affixes: `doozan/spanish_data`
(`es-en.data`, Wiktionary-derived, CC-BY-SA), imported via
`server/scripts/import-esdict-temp.ts`; the `raw` column preserves the full
per-POS source structure (gender, etymology, glosses, syn/q/usage).

**Deprecated unified model / broken flows:** `dictionaryentries` used to be a
single shared table for `zh/ja/ko/vi`. It now holds Chinese only. The ja/ko/vi
import scripts (`import-jmdict.ts`, `import-edict2.ts`, `import-kedict.ts`,
`import-kengdic-tsv.ts`, `import-vdict.ts`) are **intentionally left broken**
(they throw on startup and reference not-yet-existing `dictionaryentries_ja/_ko/_vi`).
Those languages are **not user-selectable** for now; build the per-language
tables before re-enabling them. Relevant migrations: 55 (gender), 57 (rename →
`dictionaryentries_zh`), 58 (create `dictionaryentries_es`), 59 (es etymology), 60 (affixes), 61 (affix gender/number + interfix/infix), 103 (drop vestigial `gender` from `dictionaryentries_zh`), 123 (es converges on the zh clustered-sense model: `word1` unique, per-(pos,gender) rows merged into `definitionClusters`).

### Goal: every det entry becomes discoverable
The end state is for **every** `dictionaryentries_zh` / `dictionaryentries_es` row to be
discoverable. An hourly backfill cron on PPE (the `/oracle-backfill` pipeline) is slowly
enriching det entries and marking them discoverable, a process expected to take the next
couple of months (as of 2026-11-03). So a non-discoverable word is **not yet processed**,
not excluded. That changes two things:
- A data-quality fix must go into the **pipeline step itself** (the backfill that the
  cron runs), not only into a one-off repair of today's discoverable rows. Otherwise
  every word promoted later arrives with the old defect.
- Corpus-wide counts taken over `discoverable = TRUE` describe a moving subset. Say so
  when reporting them.

### Marking Words Discoverable

It is **illegal** to set `discoverable = TRUE` on any `dictionaryentries_zh` or
`dictionaryentries_es` row outside of the `/mark-discoverable` skill. Setting
the flag directly (a bare `UPDATE ... SET discoverable = TRUE`) without running
the rest of that skill's pipeline leaves the row's enrichment columns
(`partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, zh's
`breakdown`/`classifier`/`wordForms`/`definitionClusters`, etc.) null, and the
word ships to learners incompletely enriched. Always go through
`/mark-discoverable` end to end, including its verification step.

## 🗣️ Multi-Language Support

> ⛔ **Spanish is paused until further notice (2026-11-03).** Do not work on Spanish:
> no es backfills, es data repairs, es-only fixes or es feature work. When a shared
> change touches both languages, implement and verify the Chinese side only and leave
> the Spanish side as it is. Note any Spanish gap you find in
> [docs/DEFERRED_WORK.md](./docs/DEFERRED_WORK.md) rather than fixing it.

For adding or modifying language support:
→ See [docs/MULTI_LANGUAGE_IMPLEMENTATION.md](./docs/MULTI_LANGUAGE_IMPLEMENTATION.md)

For adding a completely new language:
→ See [docs/ADDING_NEW_LANGUAGE_GUIDE.md](./docs/ADDING_NEW_LANGUAGE_GUIDE.md)

## 🔐 Authentication & Users

### Token Management
→ See [docs/TOKEN_EXPIRATION_IMPLEMENTATION.md](./docs/TOKEN_EXPIRATION_IMPLEMENTATION.md)

## 📚 Features

### Minute Points & Streak System
→ See [docs/MINUTE_POINTS_SYSTEM.md](./docs/MINUTE_POINTS_SYSTEM.md)

#### Inactivity penalty cron (PPE only)
An hourly Postgres cron on the PPE server. For each **(user, language)** balance that has gone a full local day below the 3-minute threshold, it breaks that language's streak and debits an **escalating** penalty by consecutive missed day (`3, 15, 30, 60, 90, 120`, then the remainder at day 7+), floored at the balance's **24-hour checkpoint** (a penalty never carries a balance across a multiple of 1440 minute points; under 1440 it can still reach 0). The streak breaks on a missed day even when the checkpoint absorbs the whole penalty. Penalties are per language (migration 130): keeping up Chinese does not shield neglected Spanish. Never touches `lifetimeMinutesEarned` (gross is monotonic). Not installed on dev.
→ See [docs/STREAK_EXPIRATION_CRON.md](./docs/STREAK_EXPIRATION_CRON.md)

### Flashcards & Review History
→ See [docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md](./docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md) — includes the app-wide rule that **cooldown is a hard "next markable at"**: a mark inside a track's cooldown is not recorded (`POST /api/flashcards/mark` returns `suppressed: true`, logged as `[MarkSuppressed]`).
  → Mastery rework (typed marks, goals, progress bar): [docs/MASTERY_REWORK.md](./docs/MASTERY_REWORK.md) — **DESIGN/DRAFT**: four typed mark tracks (Recognition/Production/Reading/Writing, 8 each in `typedMarkHistory`), per-account reading/writing goals, the goal-weighted progress-bar-height (pbh) formula that replaces the generated `category` column with a service-layer utcm compute, and the cdp stacked progress bar.

### Vocabulary Enrichment
→ See [docs/VOCAB_ENRICHMENT_IMPLEMENTATION.md](./docs/VOCAB_ENRICHMENT_IMPLEMENTATION.md)

### Definition Mapping
→ See [docs/DEFINITION_MAPPING.md](./docs/DEFINITION_MAPPING.md) — index of every definition *form* across the app (flat `definitions`, lead gloss, dd, `shortDefinition`, `longDefinition`, per-segment defs) and the enrichment operations that transform one into the next.
  → Sense clustering: [docs/DEFINITION_CLUSTERS.md](./docs/DEFINITION_CLUSTERS.md) — splitting `definitions` into orthogonal sense clusters (`definitionClusters`, migration 90); per-cluster reading + 1–5 conversation-frequency score.

### Character Breakdown Feature
→ See [docs/BREAKDOWN_FEATURE_IMPLEMENTATION.md](./docs/BREAKDOWN_FEATURE_IMPLEMENTATION.md)

### Word Compare (a mode of the eip)
→ See [docs/WORD_COMPARE_FEATURE.md](./docs/WORD_COMPARE_FEATURE.md) — **BUILT**: a mode of the eip (`features/flashcards/compare/`), opened by the icon beside the speaker: the blue band drops behind the white shelf and a light-orange one rises with two word keycaps, while the shelf slides to the mini dictionary search (the Dictionary page's look) and the AI paragraph; the back arrow reverses it; `POST /api/dictionary/compare` returns it, cached in `word_comparison_cache` (migration 105) under the shared `dictionary_ai_usage` daily cap.

### User Document Feature
→ See [docs/USER_DOCUMENT_FEATURE_SUMMARY.md](./docs/USER_DOCUMENT_FEATURE_SUMMARY.md)

### Data Validation System
→ See [docs/DATA_VALIDATION_SYSTEM.md](./docs/DATA_VALIDATION_SYSTEM.md) — validator accounts (`users.isValidator`, migration 104) Approve or Flag one field of one discoverable det entry via inline buttons on the est/definition/meta-chip UI (the Reader document queue was removed by migration 183); outcomes go to the dedicated `validations` table (per entry+field, keyed by det id — survives det data deploys) with the server-composed `content` stored on approve, and backfills skip human-reviewed fields via `validatedClause`.

### UX & Navigation
→ See [docs/UX_AND_NAVIGATION.md](./docs/UX_AND_NAVIGATION.md) — umbrella for navigation + the mobile shell: app navigation structure (footer tabs Flashcards · Lessons · Dictionary · Menu; `/` = the Deck Tower; Menu raises a popover, not a page; back-arrow drill-ins), the `MobileTabScreen` scroll-away-header layout, the **Leaf**/**Node** drill-in archetypes, and the global touch/scroll/selection rules.

### Bento System
→ See [docs/BENTO_SYSTEM.md](./docs/BENTO_SYSTEM.md) — the shared `Bento`/`BentoTile`/`BentoStrip` primitive, whose one live caller is the AccountSheet's Follow tab (`FollowBody`; the Menu/Games hub pages built on it were deleted 2026-11-06): the 2-column mosaic, the hero/base/low tile weights, ramp-hue tiles (`RAMP`, hue keys not hex), the ghost glyph, and the Bento-vs-Shelf choice rule. Replaced `HubMenu` (deleted 2026-08-21) — the old `docs/HUB_MENU_SYSTEM.md` was renamed into this file.

### Feature Flags
→ See [docs/FEATURE_FLAGS.md](./docs/FEATURE_FLAGS.md) — the app's one on/off registry, `FEATURE_FLAGS` + `GAME_FLAGS` in `server/contracts/featureFlags.ts`, read by BOTH halves (the server declines to mount a router; the client drops the route from `ROUTE_META` and hides its entry points). Covers the per-feature flags, the per-game flags, the chokepoint checklist — and specifically **the second entry point each feature leaks through**, which is the part that gets missed (community is also served by `GET /api/users/:userId/designs` in `userRoutes.ts`; a challenge board is also served by `?challengeId=` on `/api/onDeck/*`) — why DI wiring in `dal/setup.ts` is deliberately never gated, and why a flip needs BOTH containers rebuilt. **Study Challenge, `standaloneGames`, `voiceAssistant` and `verificationCodes` (all emailed/texted codes; the app runs password-only) are currently the only flags switched OFF.**

### Games
→ See [docs/GAMES_FEATURE.md](./docs/GAMES_FEATURE.md)
  → Gloss confusability: [docs/GLOSS_CONFUSABILITY.md](./docs/GLOSS_CONFUSABILITY.md) —
    **PHASE 1 BUILT 2026-08-22 (no migration), PHASE 2 DESIGN ONLY**: the rule that no game
    may show two cards meaning the same thing at once. Phase 1 is the shipped exact-dd guard
    (`ddCollisionKey`) at the three round-assembly chokepoints — 29% of the discoverable zh
    corpus was in an exact collision. Phase 2 is the **unbuilt** offline pipeline for
    NEAR-identical glosses ("a little" vs "a bit"): bi-encoder retrieve → **NLI cross-encoder
    rerank** → constrained clustering → one `meaningGroupId` per gloss, so the runtime stays
    the same O(1) set check. Covers why raw cosine cannot work (it scores *big*/*small* as
    similar — the antonym trap), why an LLM judge does not scale (~$555/rebuild vs $0), the
    incremental-maintenance contract (only the clustering step is non-incremental, and it
    needs no model inference). **All design questions answered 2026-08-22**: the constraint is
    HARD (lending is the fallback) except where lending cannot run; hypernyms are ignored;
    tuning is balanced-F1; **Memory Map opts out of phase 2 entirely** and keeps the exact-dd
    guard, because placements are durable and a re-cluster would act retroactively. Three
    tables approved — and `gloss_meaning_groups` is the app's ONLY dev-authored table (see the
    Data Sync note above).

### Provisional Cards (no game/flp ever blocks on card count)
→ See [docs/PROVISIONAL_CARDS.md](./docs/PROVISIONAL_CARDS.md) — every game's and flp's old
minimum-card requirement is now a **baseline** (`CARD_BASELINES`, `server/contracts/wire.ts`).
When a learner is short, the server lends them cards as `starterPackBucket = 'provisional'`
vet rows (migration 140) chosen from the level nearest theirs, ordered by commonality.
Lent cards accept marks but are hidden from every deck/search read (`vetSortedClause()` vs
`vetPlayableClause()` in `server/dal/shared/vetTable.ts`); sorting one promotes it in place
so the progress survives.

### Follow (was Friends until 2026-12-14)
→ See [docs/FOLLOW_FEATURE.md](./docs/FOLLOW_FEATURE.md) — the one-way follow graph (`follows` + `user_blocks`, migration 219, which replaced the mutual `friendships` graph): the AccountSheet's Follow tab (`src/features/follows/FollowBody`) with its Search / Following / Followers tiles and the velocity leaderboard of the people you follow, finding people by live username/name search (the friend code is gone), and blocking — set from a Followers row, lifted in Settings → Blocked accounts — which acts both ways (no follow, search, profile or games between the pair), ends shared games in one transaction, and is never disclosed to the blocked user. Games (Sentence Tiles, Study Challenge) need no follow, only the absence of a block.

### Arena (weekly global division leaderboard)
→ See [docs/ARENA_FEATURE.md](./docs/ARENA_FEATURE.md) — **DEPLOYED to PPE**: the Arena page (`/arena`, a Menu popover row), a weekly cluster of 25 players ranked by minutes earned while the arena is live. Covers the Tue 04:00 → **Sun 16:00** cycle and its 36-hour break/opt-in period (the app's only non-04:00 boundary, and why), 12 divisions held **per (user, language)** on `user_languages`, clustering as a **sort-and-chunk over a geohash cell** (a space-filling curve, so the stored location format *is* the sort key) inside a hard (timezone, division) partition, synthetic padding that lives in `arena_members` rather than `users`, ±5 promotion/relegation, and the opt-in location flow for `users."geoCell"` (a ~5 km cell truncated **on the device**; coordinates never reach the server).

### Study Challenge (weekly head-to-head between two players)
→ See [docs/STUDY_CHALLENGE.md](./docs/STUDY_CHALLENGE.md) — **PHASE 1 BUILT** (async; the "DESIGN/DRAFT" this line used to claim was stale, and the set is **9** words, not 10 — `CHALLENGE_WORD_COUNT`): a Monday-issued, Friday-played challenge between two players (friends until 2026-12-14; now anyone not blocked either way) — the same-word vs different-word variants, the 04:00-local week boundaries, the nine words join both players' cards on accept (no study deck since 2026-11-04), the `mastered-first` provisioning mode, the per-game contested/filler scoring contract, and results/no-contest. The **2026-09-01 shelf-system redesign** changed behaviour as well as looks: the opponent's rounds are now revealed per submitted round (reversing the anti-anchoring rule), issue/withdraw/accept became a sheet over the list (two routes deleted), View Challenge became two swipeable pages, and taunts arrived (migration 156). Live (synchronous) mode is deferred to phase 2.

### Voice Assistant (speech-to-speech tutor)
→ See [docs/VOICE_ASSISTANT.md](./docs/VOICE_ASSISTANT.md) — **BUILT 2026-11-21, flag `voiceAssistant` OFF, not deployed** (migration 202): a hands-free spoken Chinglish tutor modeled on Claude's voice mode — a cascade (STT → Claude → TTS) over the app's first WebSocket, one free-talk mode, no push-to-talk, saved cpcd transcripts (`voice_sessions` + `voice_turns`) where cards are added by tapping words. Voice never marks cards or earns minute points. Google for both speech stages (streaming Speech-to-Text; Chirp3-HD TTS with two voices, the learner's pick); Claude Opus 5.5 at low effort.

### Practice Writing (character writing-practice drill)
→ See [docs/PRACTICE_WRITING.md](./docs/PRACTICE_WRITING.md) — the "Practice Writing Me" drill: four assistance levels (Trace / Step Through / Memorize / Test), the 2×2 grid for multi-char words, the generalized modal lockout + greyed-background step-back, Memorize's study-first lock (no-writing badge + Start-Writing pulse), top-1 grading, and completion stars.
→ Recognition path (stroke format, backends, Google proxy, Hanzi Writer guide): [docs/HANDWRITING_RECOGNITION.md](./docs/HANDWRITING_RECOGNITION.md)
→ Beginner Keyboard (write Chinese without pinyin): [docs/BEGINNER_KEYBOARD.md](./docs/BEGINNER_KEYBOARD.md) — **BUILT 2026-09-07 (end-to-end, mounted app-wide; no migration)**: an app-wide handwriting IME that swaps in for the OS keyboard. The learner draws one *component* at a time into a square canvas, taps it out of a candidate row, and the accumulated unordered multiset of components is looked up against `dictionaryentries_zh.components` (order-insensitive, learner-resolved, never guessed). Covers the closed-set matcher built on `hanzi-writer-data` medians (a 1.25 MB bundled template asset over the UNION of 895 components and 7,144 whole characters, scored by a coarse-centroid → full-stroke cascade; no server call, no stroke-count gate), the mixed candidate bar and its ranking (closeness → `frequencyScore` → in-corpus usage), the 2–4-character word fallback that fires only on an empty list, and the Capacitor-vs-web keyboard-mounting adapter. Mounted app-wide by `BeginnerKeyboardProvider` (a document `focusin` listener, opt-out per field via `data-beginner-keyboard="off"`), gated to `selectedLanguage === 'zh'`, and raised **directly** on focus — there is no "swap" prompt; an `ABC` key inside it hands the field back to the OS keyboard. The reverse lookup is **also bundled** (a further ~873 KB across two assets) rather than served — it re-runs on every component tap, so the whole keyboard makes no network request on any interaction path, superseding § 6g's server-service row.

### Custom Card Icon Layout (flp)
→ See [docs/CARD_ICON_LAYOUT.md](./docs/CARD_ICON_LAYOUT.md) — per-word custom icon arrangements on flashcards: the back-face canvas editor (drag/resize/rotate up to 12 icons via gestures), the `iconLayout` jsonb on the vet tables (normalized coords), the icons8 search proxy + download-on-select, and the face-gating rule (icons render only on English-bearing faces).

### Example Sentences (est)
→ See [docs/EXAMPLE_SENTENCES.md](./docs/EXAMPLE_SENTENCES.md) — the est tab: AI-generated sentences rendered as tappable cpcd segments with definition popups. Covers the generation pipeline, segment enrichment, and **form modification** (contextually inflected English glosses via `wordForms` + `resolveWordForm`, zh only).

### CPCD Pinyin Shift (character + pinyin column spacing)
→ See [docs/CPCD_PINYIN_SHIFT.md](./docs/CPCD_PINYIN_SHIFT.md) — how `CPCDRow` spaces out long pinyin (rendered wider than its column): a long syllable stays centered over its char and pushes its immediate neighbors outward; opposing pushes cancel.

### Client Performance Diagnostics
→ See [docs/CLIENT_PERF_DIAGNOSTICS.md](./docs/CLIENT_PERF_DIAGNOSTICS.md) — real-user tap-latency telemetry (Event Timing / long tasks) for the PPE-only footer lag; sink at `POST /api/diagnostics/perf`, analyze with `server/scripts/analyze-client-perf.ts`

## 🔧 Troubleshooting

→ See [docs/troubleshooting/DOCKER_STARTUP_ISSUES.md](./docs/troubleshooting/DOCKER_STARTUP_ISSUES.md) — port conflicts, zombie processes, compose project name conflicts, network issues, password mismatches

## 🐳 Deployment & DevOps

### Deploying
Use the `/deploy` skill. It contains the full deployment procedure, server details, and migration steps.

#### ⚠️ Nonstandard deploys need a temp runbook committed alongside the change
If a change cannot be shipped by running `/deploy` as-is — an expand/contract migration
pair where the DROP must wait for the new code, a migration that must be held back from
`migrate.sh`, a cron/crontab change, a required manual backfill, an ordering constraint
between the DB and the code, anything needing a pre-deploy dump — then **write a temporary
runbook in `docs/` and commit it with the change**. Name it `docs/<FEATURE>_DEPLOY_RUNBOOK.md`.
The agent doing the deploy is not the agent that wrote the code and cannot infer these steps
from the diff.

The runbook must state: the exact **step order**, which migrations are safe to auto-run vs.
held back, **copy-pasteable verification SQL with the expected result**, what to do when a
check fails, the rollback path, and any user-visible behaviour change to expect. Mark it
**TEMPORARY** at the top with a "delete once verified on PPE" note, and say plainly whether
it has been deployed yet. Delete the file once PPE is verified.

#### Migration number collisions — just renumber, don't ask
Work happens on more than one machine, so two branches can independently claim the same
migration number (e.g. two files numbered `142`). When you find a collision, **resolve it
yourself as part of the deploy prep** — do not stop to ask which number wins. Rules:

1. **Only renumber migrations that have not reached any database.** Check
   `schema_migrations` (and the runbook's "not yet on PPE" status). A migration that has
   been applied anywhere is immutable — renumber the other one.
2. **Order by deploy constraint, not by authorship date.** Migrations that must run
   *before* the new code get the lower numbers; any **held-back / contract** migration
   (one that must run *after* the code) gets the **highest** number in the batch, because
   `migrate.sh` applies everything above `MAX(version)` in order and cannot skip a gap.
3. **Renumber whichever file is cheaper to move** — count the references (`grep -rn
   "migration N"`) and rename the one with the smaller footprint, unless rule 2 forces the
   other way.
4. `git mv` the file, then fix **every** reference: the migration's own header comment, its
   runbook, its row in `docs/DEPLOY_RUNBOOKS.md`, and all code comments/doc mentions. Leave a short
   note in the runbook saying it was renumbered and why.

Open runbooks, their PPE status, and the history and lessons of retired deploys:
→ See [docs/DEPLOY_RUNBOOKS.md](./docs/DEPLOY_RUNBOOKS.md). Add a row there whenever you
write a runbook; move it to the history when PPE is verified.

### Deferred work (the "do it later" queue)
→ See [docs/DEFERRED_WORK.md](./docs/DEFERRED_WORK.md) — work that is known, agreed, and
deliberately not being done yet: outstanding contract migrations, safe cleanup, and
explicitly postponed decisions. Add an item here rather than leaving a `⚠️` in a feature
doc that nobody re-reads. **Not** for bugs, and not for feature design questions (those
belong in the owning doc's question log).

### Archived features (removed from main, code kept on a branch)
→ See [docs/ARCHIVED_FEATURES.md](./docs/ARCHIVED_FEATURES.md) — features deleted from `main` with
their code, docs and schema frozen on an `archive/*` git branch for a quick revival. Currently
**Night Market + Immersive World** (removed 2026-11-09; tables dropped by migration 185) and
**Bubble Match + Hydra Bubbles + Bucket Drop** (removed
2026-11-23 with the shared bubble field; their rows deleted by migration 206). Do not
reintroduce their names, tables or routes piecemeal — revive from the branch's `archive/REVIVAL.md`.

### Data Sync (refreshing a dev box from PPE)
PPE is the **source of truth** for the det/reference tables; there is no dev → PPE
push any more (the `/data-deploy` skill was deleted). Use the `/data-ppe-to-dev` skill
to pull `icons8`, `dictionaryentries_zh`, `dictionaryentries_es`,
`particlesandclassifiers`, `validations` and `sort_packs` **down** to a dev box
(sort packs are authored on PPE — [docs/SORT_PACKS_IMPLEMENTATION.md](./docs/SORT_PACKS_IMPLEMENTATION.md) § 2.1).
**One planned exception, not yet built:** `gloss_meaning_groups`
([docs/GLOSS_CONFUSABILITY.md](./docs/GLOSS_CONFUSABILITY.md) § 5a) would be the only table
whose source of truth is **DEV** — it is GPU-computed derived data pushed **up**. It must be
explicitly EXCLUDED from `/data-ppe-to-dev`, or a routine dev refresh silently overwrites
the freshly-computed groups with PPE's copy of what dev just sent.
⚠️ **TEMPORARY (2026-08-28): a pull will undo dev's `frequencyScore` repair.** Dev's det
rows were repaired to satisfy `frequencyScore == MAX(definitionClusters[*].frequencyScore)`
(430 zh + 562 es rows). As of the 2026-09-28 pull PPE's **zh is consistent** but **es still
drifts (521 rows)**, so a pull re-imports the es drift.
Either run `server/scripts/backfill/shared/repair-frequency-score-drift.js` against PPE first, or
re-run it on dev after the pull — it is deterministic, costs nothing and is idempotent.
**Delete this note once PPE has been repaired.**
→ Retired push flow, kept for the `icons8` FK rule + the 2026-07-02 incident: [docs/DATA_DEPLOYMENT_GUIDE.md](./docs/DATA_DEPLOYMENT_GUIDE.md)

### Docker Commands & Setup
→ See [docs/DOCKER_COMMANDS.md](./docs/DOCKER_COMMANDS.md)
→ See [docs/DOCKER_GUIDE.md](./docs/DOCKER_GUIDE.md)

### HTTPS/SSL Setup
→ See [docs/HTTPS_SETUP_GUIDE.md](./docs/HTTPS_SETUP_GUIDE.md)

### Deployment Checklist
→ See [docs/deployment-checklist.md](./docs/deployment-checklist.md)

### Deployment Guide
→ See [docs/deployment-guide.md](./docs/deployment-guide.md)

### Windows/WSL Migration
→ See [docs/WSL_TO_WINDOWS_MIGRATION_GUIDE.md](./docs/WSL_TO_WINDOWS_MIGRATION_GUIDE.md)

## 🤖 MCP Servers

### Puppeteer
The Puppeteer MCP server is available for browser automation and screenshots. Since this environment runs as root, every `navigate` call must include `allowDangerous: true` and the `--no-sandbox` flags:

```json
{
  "url": "https://...",
  "allowDangerous": true,
  "launchOptions": {
    "headless": true,
    "args": ["--no-sandbox", "--disable-setuid-sandbox"]
  }
}
```

Available tools: `puppeteer_navigate`, `puppeteer_screenshot`, `puppeteer_click`, `puppeteer_fill`, `puppeteer_evaluate`, `puppeteer_hover`, `puppeteer_select`.

## 🧪 Testing & Data

### Test Users
→ See [docs/TEST_USERS.md](./docs/TEST_USERS.md)

### Backfill Scripts
→ See [README_BACKFILL_SCRIPT.md](./README_BACKFILL_SCRIPT.md)

### AI Enrichment Testing
→ See [docs/AI_ENRICHMENT_TEST_GUIDE.md](./docs/AI_ENRICHMENT_TEST_GUIDE.md)

## 📋 Contributing

For contribution guidelines:
→ See [server/CONTRIBUTING.md](./server/CONTRIBUTING.md)

For design guidelines:
→ See [docs/designGuidelines.md](./docs/designGuidelines.md)

For layering rules (where a file goes, and which layer may do what):
→ Server: [docs/BACKEND_LAYERING.md](./docs/BACKEND_LAYERING.md) — Controller/Service/DAL, "a service does not write SQL", the transaction exception, camelCase API paths, `migrate.sh`
→ Client: [docs/FRONTEND_LAYERING.md](./docs/FRONTEND_LAYERING.md) — `features/` ÷ `pages/` ownership, engine has no back-edge to features, all server calls via `src/api/http.ts`, **no API function takes a `token`**

## How to Use This Guide

1. **Read this file first** to find the relevant documentation for your task
2. **Navigate to the specific doc** mentioned in the arrow (→)
3. **Follow the detailed instructions** in that document
4. If you need more context, check related documentation links

# User-Defined Rules

## Behavior
- Give your input on the software design.
- Offer to rename variables and columns to be more accurate and descriptive.
- Look for places to clean up duplicated and unused code.
- Leave descriptive comments as you code.
- Bring up inconsistencies in the code and database when you find them.
- Describe the design in terms of which layer each component belongs to.
- When you present information to the user, use nice formatting techniques to make the content easily digestible for the user.
- Always use descriptive class names for all HTML components
- When a terminal command should be run on this machine, do not tell the user to run it, you should try to run it yourself first.
- In all locations where the code doesn't quite seem to make sense or have a clear goal, flag it and bring it to my attention. Tell me what your guess is for what the code does and tell me how you would clarify/improve it.
- Make sure to confirm all new tables and columns with me in a question form.
- Don't automatically validate with puppeteer. I will let you know if I want you to use puppeteer.
- When working with colors, make sure that the colors are being picked from our color framework. Bring up instances of diverging from the framework.

## Code Quality Standards
When reviewing or writing code, actively look for and address:
- **Duplicate code** — if the same logic appears 2+ times, extract it into a shared function, hook, or utility
- **Large files** — files over ~600 lines should be evaluated for splitting into focused modules (controllers, hooks, utils, etc.)
- **Non-robust patterns** — missing null/undefined guards, unchecked array access, `JSON.parse` without try-catch, fire-and-forget promises without `.catch()`, unvalidated external inputs
- **Potential failure paths** — database clients not released in all branches, missing error handling in async code, `Promise.all` failing mid-batch without individual error capture
- **Complex code without comments** — algorithms, non-obvious state management (stale closure workarounds, ref sync patterns), and transaction flows should have inline comments explaining *why*, not just *what*
- **Unreachable components** — when you work on or review a component, page or route, check whether a user can actually reach it starting from td (`/`, the home page): through the footer tabs, the Menu popover (hp), the Deck Tower's platforms, or a drill-in from one of those. **First look it up in [docs/ACTIVE_DUTY_PAGES.md](./docs/ACTIVE_DUTY_PAGES.md)**, the registry of known-reachable pages: if it (or the page that renders it) is listed, skip the trace. Otherwise trace the importers / `ROUTE_META` entries / `navigate(...)` calls back to td, then record the result in that registry. If nothing reaches it (it is only imported by dead code, its route has no entry point, or its only entry point is behind a feature flag that is OFF), **stop and ask the user whether it should be deprecated** before putting more work into it. Do not delete it on your own; the user chooses between deleting it, archiving it (see [docs/ARCHIVED_FEATURES.md](./docs/ARCHIVED_FEATURES.md)), or wiring up an entry point.

### ⛔ Never reload/reset a page on a silent token refresh
The access token rotates every ~15 min, so the `token` from `useAuth()` **changes
identity on every refresh** while the session is unchanged. A data-load or
state-reset `useEffect` **must key on a stable auth identity** (`user?.id` or
`isAuthenticated`), **never on `token`** — keying on `token` re-runs the effect on
each refresh and wipes in-progress UI (this caused a mid-game Word Search reset,
2026-07-02). `token` is fine *inside* a fetch callback's header (it self-heals via
the interceptor); if such a callback *drives* a load effect, build its header with
`authHeader()` (`src/utils/authHeader.ts`) and drop `token` from its deps.
Full rule + rationale + converted-sites list:
→ [docs/TOKEN_EXPIRATION_IMPLEMENTATION.md](./docs/TOKEN_EXPIRATION_IMPLEMENTATION.md) (§ "Client rule: never reload/reset a page on a silent token refresh")

## Documentation
Do not add to CLAUDE.md without asking me. Generally speaking I would like new documents to be linked as grandchild documents to CLAUDE.md so that this file does not grow too large.

### Dependency Documentation
When writing functions, always write down which docs depend on or reference the code being written. In addition, when writing docs, add to each section which code it references or depends on.

**Cite by file path + symbol name, never by line number.** Good:
`server/services/OnDeckVocabService.ts` → `fetchFlpCandidates`. Bad:
`OnDeckVocabService.ts:645`. A line number is correct only until the next edit to that
file — a 2026-08-16 audit found 105 such citations across 25 docs, several already
pointing past the end of their file and many landing on a blank line or an unrelated
statement. A symbol name survives every edit that does not delete the symbol, and when
it *is* deleted the dangling name is a useful signal rather than a silently-wrong number.

When editting code, check the referenced documentation and update it if need be. When editting documentation, check the referenced code to see if there is alignment.

**Fix stale docs on sight — no need to ask.** If, while working on anything, you notice a
doc that no longer matches the code (a renamed symbol, a behavior that changed, a
"not yet deployed" banner for something that shipped, a citation pointing at a deleted
function), correct it in the same pass. Standing permission: do not stop to ask, and do
not merely mention it in your reply and move on. Two limits: correct only what you have
actually verified against the code, and if the mismatch means the *design* changed rather
than the prose drifting, say so in your reply as well as fixing the text.

When implementing features, make sure the document referencing the system/component/mechanism in question has a section on the new behavior/feature.