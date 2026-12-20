import { STREAK_RETENTION_MINUTES } from "../server/contracts/wire";

export const API_BASE_URL = import.meta.env.MODE === 'production'
  ? ''
  : 'http://localhost:5000';

// Minute Points Configuration
// Matched as path prefixes (see useMinutePoints) so parameterized child routes
// like `/discover/sort/:language` are covered automatically.
// Pages that accrue minute points, matched as PATH PREFIXES (the page itself and
// everything under it). Only STUDY surfaces belong here — a screen where the learner
// is working through cards, text or a game board. Browsing and menu screens
// deliberately do not accrue: the hubs (Menu, Games), the Deck Tower's own browsing
// screens and the card lists. They still show the header flame, in
// its grey idle state, which is the honest answer to "am I earning right now?" — see
// MinutePointsFireBadge / PageHeader.
//
// ── The card detail pages and the whole dictionary ARE study surfaces (2026-09-04) ──
// `/flashcards/card` (the saved-card cdp) and `/dictionary` (the search page, whose
// results open in the eip sheet) accrue. A cdp is where a learner reads the
// definition, the breakdown, the example sentences and the comparison of a word — the
// same reading the eip does on the flp, which has always earned. Looking a word up and
// reading what comes back is studying; the line this list draws is study vs. NAVIGATION,
// and neither is a place you merely pick from a list.
//
// `/dictionary` is a PREFIX. It used to cover a second route, the read-only dictionary
// cdp at `/dictionary/card/:word` (deleted 2026-11-10); today it matches only the search
// page. Add a browse-shaped route under `/dictionary` and this prefix would wrongly admit
// it — move it to the EXACT list below at that point.
//
// This is also what makes the COMPARE sheet earn. Compare has no route of its own
// (docs/WORD_COMPARE_FEATURE.md — it is a panel raised over the page you are on), so it
// cannot be listed here; it earns because every surface that can open it now accrues —
// the flp, the acp, the Dictionary page and td's card view. Anything that later hosts the compare sheet from a
// non-earning page would break that, so keep the two lists in step.
//
// Every eligible page STARTS ACTIVE on entry (user, 2026-12-12; useMinutePoints), then
// stays active only on interaction (`useActivityDetection`, 15s window): a page opened and
// left untouched earns at most one window.
//
// ⚠️ NOT '/flashcards' — the study surfaces are named one at a time rather than by a
// parent prefix, so a future browse screen under it does not silently start earning.
//
// The flp is not on this list: it runs only inside the Deck Tower at `/` (a menu, which
// must not earn), and earns through a study-surface CLAIM while a session is up
// (src/minutePoints/studySurface.ts). td's card view (a saved card's detail, which had the
// `/flashcards/card` route until 2026-11-23) earns through the same claim while it is open. The four break-only games (Speed Reading, Memory
// Map, Writing Grid, Superposition) have no route of their own any more; they earn as
// part of that same flp session.
export const MINUTE_POINTS_ELIGIBLE_PAGES = [
  '/dictionary',
  '/reader',
  // Adventures' story pages earn like the Reader (docs/CYOA_FEATURE.md § 8); their list is
  // the Reader's Adventures collection, under '/reader'.
  '/adventures',
  '/discover/sort',
  '/games/word-search',
  '/games/match-speed',
  // The Writing Notebook (docs/WRITING_NOTEBOOK.md) — handwriting practice, not a game.
  '/flashcards/writing/notebook',
  // Imposter (docs/IMPOSTER_GAME.md § 6). Earns ONLY during an active game: ImposterPage holds
  // setMinutePointsPaused(true) in the lobby, queue and open room, and pulses activity
  // (minutePoints/activityPulse) during a game, where a player may only watch and read.
  '/imposter',
  // Launch (docs/LAUNCH_GAME.md § 5). Earns only during a duel, by the same pause + pulse.
  '/launch-duel'
];

// Subset of eligible pages that should start accruing time on entry, WITHOUT
// waiting for the user's first interaction. Games are often studied passively
// for a few seconds (reading a word-search board / bubble field) before the
// first tap, so we mark the user active on mount. Non-game eligible pages
// (flashcards, reader) still require an interaction to start, which avoids
// farming minute points by merely opening a page and walking away.
//
// ⚠️ REDUNDANT since 2026-12-12: useMinutePoints now starts EVERY eligible page active on
// entry, so this list no longer changes behaviour and nothing in the hook reads it. Kept
// only until it is deleted along with eligibility.ts → isMinutePointsAutoActivePath.
export const MINUTE_POINTS_AUTO_ACTIVE_PAGES = [
  '/games'
];

export const MINUTE_POINTS_CONFIG = {
  MILLISECONDS_PER_POINT: 60000, // 60 seconds = 1 minute point
  ACTIVITY_WINDOW_MS: 15000,
  ACTIVITY_TIMEOUT_MS: 15000,
  ANIMATION_DURATION_MS: 600,
};

// Streak Configuration
export const STREAK_CONFIG = {
  // Shared with the server via the wire contract (server/contracts/wire.ts →
  // STREAK_RETENTION_MINUTES, the `lit` floor of the progress brackets). The old
  // VITE_STREAK_RETENTION_MINUTES override was dropped: the server and the cron SQL
  // never read it, so setting it only made the client disagree with them.
  RETENTION_MINUTES: STREAK_RETENTION_MINUTES,
  // Mirror of server STREAK_CONFIG.PENALTY_SCHEDULE_MINUTES: escalating penalty
  // (minutes) by consecutive full days below the threshold; the 7th+ missed day
  // takes the whole remaining balance. Keep in sync with server/constants.ts and
  // database/cron/expire-stale-streaks.sql.
  PENALTY_SCHEDULE_MINUTES: [3, 15, 30, 60, 90, 120],
  // Mirror of server STREAK_CONFIG.CHECKPOINT_MINUTES. No penalty may take the NET
  // balance below the highest multiple of 1440 (24 h) at or under it; below the
  // first checkpoint a balance can still reach 0.
  CHECKPOINT_MINUTES: 1440,
};
