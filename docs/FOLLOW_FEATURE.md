# Follow Feature

> **Guest accounts** ([GUEST_MODE.md](./GUEST_MODE.md)): a guest may follow people and see their velocity board, but is never found by search, never listed in anyone's Followers, and cannot be followed or blocked (`FollowDAL.searchUsers`, `FollowDAL.listFollowers`, `FollowsService.requireOtherAccount`). The global leaderboard leaves guests out too (`UserDAL.getLeaderboardRoster`).

The follow graph: following and unfollowing (one-way, instant, no request), the Followers
list, blocking, and the velocity leaderboard of the people you follow. It was a mutual
**friend** graph (requests, accept/decline, unfriend; migration 138) until **2026-12-14**,
when it became a follow system (migration 219). The doc (`FRIENDS_FEATURE.md`), the client
folder (`src/features/friends/`) and its components (`FriendsBody`, `FriendPersonRow`, …)
were renamed to follow names the same day. Its home is the **AccountSheet's Follow
tab** (`src/pages/AccountSheet.tsx`, labelled "Friends" until 2026-12-14), raised from the
Deck Tower header's avatar (`src/features/deckTower/DeckTowerAvatar.tsx`). That is the
**only** entry. There is no Menu popover row and no `/friends` page (deleted 2026-11-06).

