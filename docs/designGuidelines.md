# Design Guidelines for Vocabulary Entry Manager

## Application Purpose

This service (internally referred to as cow) is a web application to help non-mandarin speakers learn mandarin. It will provide tools and games to engage users. 

## Design Goals
- The UX should be high quality.
- The UI should be engaging.
- The UI should be easy to comprehend.
- The UI should use "Material UI" where applicable
- Use Typescript and use strong typing as much as possible while avoiding errors.
- Lightly comment the code to explain to me how complicated parts of the code work.

## Visual style direction
The app is moving from the bento look to the Deck Tower's tower style. Before styling a
surface, read [TOWER_STYLE_SHIFT.md](./TOWER_STYLE_SHIFT.md) to see which style it belongs to.

## G2 corners (every rounded corner in the app)

Every rounded corner is a **G2 (curvature-continuous) corner**: a quarter superellipse
`|x|ⁿ + |y|ⁿ = 1` (n = 2^K, K = `CORNER_SUPERELLIPSE_K` = 1.5, so n ≈ 2.83) instead of a
quarter circle. K was first CSS's `squircle` (2) and softened to 1.5 the same day because
the squircle read too sharp (owner, 2026-12-07); lower K = rounder at the same radius. A circular corner meets its straight edge with a curvature jump (G1), which
reads as a faint pinch; the superellipse's curvature falls to 0 at both ends, so the corner
grows out of the edge. It fits the same r × r box as the circle (no layout moves) but is
fuller, so the same radius reads a little tighter. Pills are included (their ends become
G2); only **true circles/ellipses** stay round, because they have no straight edge.

One module owns the curve: `src/theme/corners.ts`. Three renderers draw the same curve:

| Renderer | How | Engines |
|---|---|---|
| HTML boxes (`border-radius`) | `src/index.css`'s global `corner-shape: superellipse(var(--corner-superellipse-k))` rule, behind `@supports`; `--corner-superellipse-k` mirrors `CORNER_SUPERELLIPSE_K` | **Chromium only** (Android app, desktop Chrome/Edge). WebKit (iOS app, Safari) and Firefox keep circular corners until they ship `corner-shape` |
| SVG shapes | `g2RoundedRectPath` / `g2CornerPoints` paths instead of `<rect rx>` / `A` arcs: `MiniCardSvg`, the sort-bin caption + number box (`SortBins`, `SortBinPrint`), `HoldProgressRing`, the mastery bar outline (`TowerMasteryPanel` → `BarOutline`), the pawn's scarf (`PawnIdleProps`), the key balloon (`balloonLayout.ts`) | every engine |
| The iso world | `iso/geometry.ts` → `roundedRectWorld` (every platform, card, shadow, decal) | every engine |

Rules:
- **Write `border-radius` as usual**; the global rule makes it G2. Nothing to opt in to.
- **A true circle opts out**: spread `ROUND_CORNERS` (`{ cornerShape: "round" }`) into its
  `style`/`sx` — avatars, dots, round icon buttons, the voice orb, `50%` anything, and a
  `999px` radius on a square box. MUI's circular parts (`.MuiIconButton-root`, the touch
  ripple, `.MuiCircularProgress-root`) are opted out in `index.css`. The SVG and iso
  renderers keep a shape round automatically when its radius leaves no straight edge
  (`cornerExponentFor`).
