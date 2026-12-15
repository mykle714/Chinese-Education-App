/**
 * Copy helpers for the Follow tab (docs/FOLLOW_FEATURE.md).
 *
 * The error-message fallback, and the person rows' secondary line. (The request lists'
 * "Sent …" / "Received …" date lines went 2026-11-13, and the request lists themselves with
 * the follow system, 2026-12-14.)
 */

/**
 * User-facing message for a rejected follows API call.
 *
 * src/api/follows.ts already wraps every call in `withFallback`, so an ApiError arrives
 * carrying either the server's message ("You have blocked this account…") or that
 * fallback. `fallback` here only covers a non-Error rejection, which shouldn't happen but
 * must not render "[object Object]" if it does.
 */
export function followErrorMessage(err: unknown, fallback: string): string {
    return err instanceof Error && err.message ? err.message : fallback;
}

/**
 * A person row's secondary line on the Search / Following / Followers bodies: the @handle,
 * plus "Follows you" when they do — the one relationship fact the row's button doesn't
 * already say (the button says whether YOU follow THEM).
 */
export function followSecondaryLine(person: { username: string; followsViewer: boolean }): string {
    return person.followsViewer ? `@${person.username} · Follows you` : `@${person.username}`;
}