Status: **built on dev, not yet deployed** (migration **219** applied on dev only). See
[§ Deploying](#6-deploying).

---

## 1. Surfaces

One sheet tab, a Settings body, and the Challenges page (§ 1b). The tab (`FollowBody`) shows the
**leaderboard** (§ 1a); three **action tiles** across its top (a radio group, exactly one selected) swap the area
below them for one of three views, in place, with no navigation. **Leaderboard** is selected by
default.

| View | Component | What it is |
|---|---|---|
| **Leaderboard** selected (default) | `src/features/follows/FollowBody.tsx` | The follow **leaderboard** (§ 1a), read-only. Above it, the viewer's own **@username** in a card filled with `RAMP.org.mid` (transparent border) under a centred **"Your username"** header, with a bare copy icon hung off its right edge (copies `@handle`). A row **expands in place** (§ "Expand in place"). |
| **Search** selected | `src/features/follows/SearchUsersBody.tsx` | A **"Find people"** card with a live search field (`Username or name`), and the results below it: each row shows `@handle` (+ " · Follows you") and a pill — **Follow** (`bluM`, `followButtonSx`) / **Follow back** (`grnM`, `followBackButtonSx`) or **Following** (white; tapping it unfollows). The only place a follow of a stranger starts. |
| **Follows** selected | `src/features/follows/FollowListsBody.tsx` | A second-level tab selector — the same sunken segmented track as the AccountSheet's own tabs (`src/components/sheet/SheetSegmentedTabs.tsx`) — with **Following** · **Followers**, opening on Following. The sub-tab is the body's local state, so it resets each time the Follows tile is re-selected. |
| ↳ **Following** sub-tab | `src/features/follows/FollowingBody.tsx` | Everyone the viewer follows, each row with a red **Unfollow** box (`redM`, 10px radius). |
| ↳ **Followers** sub-tab | `src/features/follows/FollowersBody.tsx` | Everyone who follows the viewer, each row with **Follow back** (`grnM` pill, `followBackButtonSx`, only while not already following) and a red **Block** box. Block takes **two taps** — the first turns it into **Confirm** for 3 s (`BLOCK_CONFIRM_MS`). |
| Settings → **Blocked accounts** | `src/features/follows/BlockedAccountsBody.tsx` | A chevron row in Settings (`src/pages/settings/SettingsBody.tsx` → `SettingsDrillInRow`, just above Account & security) slides this body in **in place**, the same drill-in as Account & security (a "‹ Back" row slides back; `SettingsView = 'blocked'`). One `SettingsSection` card (`block` glyph, "Blocked accounts", a description of what a block does and that unblocking doesn't restore follows) holding the rows, each with a blue **Unblock** pill (`bluM`). |

### The action tiles

`src/features/follows/FollowActionTiles.tsx`, rendered as cells of `FollowBody`'s 3-column
`Bento`. Code: `src/components/bento/toggleTileSx.ts` → `toggleTileSx`, `FollowActionTiles`, `FollowBody` → `selectView`, `FollowListsBody`,
`followView.ts` → `FollowView` / `FOLLOW_VIEW_ORDER`.

* **Face** = `BentoTile` `compact` tiles, left to right: **Search** `blu` (`person_search`),
  **Follows** `grn` (`group` — the old Followers tile's glyph), **Leaderboard** `red`
  (`leaderboard`); ramp MID, ghost glyph, one-word title, resting `SHADOW.rest`. The hues are
  the ones Send / Accept / Remove wore (kept by the user, 2026-12-14); they do not encode
  valence. (Until 2026-12-22 the tiles were Search / Following (`how_to_reg`) / Followers,
  with the leaderboard as the "none selected" state.) **No pin**: the Accept tile's
  incoming-request count went with the requests, and a "new followers" count would need a
  seen-state the app doesn't store.
* **Selected** = a 2px **ink ring** (`COLORS.onSurface`), drawn as an inset box-shadow over
  `SHADOW.rest` so the face does not shift (`toggleTileSx` → `SELECTED_RING_PX`). Every tile
  keeps its full `mid` fill whether selected or not, and a tap has no motion (user,
  2026-12-22 — it replaced the sibling fade to a `surface`↔`tint` blend and the Community
  squish).
* **Contract**: exactly one tile selected. Tapping another moves the selection across;
  tapping the selected tile does nothing (`FollowBody` → `selectView`).
* **Slide**: the three views sit on a carousel in tile order: Search 0, Follows 1,
  Leaderboard 2. The incoming view slides in from the right when its tile is right of the
  outgoing one's and from the left otherwise (280 ms, remounted by `key={view}` inside an
  `overflow: hidden` viewport); `prefers-reduced-motion` skips it.
* **Refresh**: every body takes `onChanged` (`FollowActionBodyProps`), called after a
  follow, unfollow or block; `FollowBody` re-reads the leaderboard (`reloadTick`) without
  flashing "Loading…".
* **No Challenges tile** since 2026-12-22: Study Challenges moved to its own Menu popover row
  (§ 1b).

### New-follower notifications

Someone following you raises a numbered badge (`src/components/NotificationBadge.tsx`) on four
surfaces, each a parent of the one before it: the **Followers** sub-tab → the **Follows** tile
(tile `pin`, `pinTone="alert"`) → the AccountSheet's **Follow** tab (`SheetSegmentedTabs` tab
`badge`) → td's **account avatar** (`HeaderAvatarButton` `notifyCount`, from `DeckTowerAvatar`).
Every parent shows the SUM of its children's counts; today the new-follower count is the only
child, so all four show the same number.

Code: `src/hooks/useNewFollowerCount.ts` → `useNewFollowerCount` (count + `markSeen`),
`src/api/follows.ts` → `fetchNewFollowerCount`, `FollowsService.countNewFollowers` →
`FollowDAL.countFollowersSince`; readers `FollowListsBody`, `FollowActionTiles`,
`AccountSheet`, `DeckTowerAvatar`.

* **Counted**: followers whose `follows."createdAt"` is newer than this device's seen mark (the
  same people `listFollowers` shows — no guests). A block deletes the follow, so a blocked
  follower stops counting.
* **Cleared on leaving** (user, 2026-12-24): the badges stay up while the Followers list is on
  screen; leaving it calls `markSeen`, which clears all four surfaces at once. Leaving = the
  Following sub-tab, another tile, another AccountSheet tab (`FollowBody` `active` goes false;
  the pane stays mounted) or closing the sheet. Killing or reloading the app mid-visit does not
  count as leaving. The mark is the newest follow as of **arrival** (`readFollowersMark`), so a
  follow that lands while the list is open stays counted (it is not in the list on screen).
* **Seen mark is per device** (user, 2026-12-22): localStorage
  `follows.followersSeenAt.<userId>`, no schema change. The stored value is the server's
  `latestFollowedAt`, never the device clock. A device with no mark adopts the newest follow as
  seen on its first read (count 0), so existing followers never arrive as "new" on a new
  device; a viewer with no followers stores the epoch, so their first follower counts.
* **One store**: the avatar and the sheet are separate trees, so the count is a module-level
  store (`useSyncExternalStore`): one request serves every reader. Re-read when a reader mounts
  and on window focus; keyed on `user?.id`, never `token`. Off for guests.

