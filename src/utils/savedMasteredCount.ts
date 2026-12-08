/**
 * savedMasteredCount — the learner's main-world (core) Mastered count, saved on the device
 * so the home screen can stand its tower at once on a cold start (docs/HOME_SCREEN.md
 * § "The saved count").
 *
 * The count does not have to be exact (owner, 2026-12-07): the home draws the SAVED figure,
 * and every successful server read (useMasteredCounts) overwrites it, so it is at most one
 * session behind. Keyed by user AND language, so a second account or a language switch on
 * the same device never borrows another deck's tower.
 *
 * Layer: shared utility (`src/utils/`) — written by the shared hook useMasteredCounts, read
 * by the Deck Tower page, so it cannot live under `features/` (docs/FRONTEND_LAYERING.md).
 * Depended on by: src/hooks/useMasteredCounts.ts (`saveCoreMasteredCount`),
 * src/features/deckTower/DeckTowerPage.tsx (`readSavedCoreMasteredCount`).
 */

const keyFor = (userId: string, language: string) => `deckTower.savedMasteredCount.${userId}.${language}`;

/** The saved core Mastered count, or null when this device has none (or storage is unavailable / corrupt). */
export function readSavedCoreMasteredCount(userId: string, language: string): number | null {
    try {
        const raw = localStorage.getItem(keyFor(userId, language));
        if (raw === null) return null;
        const n = Number(raw);
        // Anything that is not a whole, non-negative count reads as "none saved".
        return Number.isInteger(n) && n >= 0 ? n : null;
    } catch {
        return null; // Storage unavailable (private mode): behave as a device with nothing saved.
    }
}

/** Overwrite the saved count with a figure the server just returned. */
export function saveCoreMasteredCount(userId: string, language: string, count: number): void {
    try {
        localStorage.setItem(keyFor(userId, language), String(count));
    } catch {
        // Storage full or unavailable: the next launch simply finds nothing saved and skips the home.
    }
}
