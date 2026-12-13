/**
 * skyCueFloat — the shared float clock of td's white sky cues: the CardsCue (bobbing
 * down) here, and the globe's enter hint (home/HomeEnterHint). One period, one page clock, so
 * every cue moves in step however far apart they mounted.
 *
 * Lives in its own module so the cue components export only components
 * (react-refresh/only-export-components).
 *
 * Depended on by: CardsCue.tsx, home/HomeEnterHint.tsx. Docs: docs/DECK_TOWER.md § "Worlds",
 * § "The cards page" → "The cards cue".
 */

/** One full drift out (or down) and back, ms. */
export const FLOAT_MS = 2800;

/**
 * A negative `animation-delay` that puts this mount's float on a shared page clock:
 * whenever a cue mounts (a world change can mount one edge's arrow apart from the
 * other's), its cycle is at the same phase as every other cue's — `performance.now()`
 * mod FLOAT_MS — so they always move together.
 */
export const floatPhaseDelay = () => `-${Math.round(performance.now() % FLOAT_MS)}ms`;