**Person rows on the bodies are inert** (no `onPersonPress`); only the board's rows expand.

### Search

`SearchUsersBody` → `searchUsers` (`GET /api/follows/search?q=`), served by
`FollowsService.searchUsers` → `FollowDAL.searchUsers`.

* **Live**: debounced 250 ms (`SEARCH_DEBOUNCE_MS`); each new query aborts the one in
  flight (`AbortController`), so a slow early answer never overwrites a later one.
* **Normalised like a username**: trimmed, a leading `@` dropped, lowercased. Under 2
  characters the client doesn't ask and the server answers `[]` (`USER_SEARCH_MIN_CHARS`).
  At most 20 results (`USER_SEARCH_LIMIT`); the query is capped at 64 characters.
* **Matches** a username prefix OR a case-insensitive display-name prefix. Order: the exact
  username first, then username-prefix matches, then name matches, then by username (total,
  so results don't shuffle between keystrokes). LIKE metacharacters are escaped, so a typed
  `_` (legal in usernames) matches only `_`.
* **Excludes** the viewer and every account blocked in **either** direction.
* ⚠️ Neither LIKE can use an index (`uq_users_username` is a default-collation btree, not
  `text_pattern_ops`), so this is a sequential scan of `users` — fine at today's size; add a
  `text_pattern_ops` or trigram index if the user base grows.

### Your username (the friend code is gone)

The orange card shows **`@username`** (`users.username`, migration 188 — unique, `NOT NULL`,
`uq_users_username`). It replaced the **friend code** (`users."friendCode"`, migration 187)
on 2026-12-14: with search by username, a second handle was redundant (user). The code is
no longer read or served anywhere (`UserDAL.findById` stopped selecting it,
`UserDAL.findByFriendCode` and the `wire.ts` friend-code helpers were deleted); the column,
its unique index and `generate_friend_code()` are dropped by the pending contract migration
([DEFERRED_WORK.md](./DEFERRED_WORK.md), "friendships + friendCode drop").

⚠️ A username is **changeable at any time** (LOGIN_REWORK Q21), so a handle someone wrote
down can go stale — the friend code never could. Accepted with the switch.

### Expand in place

Tapping any leaderboard row, the viewer's own included, opens `src/features/follows/FollowExpandedDetail.tsx`
inside that row (`PersonRow`'s `detail` slot; `expanded` drives `aria-expanded`).
**One row at a time** (`FollowBody` → `expandedId` / `togglePersonRow`). The **whole box** is
the toggle, open or closed — the person half, the rank section, the padding, the
`VelocityStat`, and (while open) the expanded panel itself (`PersonRow` → `rowToggles` /
`rowClick`; closing widened 2026-11-22, opening 2026-12-14). A real button inside `actions`
(Search's Follow pill) stops the toggle from bubbling; presentational content does not.
The viewer's own row opens the same panel, from the same profile read (the server allows
reading your own; user 2026-12-19). This replaced the `/users/:userId` profile page.

**Search results expand the same way** (user, 2026-12-14): `SearchUsersBody` →
`expandedId` / `toggleResultRow`, one open at a time, same `FollowExpandedDetail`. The
whole result box toggles it; the Follow pill is a real button in `actions`, which stops the
toggle, so following never opens or closes the panel. A search result carries no language, so the host omits `language` and
the panel shows the single language the profile read sends (the person's selected one).
Search profiles are read **on open**, not prefetched (a search can return many rows never
opened), through the same `useFollowProfiles` cache, so "Loading…" shows briefly on a
first open.

**It animates open and closed**: `PersonRow` wraps `detail` in an MUI `Collapse`
(`DETAIL_COLLAPSE_MS` = 280 ms, the same tempo as the view slide; 0 under reduced motion,
`unmountOnExit`). So every expandable row is passed its `detail` whether open or not, and
`expanded` decides; the detail's 12px top spacing is padding inside the collapse (the row
uses `columnGap` only) so a closed row is exactly as tall as an inert one. Opening one row
while another is open animates both at once.

It shows **one** `LibraryShelfPanel` for the friend's **active language** (the language the
   row is ranked in), unboxed (2026-11-14): the flag-over-name title, banked-minutes
   `FireCount` pinned in the panel's top-right corner, the four utcm spines, and the
   Velocity card directly under them. Every number is in the friend's language.

Not shown, by decision: the old page header's lines — the @handle (moved up into the
row's always-visible subtitle, 2026-11-22) and "Studying 🇨🇳 CN · friends since …"
(dropped 2026-11-22; the panel's flag title already names the language) — the Reading / Writing goal badges, any relationship control
(unfollow and block are behind the Follows tile's Following / Followers sub-tabs) and the community designs grid.

Data: `GET /api/users/:userId/profile` (`src/api/userProfile.ts` → `fetchUserProfile`;
server contract in [USER_PROFILE_PAGE.md](./USER_PROFILE_PAGE.md)), **prefetched for every
person on the board** the moment the leaderboard resolves —
`src/features/follows/useFollowProfiles.ts` → `useFollowProfiles`, one read per person in
parallel, each catching its own error. FollowBody mounts only when the Follow tab is
visited (or about to be swiped into), so this is "as soon as the learner reaches the tab".
Results are kept for the life of the tab; a board reload reads only ids not seen yet. A
failed read is shown as the row's error and re-read when that row is next opened
(`retry`). `FollowExpandedDetail` is presentational — it renders the `profileState` it is
given, and "Loading…" appears only if a row is opened before its read lands.

`PersonRow` supports **two tap models**, and a screen uses exactly one:

| Prop | Tap target | `actions` slot | Used by |
|---|---|---|---|
| `onPersonPress` | the avatar + name half | real buttons, outside the tap target | the leaderboard (→ expand in place) |
| `onRowPress` | the **whole row** | must be **presentational only** | the challenges page (docs/STUDY_CHALLENGE.md § 1) |

Passing both is not an error — `onRowPress` wins — but a row should only ever want one,
and with `onRowPress` a `<button>` inside `actions` would compete with the row for taps
and tab stops.

Shared pieces:
* `PersonRow.tsx` — the avatar + name + secondary-line + actions row used by
  the leaderboard and the three bodies (they differ only in the `actions` slot; the
  leaderboard also uses the `leading` / `leadingFill` rank section and the `detail` / `expanded` expand slot).
  It wears the shelf system's `.rw` **skin** — white ground, radius 16, a 36px
  rounded-square avatar carrying `COLORS.markOutline`, 14.5/11.5 type
  ([SHELF_REDESIGN.md](./SHELF_REDESIGN.md) § A5) — but is deliberately **not** the
  shared `Row` primitive (`src/components/primitives/Row.tsx`): a `Row` has one tap
  target and this has two nesting models. If the two ever converge, delete this one.
* `followStyles.ts` — shared `sx` fragments, and `followView.ts` — the view enum, its
  carousel order and the bodies' props type. Both live outside the components because
  this repo lints `react-refresh/only-export-components`.
* `followLabels.ts` — `followErrorMessage`.


### 1b. Challenges (`/friends/challenges`) — BUILT (page 2026-08-17, playable rounds 2026-08-22)

Specified by [STUDY_CHALLENGE.md](./STUDY_CHALLENGE.md) § 1, and shipped with that
feature. (This section said "not built" until 2026-08-22; the page had in fact been
live since 2026-08-17 and only the scored rounds were missing.)

A NodePage, reached by the **Challenges** row of the Menu popover
(`src/components/menuPopover/menuDestinations.ts`; a tile on the Follow tab until 2026-12-22 —
the route kept its `/friends/` prefix), listing the viewer's
Study Challenges: awaiting your response, accepted and waiting for Friday, open now, and
recently finished.

⚠️ **One control on this page is not part of the friend model at all:** the
feature-tester-only **"Allow anytime"** switch, which lifts Study Challenge's calendar gates
for testing ([STUDY_CHALLENGE.md](./STUDY_CHALLENGE.md) § 2a). It is rendered here
because this is where the weekly rules are felt, but it is gated on `users.isFeatureTester`
(migration 178) and is invisible to everybody else.

**Why it hangs off the Follow tab rather than sitting in the Menu:** a challenge is a
thing you have *with a person*. The page lists everyone you follow plus anyone else you
have a challenge with (since migration 219 anyone you haven't blocked, and who hasn't
blocked you, may challenge you), and a block ends it. Menu is a menu of places; this is a
property of a relationship.

#### The badge chain, and the one place language scoping is deliberately violated

A pending challenge is announced **only** by an in-app badge chain the user walks into —
no push, no email ([STUDY_CHALLENGE.md](./STUDY_CHALLENGE.md) § 1, Q48):

```
Menu popover → Challenges row  →  the individual person's row
```

⚠️ **Broken by the 2026-12-22 move, flag OFF:** the count rode the Follow tab's Challenges
tile pin; the Menu row has no badge yet, so nothing fetches `fetchChallengeBadge`. Restoring
it (a numbered badge on the row, summed onto the footer Menu tab) is
[DEFERRED_WORK.md](./DEFERRED_WORK.md) § 75 and must land before the flag is turned on.

⚠️ **The badge must NOT be language-scoped, even though the page is.** Everything else
about vocabulary is scoped to the learner's active language, and the Challenges *page*
follows that rule — a zh challenge is invisible while the user is studying Spanish. The
**badge is the deliberate exception**: it counts challenges in *every* language.

The reason is load-bearing rather than cosmetic. A challenge issued in a language the user
is not currently studying would otherwise be completely invisible until it silently
expired — and a badge that hid it would be hiding the only thread back to it. So the
badge must carry the count **even when the user's active language is not the
challenge's**. Anyone "fixing" this inconsistency later re-breaks the case it exists for.

### 1a. The leaderboard (AccountSheet → Follow tab)

The Follow tab is a **leaderboard of the viewer and everyone they FOLLOW** (not their
followers, and no follow-back needed — user 2026-12-14), **ranked by velocity** — utcm band-steps climbed in the
last 7 days ([VELOCITY.md](./VELOCITY.md)) — not a plain list. The board has no section
heading: it starts directly under the username card (`src/features/follows/FollowBody.tsx`
→ `FollowBody`). One row per person:

```
[2] (avatar)  Bob                            12
              @bob                        velocity
```

* **Ranked metric — velocity**: the number and its "velocity" label are one
  centred stack (`VelocityStat`), not two edge-aligned lines — the number's width
  swings from 1 to 3 digits, which a shared edge makes look ragged. The row states
  no window; `windowDays` still ships on the response for any client that wants to
  label it, but this page no longer reads it.
* **Subtitle — the @handle** (`users.username`, 2026-11-22), so a collapsed row says
  who someone is without opening it. It replaced the net-minutes balance + flag/region
  badge ("20h 40m · 🇪🇸 ES"), which now lives only in the expanded detail (the panel's
  `FireCount` and flag-over-name title). `netMinutes` still ships on
  `FriendLeaderboardEntry` but the board no longer reads it.
* **Each person is scored in THEIR OWN selected language**, not the viewer's, and
  both numbers on a row share that language. Scoring everyone in the viewer's
  language would render a Spanish-only learner as a permanent 0 on a Chinese
  viewer's board — "does nothing" rather than "studies something else". The
  language is shown in the expanded detail's flag-over-name title (the name is
  always printed because **Windows renders no flag glyph**); the collapsed row no
  longer names it (2026-11-22).
* Velocity counts only the bars **that person** pursues (`activeWorlds` on their own
  `readingGoal`/`writingGoal`), matching what their own Account page shows.
* **The viewer is in the board**, marked `isCurrentUser`: the name is suffixed "(you)",
  and that is the **only** marker. The row is the same white `.rw` as every other row
  (the org-pastel fill it used to wear, and `PersonRow`'s `highlighted` prop, were
  removed 2026-11-13). ⚠️ The arena board (`BoardRow.highlighted`) still fills the
  viewer's row, so the two leaderboards answer "which row is me" differently again.
* **Every row expands in place**, the viewer's own included (§ 1 "Expand in place").
* **The rank is the row's whole left section**, not a chip: `PersonRow`'s `leading`
  slot renders a full-height column (min 32px wide, 6px side padding). The tint (`leadingFill`) is painted on
  the ROW and the body sits over it as a white panel rounded on all four corners (15px),
  so the tint wraps into the body's left corners; the divider is the body's own curved
  `COLORS.rowBorder` left border (user 2026-11-15 — until then the section carried the
  fill, squared against a straight hairline). It runs the row's full height, so an expanded friend's
  detail sits to the RIGHT of it (indented by the section). The numeral (`RankNumeral`,
  17px `DATA_TYPE` bold ink) stays level with the main line rather than re-centring as the
  detail opens. (A 28px chip left of the avatar until 2026-11-13.)
* Ranks 1–4 tint the whole section (`leadingFill`, `FollowBody.tsx` → `rankFill`) in the utcm band colours, best band for the best rank — 1 Mastered (blu), 2 Comfortable (grn), 3 Target (yel), 4 Unfamiliar (red) — read from `BAND_HUES` (`src/utils/categoryColors.ts`) at the MID tier; rank 5 and below take the ramp's achromatic `grey` at the same MID tier (`NON_PODIUM_HUE`, user 2026-11-14; white until then). (A gold/silver/bronze top three in org / blu / red until 2026-11-13.)
  No `markOutline` ring: it was mandatory on the small unoccupied chip, but the section is
  already bounded by the row outline and the divider.
* The three top **tiles** (Search `blu`, Follows `grn`, Leaderboard `red`) are `BentoTile`s
  (`variant="compact"`, `columns={3}`) since entry 8, a radio group since 2026-12-22
  (§ 1 "The action tiles"). They replaced the friends-only `navButtonSx` /
  `cornerBadgeSx` fragments (both deleted).
* **Ranking is the server's**: the client never re-sorts, and the board has no
  mutations of its own — unfollowing happens behind the Follows tile, so the ranks on
  screen are always exactly the ranks the server assigned.
* A viewer who follows nobody still gets a **board**, not an empty state: the server always
  includes the viewer's own row, so the leaderboard renders with that single row and
  the "Not following anyone yet. It's okay, I'll be your friend :)" line sits *beneath* it
  rather than replacing it. The one-row board is exactly what the screen looks like the
  moment a first follow is added, so nothing about the layout changes underneath the user.


### Optimistic vs. confirmed updates

Deliberately mixed, per the cost of being wrong:
* **Follow / unfollow** are optimistic (`src/features/follows/useFollowToggle.ts` →
  `useFollowToggle`): the row flips (or, on the Following list, leaves) at once and is put
  back in place if the call fails. Both calls are idempotent PUT/DELETEs, so a lost race is
  harmless; a `busyId` still blocks a double-tap firing them out of order.
* **Block / unblock** wait for the server. A row that vanished on a failed block would
  claim a safety action happened when it didn't.

---

## 2. Data model (migration 219)

`database/migrations/219-create-follows-and-user-blocks.sql`

```
follows                                   user_blocks
  "followerId"  uuid → users CASCADE        "blockerId"  uuid → users CASCADE
  "followeeId"  uuid → users CASCADE        "blockedId"  uuid → users CASCADE
  "createdAt"   timestamptz                 "createdAt"  timestamptz
  PK (followerId, followeeId)               PK (blockerId, blockedId)
  CHECK follower <> followee                CHECK blocker <> blocked
  follows_followee_idx (followeeId,         user_blocks_blocked_idx (blockedId)
                        createdAt DESC)
```

Decisions worth knowing:

1. **A row is a fact, and its absence is the opposite fact.** A follow exists exactly while
   the follower follows; unfollowing DELETEs. There is no status column and no request.
2. **Two tables, not one `user_relations (kind)`.** Blocking deletes the pair's follows, so a
   pair never holds both; two narrow tables keep that a service invariant over two plain
   PKs rather than a `kind` filter on every read.
3. **A block is stored one-way and read both ways.** Only the blocker can lift it
   (`unblock` deletes their own row), but every consumer asks
   `UserBlockDAL.isBlockedEitherWay`.
4. **Carry-over** (in the same migration): each accepted friendship became a **mutual**
   follow (two rows, `createdAt` = the accept time), each pending request became
   requester → addressee. The Study Challenge per-pair opt-out booleans (migration 148) were
   **not** carried over — the general block replaces them, and turning "no challenges with
   this friend" into a full block would remove follows nobody asked to remove (0 were set on
   dev).
5. **`friendships` is still in the database** until the contract migration drops it
   (with `users."friendCode"`). No code reads either.

---

## 3. Layers

| Layer | File | Responsibility |
|---|---|---|
| Route | `server/routes/followRoutes.ts` | Registration only. Fixed-segment GETs declared above the `:userId` routes. |
| Controller | `server/controllers/FollowsController.ts` | `requireUserId` → service → `handleControllerError` (`sendRead` / `sendWrite`). No policy. |
| Service | `server/services/FollowsService.ts` | All policy: id validation, existence, block checks, the block transaction, search normalisation, the leaderboard. |
| DAL interfaces | `server/dal/interfaces/IFollowDAL.ts`, `IUserBlockDAL.ts` | Viewer-relative reads; optional `PoolClient` on every method. |
| DAL impls | `server/dal/implementations/FollowDAL.ts`, `UserBlockDAL.ts` | SQL. Inserts are `ON CONFLICT DO NOTHING` (idempotent). |
| Wire types | `server/types/follows.ts` | Mirrored in `src/api/follows.ts`. |
| Wiring | `server/dal/setup.ts` | `followDAL`, `userBlockDAL` → `followsService` (built AFTER `studyChallengeService` and `sentenceTilesService`, its block hooks) → `followsController`. |
| Mount | `server/server.ts` | `app.use(followRoutes)` |
| Client API | `src/api/follows.ts` | Typed calls via `src/api/http.ts`; takes no `token` (FRONTEND_LAYERING §3.2). |

### Endpoints

| Method | Path | Returns |
|---|---|---|
| GET | `/api/follows/leaderboard` | `FollowLeaderboardResponse` — `{entries, windowDays}`: viewer + everyone they follow, ranked |
| GET | `/api/follows/following` | `FollowUserSummary[]` — newest follow first. Also Sentence Tiles' opponent picker. |
| GET | `/api/follows/followers` | `FollowUserSummary[]` — newest follower first |
| GET | `/api/follows/followers/new-count?since=` | `NewFollowerCountResponse` — `{count, latestFollowedAt}`: followers newer than `since` (all without it) + the newest follow's ISO time (§ "New-follower notifications") |
| GET | `/api/follows/search?q=` | `FollowUserSummary[]` — § "Search" |
| PUT | `/api/follows/:userId` | 204 — follow (idempotent) |
| DELETE | `/api/follows/:userId` | 204 — unfollow (idempotent) |
| GET | `/api/blocks` | `BlockedUserSummary[]` — newest first |
| PUT | `/api/blocks/:userId` | 204 — block (idempotent) |
| DELETE | `/api/blocks/:userId` | 204 — unblock (idempotent) |

`FollowUserSummary` = public identity (`userId`, `name`, `username`, `avatarIconId`) +
`viewerFollows` + `followsViewer`, so every list can draw its button without a second read.
All routes require `authenticateToken`. The old `/api/friends/*` routes are gone.

### Policy rules (FollowsService)

* **Following is one-way and instant** — no request, no approval (user, 2026-12-14).
* **A block works both ways.** While either has blocked the other: neither may follow the
  other, neither appears in the other's search, the profile read (`UserProfileService`,
  `getProfile` and `listDesigns`) 404s, and neither may start a Sentence Tiles game or a
  Study Challenge with the other.
