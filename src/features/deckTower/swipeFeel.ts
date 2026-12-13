/**
 * swipeFeel — the horizontal swipe's sensitivity, shared by every left/right swipe on the
 * Deck Tower page so they all take the same finger travel: td's world swipe
 * (DeckTowerPage → `worldSwipe`) and the home screen's swipe that throws its platform away
 * (home/HomeStage.tsx → `platformSwipe`). Both run on `src/hooks/useSwipeCommit.ts`.
 *
 * Layer: feature page logic (src/features/deckTower), constants only.
 * Docs: docs/DECK_TOWER.md § Worlds, docs/HOME_SCREEN.md § "Swiping the platform away".
 */

/**
 * A swipe commits past this fraction of the stage's width (or on a flick)…
 * Measured in FINGER travel, so `DRAG_FOLLOW` changes how far the scene has moved by
 * then, not how far the finger has to go.
 */
export const WORLD_SWIPE_FRACTION = 0.18;
/** …but never less than this many px. */
export const WORLD_SWIPE_MIN_PX = 48;
/**
 * How far the dragged thing moves per px of finger travel while a swipe is held: slightly
 * MORE than the finger, so it feels light to throw.
 */
export const DRAG_FOLLOW = 1.15;

/** The finger travel that commits a swipe on a stage `widthPx` wide (`useSwipeCommit`'s `threshold`). */
export function swipeCommitThreshold(widthPx: number): number {
    return Math.max(WORLD_SWIPE_MIN_PX, widthPx * WORLD_SWIPE_FRACTION);
}