- **SVG that traces or stands in for an HTML box** uses `HTML_CORNER_EXPONENT` (G2 where
  `corner-shape` is supported, circular where not), so an iPhone never shows a G2 outline
  round a round box. Pure SVG art (the iso world, the bin bubble and number box, the
  balloon's head) always uses the G2 corner.
- A dash pattern fitted to a rounded outline measures it with `g2RoundedRectPerimeter`
  (a superellipse corner is longer than πr/2).
- **Known gaps** (docs/DEFERRED_WORK.md): HTML corners on WebKit/Firefox, and the
  `clip-path: inset(… round r)` sites, whose round clip still cuts a circular corner.

## Buttons & raised objects

### The rounded edge (the standard for anything rectangular and raised)

Every rectangular object that stands up off its surface — a keycap, a plate button, a card,
a slab, an iso solid — draws a hairline ROUNDED edge where its face meets its wall, instead
of a hard corner:

- a **0.5px fillet** on the wall side, half-way between the face and wall colours;
- a **1px rim light** just inside the face's lit edge, the face mixed 45% toward white.

One module owns the numbers and colours: `src/theme/roundedEdge.ts`. Pick the form by the
object's wall:

| Wall | Helpers | Rim light on | Users |
|---|---|---|---|
| Diagonal, outset (the tower style's (1, 1) extrusion) | `roundedEdgeFillet`, `roundedEdgeRimLight` | top + left edges | filter keys (`FilterKeycaps` → `keyShadow`; td's cards page), card-stock mini cards (`components/miniCardStock.ts`), the footer slab (`MobileFooter` → `slabLipShadow`), Sentence Tiles tiles (`sentenceTilesStyles.ts` → `tileStockShadow`; `roundedEdgeRimLight(face, 1)` puts the rim light inside a 1px inset outline ring) |
| Diagonal, inset (a key set into a slab) | `roundedEdgeInsetFillet`, `roundedEdgeRimLight` | top + left edges | none since 2026-11-10 (the footer's active tab, its one user, became a flat sliding selector) |
| Straight lip (`0 Npx 0 wall`, the wall head-on) | `roundedEdgeFilletDown`, `roundedEdgeRimLightTop` | top edge | flp plate buttons + game-break plates (`towerPlate.ts`), the game-break token (`GameBreakCard`), eip Add key + headword tile, acp keycaps, Dictionary keycaps, every beginner-keyboard key (`keycapStyle.ts` → `keycapShadow`) and its SVG key-press balloon (`KeyPreview.tsx`, `rimLightColor` only: it is always pressed down, so it has no lip or fillet; docs/BEGINNER_KEYBOARD.md § 6z-17), Match Speed cards |
| Iso solid (SVG) | `IsoSolid` `roundedEdge={palette.edgeLight}` | the top's back edge | IsoCard, IsoPaperStack, raised IsoFloorLabel, IsoLever base, acp bins' top layers — [ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) § "The rounded edge" |

Rules:
- List the fillet before the wall (the diagonal INSET form lists it after its wall steps instead, so they cover all but its last 0.5px); omit it when the wall is 0 (a key held flush keeps only
  its rim light).
- A key with an inset outline ring lists the ring FIRST and passes `insideRingPx` (the
  ring's width) to `roundedEdgeRimLightTop`, so the highlight sits just inside the outline.
- **Outlined-key exception (fillet only):** a straight-lip key with an inset outline ring may
  drop the fillet and keep just the rim light. The ring sits between the face and the
  fillet, so the fillet's face→wall blend shows as a pale seam directly under the outline
  on a 2×/3× screen. Users: the eip Add key (`EipAddKey.tsx`) and the Reader's More Info key
  (`ReaderMoreInfoKey.tsx`), 2026-11-17 (since 2026-11-27 a half keycap, which draws no rounded edge at all).
- **Exceptions:** the half keycap (§ "The half keycap" — its rim light read as a side on a
  2px lip, owner 2026-11-27); td's menu row keys (`TowerMenuRow` — flat 2D keys with no side,
  standing on a hard ink base shadow, owner 2026-12-07); the MonthlyCalendar board (`MonthlyCalendar` → `BoardWall` — a white face on a grey diagonal wall, where a white rim light would not show); an object whose edge is already a bevel (`IsoPlatform`'s light rim) and a solid whose top is hidden under another (a card stack's body, a bin's
  under-layers). Clouds are not rectangular.
- Colours come from the caller's face + wall pair, so nothing leaves the colour framework;
  the HTML forms use CSS `color-mix`, so CSS variables (the Tier 2 night slate) work.

### The half keycap (a 2px-lip raised key for dense control rows)

Code: `src/theme/halfKeycap.ts` → `halfKeycapSx`, `HALF_KEYCAP_LIP_PX`, `HALF_KEYCAP_RADIUS_PX`;
the Reader's wrapper `src/reading/readerStyles.ts` → `readerKeySx`.

The app's raised keys stand on 3–5px lips (beginner keyboard 3, Dictionary 4, eip Add 5). The
**half keycap** is the shallow member of that family, for rows of small controls where a full
lip would be heavy: introduced 2026-11-27 for the Reader, where it is now every button.

| Part | Value |
|---|---|
| Lip | **2px** solid, the caller's lip colour (`HALF_KEYCAP_LIP_PX`) |
| Shape | rounded rectangle, **10px** corner (`HALF_KEYCAP_RADIUS_PX`); a caller may pass `radiusPx` to match a neighbour (the Reader's rdb keys keep the Add key's 12 / 11px) |
| Edge | 1px outline as an inset ring only — **no rim light, no fillet** (an exception to the rounded edge: on a 2px lip the rim light's pale top line read as a side of the key, owner 2026-11-27) |
| Press | `keycapPressSx` — snaps down 2px onto the lip, no easing |
| Latched (ON) | **two states only**: OFF raised, ON fully down — flush, ring only, no lip (`halfKeycapSx` `latched`; owner 2026-11-27). Used for on/off keys instead of a fade. ⚠️ An MUI `Button` key needs the guard in `halfKeycapSx`: the theme's `disableElevation` sets `box-shadow: none` on `:hover` / focus-visible / disabled, which wiped the ring and lip — and touch keeps `:hover` on the last-tapped key, so a tapped key looked edgeless until the next tap elsewhere |
| Colours | the caller's face / lip / outline. Neutral: a surface on its edge (Tier 2 `surface` / `surfaceEdge`). Hued: the RAMP **mid** face on the **mark** lip (the beginner keyboard's `hueKeySx` pairing) with ink text |

The lip paints outside the key's box: an `overflow` or `clip-path` container needs 2px of room
below (the Reader's search bar extends its clip by `-HALF_KEYCAP_LIP_PX` for this).

Users: every Reader control (docs/USER_DOCUMENT_FEATURE_SUMMARY.md § Look → Keys), so also the
cyoa story toolbar that shares them; `EipAddKey thickness="half"` (the Reader's rdb only); the
`/reader` home's Documents / Journal keys (14px corner) and its document keys — whole grid cards
and list rows as hued half keycaps (`features/reader/readerDocumentKey.ts`, 16px corner). A
half keycap can be card-sized: the lip stays 2px whatever the face's size. Outside the Reader:
the writing flp card's tool-row keys (`WritingCardKey`: Clear, Undo, assist; neutral white on grey), Study Group
chat's gold Send key, and Memory Map's latching **1–4 length keys** in its prompt's controls row
(`games/memory-map/MemoryMapLengthFilter.tsx` — white on grey off, blue mid latched on).

### Notification badges

Every notification is ONE mark: `src/components/NotificationBadge.tsx` (face in
`notificationBadgeFace.ts` → `notificationBadgeFaceSx`): `COLORS.notificationRed` (outside the
ramp on purpose), white bold 10px digits, a 2px white ring, a **20px circle — always a circle, never a pill**
(user, 2026-12-22) — the face spreads `ROUND_CORNERS` (`src/theme/corners.ts`), because without it
the app-wide `corner-shape: superellipse` rule (`src/index.css`) draws the 50% radius as a squircle in
Chromium; counts above 99 read "99+" at 7px so they fit. Rules (user, 2026-12-22):
* **Always a number.** There is no plain dot. A surface with nothing to count shows 1.
* **A parent shows the sum of its children.** The td menu toggle sums its keys; td's avatar
  sums the AccountSheet's tabs; the Follow tab sums its tiles.
* On a segmented tab the label stays centred and the badge hangs off its right side, out of flow
  (`SheetSegmentedTabs` → `LabelAnchor`).
* A BentoTile's `pinTone="alert"` pin renders the same face (CardShell).
Users: TowerMenuRow, TowerMenuToggle, HeaderAvatarButton, SheetSegmentedTabs (`badge`),
FollowActionTiles (tile pin).

## Constructs
You can understand the different constructs of this project by inspecting the tables in the Database Schema section below.

## Current Features
- User authentication system (login/register/logout)
- User profile management with password change functionality
- Dictionary interface for users to look up and explore vocabulary entries
- Personal vocabulary entry management (view, add, edit, delete)
- **Flashcards study mode** for vocabulary practice
- **CSV card import functionality** - Bulk import vocabulary entries from CSV files
- **Work Points Calendar System** - Daily activity tracking with penalties and rewards
  - Real-time minute points accumulation during study sessions
  - Daily penalty system for missed activity (10 points per day)
  - Streak tracking with visual calendar display
  - Monthly calendar showing points earned (+15) or penalties applied (-10)
  - Automatic daily boundary sync and penalty calculation
- Reader interface for text analysis
- Responsive design with consistent navigation
- Protected routes requiring authentication

## Technology Stack

### Frontend
- **Framework**: React 19.1.0
- **UI Library**: Material UI 7.1.1
- **Build Tool**: Vite 6.3.5
- **Language**: TypeScript 5.8.3

### Backend
- **Framework**: Express.js 5.1.0
- **Language**: TypeScript
- **Database**: PostgreSQL 15
- **Authentication**: JWT (JSON Web Tokens)

### Development Tools
- **Linting**: ESLint 9.25.0
- **Package Manager**: npm

### Frontend Structure

```
src/
├── App.tsx              # Main application component
├── constants.ts         # Application-wide constants
├── DataForm.tsx         # Form for adding new entries
├── Message.tsx          # Message display component
├── main.tsx            # Application entry point
└── assets/             # Static assets
```

### Backend Structure

```
server/
├── models/              # Data models
│   ├── userModel.ts     # User model functions
│   └── vocabEntryModel.ts # Vocabulary entry model functions
├── types/               # TypeScript type definitions
│   └── index.ts         # Shared type definitions
├── tests/               # Test scripts and SQL queries
│   ├── test-login.js    # Login test script
│   ├── test-change-password.js # Change password test script
│   └── README.md        # Documentation for tests
├── CONTRIBUTING.md      # Contributing guidelines
├── db.ts                # Database connection setup
├── db-config.ts         # Database configuration
└── server.ts            # App bootstrap (routes live in server/routes/*)
```

## Contributing

Please refer to the `server/CONTRIBUTING.md` file for guidelines on contributing to this project, including:
- Where to place test scripts and SQL queries
- Code style guidelines
- How to run tests

## Database Schema

### Overview

PostgreSQL 15 database with Node.js/Express backend, managed via Docker Compose.

### Connection Details

- **Database Type**: PostgreSQL 15
- **Authentication Method**: Standard PostgreSQL user/password authentication
- **Environment Variables Required**: found in .env file

### Tables

> ⚠️ **Verify before trusting.** These tables drift. `\d <table>` in the local Postgres
> container is the source of truth:
> `docker exec cow-postgres psql -U cow_user -d cow_db -c '\d users'`.

#### Users

| Column Name | Data Type | Nullable | Default | Description |
| --- | --- | --- | --- | --- |
| id | uuid | NO | `uuid_generate_v4()` | Unique identifier for each user |
| email | varchar(255) | YES | — | Lowercase (CHECK), UNIQUE; null for a phone-only account (migration 188). Private: never sent about another user |
| name | varchar(100) | YES | — | Optional display name (migration 188) |
| username | text | NO | backfilled | Public handle, UNIQUE, `^[a-z][a-z0-9_]{2,19}$`, changeable (migration 188) |
| phone | text | YES | — | E.164, UNIQUE where set (migration 188). Private |
| emailVerifiedAt / phoneVerifiedAt | timestamptz | YES | — | When the channel was verified (migration 188) |
| password | varchar(255) | YES | — | bcrypt hash; null for a phone-only account (CHECK: only with an email) |
| selectedLanguage | varchar(10) | YES | `'zh'` | The learner's active language |
| lastMinutePointIncrement | timestamp | YES | — | Rate-limit anchor for minute-point increments |
| createdAt | timestamp | YES | `now()` | Account creation |
| timezone | text | NO | `'UTC'` | IANA zone; resolves the 4 AM-bounded streak day |
| avatarIconId | text | YES | — | FK → `icons8("icons8Id")`, ON DELETE SET NULL |
| seenPacks | integer[] | NO | `'{}'` | Sort packs already shown |
| readingGoal | boolean | NO | `false` | Enables the Reading mastery bar |
| writingGoal | boolean | NO | `false` | Enables the Writing mastery bar |
| isValidator | boolean | NO | `false` | Gates request-time lazy AI enrichment (`server/services/LazyEnrichmentService.ts` → `triggerForWord`); its Approve/Flag role was removed 2026-12-20 |
| showSegmentSpaces | boolean | NO | `false` | Account-level est display toggle (zh only) |

**Not here any more:** the global minute-point counters (`totalMinutePoints`,
`currentStreak`, …) moved to **`user_languages`**, keyed `(userId, language)` —
migration 130, renamed by 145. See [PER_LANGUAGE_STREAKS.md](./PER_LANGUAGE_STREAKS.md).

##### Indexes

- Primary Key: `id`
- Unique: `email`; plus btree on `email`, `avatarIconId`, `lastMinutePointIncrement`

##### Relationships

- `avatarIconId` → `icons8("icons8Id")` (SET NULL)
- Referenced with ON DELETE CASCADE by essentially every per-user table:
  `user_languages`, `userminutepoints`, `vocabentries_zh` / `vocabentries_es`, `decks`,
  `friendships`, `follows` and `user_blocks` (both sides), `texts`, `refresh_tokens`, `weeklies`,
  `wins`, `discover_skips`, `category_promotions`,
  `writing_practice_completions`, `community_layout_votes`.

#### VocabEntries — `vocabentries_zh` / `vocabentries_es`

> There is **no `vocabentries` table**. It was split per language; the two tables share
> one id sequence (`vocabentries_id_seq`). A card's identity is
> **(userId, entryKey, language)** — every query must be language-scoped. Enrichment
> (definitions, pronunciation, breakdown, …) is NOT stored here; it is LEFT JOINed from
> the det tables on `entryKey = word1 AND language`.

| Column Name | Data Type | Nullable | Default | Description |
| --- | --- | --- | --- | --- |
| id | integer | NO | `nextval('vocabentries_id_seq')` | PK, shared sequence across both tables |
| userId | uuid | NO | — | FK → `users(id)` CASCADE — the card's owner |
| entryKey | text | NO | — | The headword; joins to `dictionaryentries_*.word1` |
| language | varchar(10) | NO | `'zh'` / `'es'` | Redundant with the table but kept so the shared read path can union |
| starterPackBucket | varchar(20) | NO | — | `'library'` (shown as **Learning**), `'provisional'` (lent — see [PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md)), etc. |
| createdAt | timestamp | YES | `now()` | When the card entered the library |
| typedMarkHistory | jsonb | NO | `'{}'` | The four typed mark tracks (Recognition / Production / Reading / Writing) that drive utcm — see [MASTERY_REWORK.md](./MASTERY_REWORK.md) |
| masteredAt | jsonb | YES | — | Per-bar mastery timestamps (migration 142) |
| selectedSense | text | YES | — | Which sense cluster this card is studying — see [DEFINITION_CLUSTERS.md](./DEFINITION_CLUSTERS.md) |
| iconLayout | jsonb | YES | — | Custom back-face icon arrangement — see [CARD_ICON_LAYOUT.md](./CARD_ICON_LAYOUT.md) |
| snapConfig / textColors / textLayout / cardColor | jsonb / jsonb / jsonb / text | YES | — | Per-card face styling |
| author | uuid | YES | — | FK → `users(id)` SET NULL; set for user-authored cards |

##### Indexes

- Primary Key: `id`
- btree: `entryKey`, `language`, `author`
- Foreign Keys: `userId` → `users(id)` CASCADE; `author` → `users(id)` SET NULL

##### Gone: the tag system

The `entryValue`, `isCustomTag` and `hskLevel` columns described in earlier revisions of
this document **no longer exist on the vet tables**, and neither does the
`CHECK (hskLevel IN ('HSK1'..'HSK6'))` constraint. Difficulty is a **det** concern now:
`dictionaryentries_zh.difficulty`, a `smallint` 1..6 (migration 76 renamed `hskLevel` →
`difficulty`, 79 stripped the `HSK` prefix, 92 retyped it). For zh the values still ARE
HSK levels, and the UI re-adds an HSK badge from them.

##### Relationships

- Each entry belongs to a user through the `userId` foreign key
- `deck_cards` still references entries (the retired user-authored Decks feature; the table is kept unused and `VocabEntryDAL.delete` still cascades it — see [DEFERRED_WORK.md](./DEFERRED_WORK.md))

#### UserMinutePoints

| Column Name | Data Type        | Constraints | Nullable | Default | Description                                                                |
| ----------- | ---------------- | ----------- | -------- | ------- | -------------------------------------------------------------------------- |
| userId      | uuid             | FOREIGN KEY | NO       | NULL    | Reference to the user who owns the row                                     |
| streakDate  | date             | NOT NULL    | NO       | NULL    | Streak day label (4 AM-bounded local day) in YYYY-MM-DD form               |
| language    | varchar(10)      | NOT NULL    | NO       | 'zh'    | The language the minutes were earned in (migration 130)                    |
| minutesEarned | int            | NOT NULL    | NO       | 0       | Total minute points earned across all of the user's devices on this day   |
| penaltyMinutes | int           | NOT NULL    | NO       | 0       | Minutes deducted by a streak break attributed to this missed day          |
| lastSyncTimestamp | datetime    |             | YES      | now()   | Timestamp of last sync update                                              |
| updatedAt   | datetime         |             | YES      | now()   | Timestamp when the record was last updated                                  |

##### Primary Key
- Composite Primary Key: `(userId, streakDate, language)` — one row per user per streak day **per language**, aggregating activity across all devices.

##### Minute Points System
- Each row represents a single 4 AM-bounded local day for a user, summed across devices.
- Minute points accrue at 60s = 1 point in the client and are committed to the server one at a time.
- Each consecutive missed day (below the threshold) stamps `penaltyMinutes` on that missed day (`today − 1`), resets `currentStreak` to 0, and debits an **escalating** amount (`STREAK_CONFIG.PENALTY_SCHEDULE_MINUTES` = `3, 15, 30, 60, 90, 120`, then the remainder on day 7+) from that language's `user_languages.totalMinutePoints` — **not** from `users`, which no longer holds a points counter. Applied only by the cron — see [STREAK_EXPIRATION_CRON.md](./STREAK_EXPIRATION_CRON.md).
- Streak retention requires `STREAK_CONFIG.RETENTION_MINUTES` (default 3) per day.

**Calendar Integration:**
- Data powers the monthly calendar display showing daily progress
- Green days: streak threshold met (+minutes displayed)
- Red days: penalty applied (-minutes displayed)
- Blank days: before tracking started or future dates

##### Relationships
- `userId` references `Users(id)` with CASCADE DELETE
- One row per user per streak day per language (no per-device split).

## API Endpoints

> This is an illustrative subset, not the full surface. The route files under
> `server/routes/` are the source of truth (one file per feature, registered in
> `server/routes/index.ts`); see [BACKEND_LAYERING.md](./BACKEND_LAYERING.md).

### Vocabulary Entries (`server/routes/vocabEntryRoutes.ts`)

- `POST /api/vocabEntries/addToLibrary` - Add a discoverable det word as a Learning card
- `GET /api/vocabEntries/libraryStatus` - Which of the given words are already cards
- `POST /api/vocabEntries/removeFromLibrary` - Remove a card from the library
- `POST /api/vocabEntries/byTokens` - Bulk lookup by headword tokens
- `GET /api/vocabEntries/:id` - Get a specific vocabulary entry by ID
- `PUT /api/vocabEntries/:id` - Update a vocabulary entry
- `PATCH /api/vocabEntries/:id/iconLayout` - Save the custom back-face icon layout
- `PATCH /api/vocabEntries/:id/selectedSense` - Change which sense cluster the card studies

(The list / paginated / search / create / CSV-import endpoints were deleted 2026-11-23 with
no caller; cards are created only through `addToLibrary` and the sort flow.)

### Users (`server/routes/userRoutes.ts`)

- `GET /api/users/:id` - Get your OWN user row (self-only — another id is a 403; use `/api/users/:userId/profile` for others)
- `POST /api/users` - Create a new user (admin)
- `PUT /api/users/language` - Change the learner's active language
- `PUT /api/users/avatar` - Set/clear the icons8 avatar
- `PUT /api/users/goals` - Set the reading/writing mastery-goal flags
- `PUT /api/users/displaySettings` - Account display preferences (segment spacing)
- `PUT /api/users/demographics` - Set/clear gender + date of birth (migration 164; null = prefer not to answer)
- `GET /api/users/me/wins` - This week's badges + lifetime win counts
- `POST /api/users/me/wins` - Record one game win
- `GET /api/users/me/velocity` - 7-day utcm band-step rate, per language

### Minute Points & Streak

- `POST /api/users/minutePoints/increment` - Add 1 minute point. Body: `{ timestamp, tz }`. Server resolves the streak day from the timezone.
- `GET /api/users/minutePoints/calendar/:yearMonth` - Calendar data (per-day minutes earned + penalties) for the given YYYY-MM
- `GET /api/users/minutePoints/summary?language=…` - Per-language lifetime total + today's minutes + streak
- ⚠️ **`GET /api/users/:id/totalMinutePoints` was removed** by migration 130 — wallets are per-language, so there is no single total to return. Use the summary endpoint above.
- Streak breaks are detected server-side by the hourly Postgres cron at `database/cron/expire-stale-streaks.sql` (see [STREAK_EXPIRATION_CRON.md](./STREAK_EXPIRATION_CRON.md)). The client has no `/new-day` endpoint.

## Navigation and Page Transitions

### Current Approach

The application currently uses a single-page approach without client-side routing. Navigation between different "views" is handled through component state and conditional rendering.

### Future Direction

We plan to move towards using React Router (v6+) for client-side routing. This will provide several benefits:

- URL-based navigation with each "page" having its own URL
- Browser history integration (back/forward buttons work as expected)
- Ability to bookmark specific pages
- Support for deep linking
- Better code organization with declarative route definitions
- Possibility for code splitting and lazy loading

### Proposed Route Structure

```
/                   # Home page with overview
/add                # Form to add a new entry
/profile            # User profile page
``