* **A block is never disclosed to the blocked person.** Following someone who blocked you,
  opening their profile or challenging them all answer the same **404 "User not found"**
  an unknown id gets. Following someone **you** blocked answers 400 "You have blocked this
  account. Unblock it in Settings first." — it is your own setting.
* **Blocking is one transaction** (`FollowsService.block`): every `BlockSeveranceHook`
  (`StudyChallengeService.endSharedStateForBlock` → in-flight challenges resolve
  `no_contest`; `SentenceTilesService.endSharedStateForBlock` → open games `cancelled`, no
  winner), then the follows both ways, then the block row. A failing hook rolls the whole
  thing back, so the tap is retryable. The transaction runner is **injected**
  (docs/BACKEND_LAYERING.md § 3).
* **Blocking is never refused** because of a game in flight: it is a safety action. The
  accepted cost is a rage-quit (a losing player blocks to end the game), resolved as
  no-contest / cancelled rather than a forfeit.
* **Unblocking restores nothing** — the follows it removed stay removed.
* **Unfollowing ends nothing**: a game needs no follow, only the absence of a block.
* Errors map through `handleControllerError`: `ValidationError` → 400, `NotFoundError` → 404.

---

## 4. Privacy

Search and every list expose `name`, `username` and `avatarIconId` — the same fields the
arena and the leaderboards already show every signed-in user (never `email`, LOGIN_REWORK
Q20). Search makes accounts **browsable** by prefix, which the friend code deliberately was
not; the 2-character minimum and 20-row cap keep it a picker rather than a directory, but
the endpoint should get a per-user rate limit before the user base grows (it shares the
deferred "follows rate limit" item in [DEFERRED_WORK.md](./DEFERRED_WORK.md)). There are no
private accounts (`users.isPublic` was dropped by migration 189).

