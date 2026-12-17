-- Migration 220: guest accounts — `users."claimedAt"`.
--
-- See docs/GUEST_MODE.md.
--
-- THE MODEL (owner, 2026-12-16): the login screen's "Continue as guest" creates a real
-- `users` row with NO way to sign back in (no email, no phone, no password). Its only key is
-- the refresh-token cookie on the device it was made on. Signing up from that session FILLS
-- IN the same row (sets the channel, username, password …) and stamps `claimedAt`, so every
-- card, mark and minute point the guest earned is already in place: nothing is copied.
--
--   "claimedAt" IS NULL      → a guest account
--   "claimedAt" IS NOT NULL  → a real account; the moment it got a way to sign in
--
-- DEFAULT now(), NOT NULL-able: every INSERT that does not mention the column is a real
-- account. That keeps this migration safe to auto-run BEFORE the new code is deployed — the
-- old `UserService.createUser` never names the column and still produces claimed rows that
-- satisfy the constraint below. Only `UserService.createGuest` writes an explicit NULL.
--
-- Existing rows are backfilled to "createdAt" (a TIMESTAMP WITHOUT TIME ZONE written by
-- now() in the database's UTC session, hence AT TIME ZONE 'UTC'): every account that exists
-- today was a real sign-up.
--
-- Idempotent: safe to re-run.

-- Add + backfill in one DO block, so the backfill runs ONLY on the run that adds the column.
-- A re-run must not touch it again: by then a claimed guest legitimately has
-- "claimedAt" > "createdAt", and resetting it would erase when the guest signed up.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_name = 'users' AND column_name = 'claimedAt'
  ) THEN
    ALTER TABLE users ADD COLUMN "claimedAt" timestamptz DEFAULT now();
    UPDATE users SET "claimedAt" = "createdAt" AT TIME ZONE 'UTC' WHERE "createdAt" IS NOT NULL;
  END IF;
END $$;

-- A real account still needs a channel (the rule migration 188 introduced); a guest must
-- have NO credential at all — an email, phone or password on an unclaimed row would mean a
-- half-finished claim, which UserService.claimGuest never writes (it sets everything,
-- "claimedAt" included, in one UPDATE).
ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_has_channel;
ALTER TABLE users ADD CONSTRAINT chk_users_has_channel
  CHECK ("claimedAt" IS NULL OR email IS NOT NULL OR phone IS NOT NULL);

ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_guest_has_no_credentials;
ALTER TABLE users ADD CONSTRAINT chk_users_guest_has_no_credentials
  CHECK ("claimedAt" IS NOT NULL OR (email IS NULL AND phone IS NULL AND password IS NULL));

-- The hourly guest cleanup (database/cron/delete-dead-guests.sql) and every social read that
-- excludes guests filter on "claimedAt" IS NULL; guests are expected to be a small, churning
-- slice of the table, so a partial index keeps the cleanup's scan to them alone.
CREATE INDEX IF NOT EXISTS idx_users_guests ON users ("createdAt") WHERE "claimedAt" IS NULL;
