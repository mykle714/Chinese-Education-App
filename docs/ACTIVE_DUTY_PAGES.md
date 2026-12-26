# Active-Duty Pages

A registry of pages and surfaces a user can **actually reach from td** (`/`, the home
page). It is a cache for the "Unreachable components" check in CLAUDE.md § Code Quality
Standards: before tracing a component's entry points by hand, look it up here. If it is
listed (or it is rendered only by something listed), it is active duty and needs no
re-check. If it is not listed, trace it. If it is reachable, add it here. If it is not,
ask the user whether to deprecate it and record the answer under § Orphans.

**What counts as reachable:** some chain of taps starting at `/` gets there: the footer
tabs, the Menu popover (hp), the Deck Tower's platforms/props, the AccountSheet (td's
header avatar), or a drill-in from any of those. A route that exists only in
`ROUTE_META`, is reachable only by typing its URL, or whose only entry point is behind a
feature flag that is OFF is **not** reachable.

**Keeping it current:** when you delete an entry point, move its page to § Orphans (or
remove the row if the page is deleted too). When you add a page, add its row with the
entry chain. The `Verified` column is the date someone last traced the chain against the
code. Re-trace a row only if the code along its chain has changed since then.

Referenced code: `src/routes/routeMeta.ts` → `ROUTE_META`, `FLAGGED_OFF_PATHS`;
`src/routes/registry.ts`; `src/components/MobileFooter.tsx` (tab list);
`src/components/menuPopover/menuDestinations.ts` → `useMenuDestinations`;
`server/contracts/featureFlags.ts` → `FEATURE_FLAGS`, `GAME_FLAGS`.

---

## Routes

| Route | Page | Entry chain from td | Verified |
|---|---|---|---|
| `/` | `DeckTowerPage` (td) | — the home page; footer **Flashcards** tab | 2026-11-10 |
| `/lessons` | `LessonsPage` (placeholder) | ⚠️ **none since 2026-12-10**: the footer **Lessons** tab shows a "Coming soon!" bubble instead (`MobileFooter` → `comingSoon`). Deep link only | 2026-12-10 |
| `/dictionary` | Dictionary | footer **Dictionary** tab | 2026-11-11 |
| `/discover/sort/:language` | acp | td's menu row → **Add Cards** (`DeckTowerPage` → `menuItems`, `useDiscoverNavigation().sortPath`) | 2026-12-07 |
| `/flashcards/writing/notebook` | `WritingNotebookPage` | td writing world → notebook stack (`DeckTowerPage` → `NOTEBOOK_PATH`) | 2026-11-10 |
| `/reader` | `ReaderPage` | Menu popover → **Reader** (also the Adventures story list — its third collection, `cyoa` flag) | 2026-11-27 |
| `/reader/:id` | `ReaderDocumentPage` | Reader → a document (`ReaderPage` → `slideNavigate`) | 2026-11-10 |
| `/adventures` | `AdventuresRedirect` | redirect only → `/reader` with Adventures selected; nothing links here (kept for old links; `cyoa` flag, ON) | 2026-11-27 |
| `/adventures/:id` | `StoryPlayPage` | Reader → Adventures key → a story card (`ReaderPage` → `handleStoryOpen` → `slideNavigate(storyPlayPath(id))`) | 2026-11-27 |
| `/adventures/:id/edit` | `StoryEditorPage` | authors only: Reader → Adventures → **New story**, or an own draft card (`ReaderPage` → `createNewStory` / `handleStoryOpen` → `slideNavigate(storyEditPath(id))`); or a story's header Edit icon (`StoryPlayPage`) | 2026-11-27 |
| `/adventures/:id/edit/:passageId` | `PassageEditorPage` | story editor → a passage row, or **New passage** (`StoryEditorPage` → `slideNavigate(passageEditPath(...))`) | 2026-11-20 |
| `/arena` | `ArenaPage` | Menu popover → **Arena** (`menuDestinations.ts`; flag `arena`, on) | 2026-12-07 |
| `/community` | `CommunityPage` | td's menu row → **Community** (`DeckTowerPage` → `menuItems`; flag `community`, on since 2026-12-07) | 2026-12-07 |
| `/word-map` | `WordMapPage` (placeholder) | ⚠️ **none since 2026-12-10**: td's menu row **Word Map** key shows a "Coming soon!" bubble instead (`TowerMenuRow` → `comingSoon`). Deep link only | 2026-12-10 |
| `/sentence-tiles` | `SentenceTilesPage` | Menu popover → **Sentence Tiles** (flag `sentenceTiles`, ON; row shown only to feature testers with testing features switched on — `useTestingFeatures`) | 2026-11-22 |
| `/sentence-tiles/:gameId` | `SentenceTilesGamePage` | Sentence Tiles → **Solo**, **vs Strangers**, a friend in **Challenge a friend**, or a row in the header's **Your games** sheet (`SentenceTilesPage` → `openGame`) | 2026-11-22 |
| `/imposter` | `ImposterPage` | Menu popover → **Imposter** (footerless; Back returns. Flag `imposter`, ON; row shown only to feature testers with testing features switched on — `useTestingFeatures`; the server closes the socket for non-testers) | 2026-12-12 |
| `/launch-duel` | `LaunchDuelPage` | Menu popover → **Launch** (footerless; flag `launchDuel`, ON; row shown only to feature testers with testing features switched on; the server closes the socket for anyone else) | 2026-12-19 |
| `/tester-dashboard` | `TesterDashboardPage` (tdp) | Menu popover → gated **Tester Dashboard** row (testers / admins only) | 2026-11-10 |
| `/soft-shapes` | `SoftShapesPage` (test page) | Menu popover → gated **Soft Shapes** row (testers / admins only) | 2026-12-25 |
| `/thick-outlines` | `ThickOutlinesPage` (test page) | Menu popover → gated **Thick Outlines** row (testers / admins only) | 2026-12-25 |
| `/login` | `LoginPage` (+ steps in `src/pages/login/`) | not tapped to: every signed-out launch and every ended session lands here (`ProtectedRoute`, the interceptor, `logout`, `deleteAccount`); td avatar → AccountSheet → Log out | 2026-11-14 |
| `/register` | `RegisterRedirect` → `/login` | old links only (sign-up lives on `/login` since 2026-11-14) | 2026-11-14 |
| `/settings/account` | `AccountSecurityPage` (shell around `AccountSecurityBody`) | ⚠️ **NO ENTRY POINT since 2026-12-14** — SettingsBody's Account & security row now slides `AccountSecurityBody` in place inside the AccountSheet's Settings tab instead of navigating here. Deprecation decision pending with the owner. | 2026-12-14 |
| `/settings` | `SettingsPage` | ⚠️ **NO ENTRY POINT since 2026-12-14** — its only way in was `/settings/account`'s Back, and that page lost its own entry point the same day. Deprecation decision pending with the owner. | 2026-12-14 |