---

## 5. Tests

`server/__tests__/follows.test.ts` — over `FollowsService` with hand-stubbed DALs (no DB):
the follow rules (self, unknown id, the undisclosed block vs. your own block), the block
transaction's order and its rollback, search normalisation and the 2-character floor, and
the leaderboard's scoping rules (followed-not-followers, own-language scoring, goal-bar
filtering, the self row, the total tie-break, the never-studied person). The Study
Challenge suites build their service with stub `followDAL` / `blockDAL`.

Run: `npm run test:server`.

---

## 6. Deploying

**Not deployed.** An ordinary `/deploy`: migration 219 is additive (two tables + the
carry-over INSERTs, all idempotent) and `migrate.sh` picks it up. Old clients break at the
rebuild (they call `/api/friends/*`, now 404) — acceptable on PPE. A friendship created by
the old code between the migration and the rebuild is not carried over; re-running the
migration's INSERTs by hand picks it up.

Verify on PPE after deploy:

```sql
SELECT to_regclass('follows'), to_regclass('user_blocks');   -- expect: follows | user_blocks
SELECT (SELECT count(*) FROM follows) AS follows,
       (SELECT 2 * count(*) FILTER (WHERE status = 'accepted')
             + count(*) FILTER (WHERE status = 'pending') FROM friendships) AS expected;
-- expect: follows = expected
```

