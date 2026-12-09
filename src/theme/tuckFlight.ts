/**
 * tuckFlight — the app's "tuck into a button / shoot back out of it" motion: an element
 * SHRINKS and FLIES into a button's centre (a small wind-up, then an accelerating dive,
 * fading only at the end) and later shoots back OUT of it, overshooting into place.
 *
 * Born as td's menu row tucking into the header's menu toggle (TowerMenuRow § TUCKING);
 * moved here (2026-12-08) when Sentence Tiles' judge-limit popup took the same motion
 * from its header counter, so the two read as one gesture.
 *
 * Layer: theme (motion tokens). Pure constants — each caller measures its own flight
 * (Web Animations API at the flight's START, so it aims at where the button is now).
 *
 * Depended on by: src/features/deckTower/TowerMenuRow.tsx, towerMenuShared.ts (→ `towerMenuTuckMs`),
 * src/features/sentenceTiles/SentenceTilesJudgeLimitPopup.tsx.
 * Docs: docs/DECK_TOWER.md § "The menu row"; docs/SENTENCE_TILES_GAME.md § "Pages" (the judge counter).
 */

/** One flight INTO the button, ms. */
export const TUCK_MS = 300;
/** One flight back OUT of the button, ms — longer, for the overshoot to settle. */
export const SHOOT_OUT_MS = 440;
/** The delay between one element's flight and the next one's, ms (a row of several). */
export const FLIGHT_STAGGER_MS = 50;
/** An element's scale at the button's centre: small enough to vanish into a ~46px button. */
export const TUCK_SCALE = 0.15;
/** Into the button: a slight wind-up away from it (y < 0), then an accelerating dive. */
export const TUCK_EASE = "cubic-bezier(0.6, -0.2, 0.85, 0.35)";
/** Out of the button: fast, overshooting its place a little, then settling. */
export const SHOOT_OUT_EASE = "cubic-bezier(0.2, 1.3, 0.4, 1)";
/** How far into the flight in an element stays opaque before it fades into the button. */
export const TUCK_FADE_FROM = 0.6;
/** How far into the flight out an element has fully faded in. */
export const SHOOT_OUT_FADE_TO = 0.25;