## Non-route surfaces

Rendered in place, with no URL of their own. Everything they render is active duty too.

| Surface | Raised from | Verified |
|---|---|---|
| flp (`FlashcardsLearnPage`) and its eip | td → tap the Learning tower (study in place) | 2026-11-10 |
| Menu popover (hp) | footer **Menu** tab | 2026-11-10 |
| AccountSheet (Account / Friends / Settings tabs) | td header avatar (`DeckTowerAvatar`) | 2026-11-10 |
| Boot cover (`SkyBootCover`, LAUNCH_SCREEN.md) | the app shell, once per cold start (`BootCoverProvider`) | 2026-12-14 |
| td card view (`TowerCardView`, the saved-card detail — the routed cdp until 2026-11-23) and its eip / Compare / fie | td cards page → a card (`DeckTowerPage` → `onOpenTowerCard` → `useTowerCardView().open`) | 2026-11-23 |
| Superposition (game break) | wflp → a game break (`src/games/flpBreak/index.ts` → `FLP_BREAK_GAMES`; `GAME_FLAGS.superposition` on) | 2026-11-22 |

## Flagged off (reachable once the flag flips)

Not active duty today, but intentionally kept. Do **not** prompt for deprecation; the flag
is the decision.

| Route / surface | Flag | Entry chain once on |
|---|---|---|
| `/friends/challenges`, `/friends/challenges/history`, `/friends/challenges/:challengeId` | `studyChallenge` | Menu popover → Challenges |
| `/voice`, `/voice/:sessionId` | `voiceAssistant` | Menu popover → Voice |
| Routed game pages (`src/games/registry.ts`: `/games/word-search`, `/games/match-speed`) | `standaloneGames` | none today: the Games hub was deleted 2026-11-06. Both games run as flp breaks inside td. (Bubble Match, Hydra Bubbles and Bucket Drop, which had no break, were archived 2026-11-23 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md).) |

## Orphans (no entry point; awaiting a decision)

Pages with a route but no way to reach them from td. Record the user's decision here
(deprecate / archive / wire up / keep as a URL-only tool).

| Route | Page | Finding | Decision |
|---|---|---|---|

`/font-lab` (FontLabPage) was deleted 2026-11-23 by owner decision.