The contract half (drop `friendships`, `users."friendCode"`, `uq_users_friend_code`,
`generate_friend_code()`) is a separate, later migration — DEFERRED_WORK.md.

---

## 7. Code ↔ doc dependencies

This document describes:
`database/migrations/219-create-follows-and-user-blocks.sql`,
`server/types/follows.ts`,
`server/dal/interfaces/IFollowDAL.ts`, `server/dal/interfaces/IUserBlockDAL.ts`,
`server/dal/implementations/FollowDAL.ts`, `server/dal/implementations/UserBlockDAL.ts`,
`server/dal/interfaces/IUserDAL.ts` (`findScoringProfilesByIds`) + `UserDAL.ts`,
`server/dal/interfaces/ICategoryPromotionDAL.ts` (`getVelocityBuckets`) + `CategoryPromotionDAL.ts`,
`server/dal/interfaces/IUserLanguagesDAL.ts` (`getNetPointsForUsers`) + `UserLanguagesDAL.ts`,
`server/services/FollowsService.ts` (`BlockSeveranceHook`),
`server/services/StudyChallengeService.ts` (`endSharedStateForBlock`, `requireChallengeable`),
`server/services/SentenceTilesService.ts` (`endSharedStateForBlock`) + `SentenceTilesDAL.cancelOpenGamesBetween`,
`server/services/UserProfileService.ts` (`refuseAcrossBlock`),
`server/controllers/FollowsController.ts`,
`server/routes/followRoutes.ts`,
`server/dal/setup.ts` (follow wiring),
`server/server.ts` (`app.use(followRoutes)`),
`src/api/follows.ts`,
`src/features/follows/*`,
`src/features/sentenceTiles/SentenceTilesFriendSheet.tsx` (the opponent picker reads `fetchFollowing`),
`src/pages/AccountSheet.tsx` (`TAB_LABELS`).

Related docs: [STUDY_CHALLENGE.md](./STUDY_CHALLENGE.md),
[SENTENCE_TILES_GAME.md](./SENTENCE_TILES_GAME.md),
[USER_PROFILE_PAGE.md](./USER_PROFILE_PAGE.md),
[VELOCITY.md](./VELOCITY.md) (the ranked metric),
[PER_LANGUAGE_STREAKS.md](./PER_LANGUAGE_STREAKS.md) (the net wallet),
[BENTO_SYSTEM.md](./BENTO_SYSTEM.md),
[BACKEND_LAYERING.md](./BACKEND_LAYERING.md), [FRONTEND_LAYERING.md](./FRONTEND_LAYERING.md).

## 8. Not built

No notification of a new follower (and no count pin — it would need a seen-state), no
"remove follower" (block is the way to make someone stop following you), no private
accounts or follow approval, no follow limit, and no rate limit on follow/search yet.
