/**
 * activityPulse — let a page count as "active" for minute points without a tap.
 *
 * Minute points stop after 15 s with no input (useMinutePoints → ACTIVITY_TIMEOUT_MS). A few
 * surfaces are legitimately studied by WATCHING: in the Imposter game a player may only read the
 * board and chat for long stretches of an active game (docs/IMPOSTER_GAME.md § 6). Such a page
 * calls `pulseMinutePointsActivity()` on an interval while its activity is real; the pulse is a
 * DOM event that useActivityDetection listens for beside click/keydown/touch, so it goes through
 * the same path (eligibility, the pause flag, suppression) as a tap.
 *
 * Callers: src/features/imposter/ImposterPage.tsx, src/features/launchDuel/LaunchDuelPage.tsx. Read by: src/hooks/useActivityDetection.ts.
 * Docs: docs/MINUTE_POINTS_SYSTEM.md.
 */
export const MINUTE_POINTS_ACTIVITY_EVENT = 'minutepoints:activity';

export function pulseMinutePointsActivity(): void {
    document.dispatchEvent(new Event(MINUTE_POINTS_ACTIVITY_EVENT));
}
