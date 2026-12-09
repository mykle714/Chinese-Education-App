/**
 * savedMasteredCount — the home screen's Mastered count, saved on the device so the home can
 * stand its tower at once on a cold start (docs/HOME_SCREEN.md § "The saved count").
 *
 * The figure is the learner's core-bar Mastered cards summed over ALL languages (owner,
 * 2026-12-08), so it is keyed by user only: a language switch does not change the home's
 * tower, while a second account on the same device never borrows another's.
 *
 * The count does not have to be exact (owner, 2026-12-07): the home draws the SAVED figure,
 * and every successful server read overwrites it, so it is at most one session behind.
 *
 * Layer: shared utility (`src/utils/`). Depended on by:
 * src/features/deckTower/home/useHomeMasteredCount.ts (`saveHomeMasteredCount`),
 * src/features/deckTower/DeckTowerPage.tsx (`readSavedHomeMasteredCount`).
 */

// A new key, not the old per-language `deckTower.savedMasteredCount.<userId>.<language>`: that
// held one language's count, and reading it as the all-languages figure would be wrong.
const keyFor = (userId: string) => `deckTower.savedMasteredCountAllLanguages.${userId}`;

/** The saved count, or null when this device has none (or storage is unavailable / corrupt). */
export function readSavedHomeMasteredCount(userId: string): number | null {
    try {
        const raw = localStorage.getItem(keyFor(userId));
        if (raw === null) return null;
        const n = Number(raw);
        // Anything that is not a whole, non-negative count reads as "none saved".
        return Number.isInteger(n) && n >= 0 ? n : null;
    } catch {
        return null; // Storage unavailable (private mode): behave as a device with nothing saved.
    }
}

/** Overwrite the saved count with a figure the server just returned. */
export function saveHomeMasteredCount(userId: string, count: number): void {
    try {
        localStorage.setItem(keyFor(userId), String(count));
    } catch {
        // Storage full or unavailable: the next launch simply finds nothing saved and skips the home.
    }
}
