/**
 * homeShownAt — when a launch last opened on the home screen, saved on the device so the home
 * does not come back on every cold start (docs/HOME_SCREEN.md § "The launch cooldown").
 *
 * A phone often drops a backgrounded web app from memory, so "once per cold start" alone put the
 * home in front of a learner who had only switched apps for a moment. Keyed by user, like the
 * saved Mastered count: a second account on the device has its own cooldown.
 *
 * index.html's #boot-sky-script repeats this rule (key, length, comparison) because it runs
 * before any bundle; src/components/bootCover/__tests__/bootSkyPrepaint.test.ts keeps them in step.
 *
 * Layer: shared utility (`src/utils/`). Depended on by:
 * src/features/deckTower/home/homeLaunch.ts (`homeShowsFor`, `markHomeShown`).
 */

/** How long after a launch showed the home before another launch may show it (owner, 2026-12-19). */
export const HOME_COOLDOWN_MS = 6 * 60 * 60 * 1000;

const keyFor = (userId: string) => `deckTower.homeShownAt.${userId}`;

/** Whether a launch showed this user the home less than `HOME_COOLDOWN_MS` ago. */
export function homeCoolingDown(userId: string, now: number = Date.now()): boolean {
    try {
        const raw = localStorage.getItem(keyFor(userId));
        if (raw === null) return false;
        // A corrupt stamp gives NaN, and one from the future (the device clock was set back) a
        // negative age: both read as "not cooling", so a bad stamp can never hide the home for good.
        const age = now - Number(raw);
        return age >= 0 && age < HOME_COOLDOWN_MS;
    } catch {
        return false; // Storage unavailable: no cooldown.
    }
}

/** Start the cooldown: a launch has just opened on the home. */
export function saveHomeShownAt(userId: string, now: number = Date.now()): void {
    try {
        localStorage.setItem(keyFor(userId), String(now));
    } catch {
        // Storage full or unavailable: the next launch simply shows the home again.
    }
}
