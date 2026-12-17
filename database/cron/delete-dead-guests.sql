-- Hourly guest cleanup (PPE only). See docs/GUEST_MODE.md § Cleanup.
--
-- A GUEST account (users."claimedAt" IS NULL, migration 220) has no email, phone or password.
-- Its ONLY key is a refresh token, held as an HttpOnly cookie on the device that made it. So
-- the moment a guest has no usable refresh token left, nobody can ever reach it again — not
-- the learner, not support — and it is deleted. No idle-days threshold is needed: this is
-- exact, not a guess about abandonment.
--
-- A guest loses its last usable token by:
--   * 180 days without opening the app (UserService REFRESH_TOKEN_TTL_MS; every visit rotates
--     the token into a fresh 180 days, so an active guest never expires);
--   * logging out, or signing in to another account on that device
--     (UserService.retireGuestLeftBehind revokes every token it has);
--   * the refresh-token reuse check burning the whole family (UserService.rotateRefreshToken).
-- A guest whose cookie was merely CLEARED on the device (site data wiped, private window
-- closed) still has an unexpired token in the table, so it waits out the 180 days.
--
-- THE 1-HOUR GRACE on "createdAt": UserService.createGuest inserts the row and the controller
-- issues its first refresh token in a separate statement. A run landing between the two would
-- see a guest with no token. An hour is far longer than that gap.
--
-- Deleting a user cascades through every per-user table (the FKs onto users are ON DELETE
-- CASCADE, a handful SET NULL — none blocks the delete), refresh_tokens included.
--
-- Idempotent, one statement, one transaction. Reports how many rows it removed.

\set ON_ERROR_STOP on

SELECT now() AS run_at \gset
\echo '[delete-dead-guests]' :run_at

WITH dead AS (
  DELETE FROM users u
   WHERE u."claimedAt" IS NULL
     AND u."createdAt" < (now() AT TIME ZONE 'UTC') - interval '1 hour'
     AND NOT EXISTS (
           SELECT 1 FROM refresh_tokens t
            WHERE t."userId" = u.id
              AND t."revokedAt" IS NULL
              AND t."expiresAt" > now())
  RETURNING u.id
)
SELECT count(*) AS guests_deleted FROM dead;
