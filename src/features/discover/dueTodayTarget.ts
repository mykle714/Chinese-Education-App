/**
 * dueTodayTarget — the numbers behind acp's due-today prompt lines
 * (docs/SORT_CARDS_REQUIREMENTS.md § 5.4):
 *
 *   - the GOAL: sort at least `DUE_TODAY_TARGET − cards due today` cards, so the learner has
 *     about 25 cards due at the start of the day;
 *   - the WARNING: cards due today are at or over `DUE_TODAY_WARN_AT` (on arrival, or after a
 *     counted sort) — stop adding.
 *
 * "Due today" = the core world's OFF-COOLDOWN cards in all four utcm bands (the Deck
 * Tower's Learning-deck figure, `flpReadyCountsByBand`) + the cooling cards that come off
 * cooldown before the next 04:00 local reset (the app's day boundary), + the cards sorted
 * into Unfamiliar / Target / Comfortable on this visit. A Mastered sort does NOT count
 * (owner, 2026-11-14) — it starts a 180-day cooldown and never joins today's stack.
 *
 * LAYER: acp feature logic — pure, no React, no clock reads (callers pass `now`).
 * Depended on by: useDueTodayPrompt.ts, src/__tests__/dueTodayTarget.test.ts.
 */
import type { FlpUpcomingRelease } from "../../../server/contracts/flpReadiness";
import type { SortBucket } from "./starterPacksApi";

/** The due-today count the goal counts up to: about 25 cards due at the start of the day. */
export const DUE_TODAY_TARGET = 25;

/** A due-today count at or above this raises the "don't add too many" warning. */
export const DUE_TODAY_WARN_AT = 40;

/** The local hour the study day turns over (the app-wide 04:00 boundary: streaks, focus mode). */
export const STUDY_DAY_START_HOUR = 4;

/**
 * The acp bins whose sorts add to the due-today count: Unfamiliar, Target, Comfortable. Mastered
 * (`already-learned`) is left out by owner decision (2026-11-14).
 */
export const DUE_TODAY_COUNTED_BUCKETS: ReadonlySet<SortBucket> = new Set<SortBucket>(["library", "target", "comfortable"]);

/**
 * Epoch ms of the next 04:00 local after `now` (strictly after: at 04:00:00 exactly, the
 * NEXT day's). Uses calendar arithmetic (`setDate`), not `+ 24h`, so a DST change in
 * between still lands on 04:00 wall-clock time.
 */
export function nextStudyDayStart(now: number): number {
    const boundary = new Date(now);
    boundary.setHours(STUDY_DAY_START_HOUR, 0, 0, 0);
    if (boundary.getTime() <= now) boundary.setDate(boundary.getDate() + 1);
    return boundary.getTime();
}

/**
 * The due-today count as it stood on arrival: every off-cooldown card (all bands) plus each
 * cooling card released before the next 04:00. `upcoming` is the server's 24 h release
 * schedule, which always covers the time to the next 04:00 (at most 24 h away).
 */
export function countDueToday(
    counts: Record<string, number>,
    upcoming: readonly FlpUpcomingRelease[],
    now: number,
): number {
    const readyNow = Object.values(counts).reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);
    const boundary = nextStudyDayStart(now);
    const releasedToday = upcoming.filter((r) => r.readyAt > now && r.readyAt < boundary).length;
    return readyNow + releasedToday;
}

/** How many of this visit's sorts count toward the due-today count, from acp's per-bin session decks. */
export function countedSessionSorts(sessionDecks: Record<string, readonly unknown[]>): number {
    let n = 0;
    for (const [bucket, cards] of Object.entries(sessionDecks)) {
        if (DUE_TODAY_COUNTED_BUCKETS.has(bucket as SortBucket)) n += cards.length;
    }
    return n;
}

export interface DueTodayState {
    /** Cards due today, including this visit's counted sorts. */
    total: number;
    /** Cards still to sort to reach DUE_TODAY_TARGET; 0 once reached. */
    toGo: number;
    /** Today's deck has reached DUE_TODAY_WARN_AT. */
    overWarnLine: boolean;
}

export function dueTodayState(arrivalDueToday: number, countedSorts: number): DueTodayState {
    const total = arrivalDueToday + countedSorts;
    return { total, toGo: Math.max(0, DUE_TODAY_TARGET - total), overWarnLine: total >= DUE_TODAY_WARN_AT };
}

// ── Copy (drafts — the owner will edit these) ────────────────────────────────────────

/** The goal line. On arrival it names the minimum; once sorting, it counts down. */
export function dueTodayGoalCopy(toGo: number, sortedSoFar: number): string {
    const cards = toGo === 1 ? "card" : "cards";
    return sortedSoFar === 0
        ? `Sort at least ${toGo} new ${cards} to reach ${DUE_TODAY_TARGET} due today.`
        : `${toGo} more ${cards} to reach ${DUE_TODAY_TARGET} due today.`;
}

/**
 * The warning line. A learner who ARRIVES at or over the line (nothing sorted yet) is told
 * they need not add any; one who sorted their way over it is told to slow down.
 */
export function dueTodayWarningCopy(total: number, sortedSoFar: number): string {
    return sortedSoFar === 0
        ? `You already have ${total} cards due today. You don't need to add any more.`
        : `You have ${total} cards due today. Adding many more may be hard to keep up with.`;
}

/**
 * The due-today line for acp's sky prompt, or null when the count sits in the target band
 * (DUE_TODAY_TARGET ≤ due today < DUE_TODAY_WARN_AT) — the caller then shows the plain
 * "Rate each card 1–4" prompt. The warning wins over the goal (they cannot both hold
 * while DUE_TODAY_TARGET ≤ DUE_TODAY_WARN_AT, but the order states the rule).
 */
export function dueTodayPromptCopy(state: DueTodayState, sortedSoFar: number): string | null {
    if (state.overWarnLine) return dueTodayWarningCopy(state.total, sortedSoFar);
    if (state.toGo > 0) return dueTodayGoalCopy(state.toGo, sortedSoFar);
    return null;
}
