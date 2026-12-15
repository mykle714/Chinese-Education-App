-- Migration 219: the follow graph — `follows` + `user_blocks` — replacing `friendships`.
--
-- See docs/FOLLOW_FEATURE.md (now the follow system; the file kept its name).
--
-- THE MODEL (user, 2026-12-14):
--   * A follow is ONE-WAY and INSTANT — no request, no approval. A row (follower → followee)
--     exists exactly while the follower follows the followee. Unfollowing deletes it.
--   * A block is ONE-WAY in storage and SYMMETRIC in effect. Blocking removes any follow
--     between the pair in both directions, stops the blocked user from following the
--     blocker, hides each from the other's search, profile reads and leaderboard, and
--     forbids Sentence Tiles / Study Challenge between them (ending any in flight).
--     Those effects are FollowsService policy; this file only stores the facts.
--
-- TWO TABLES, NOT ONE `user_relations (kind)` TABLE: a pair can legitimately hold a follow
-- and never a block at the same time (blocking deletes the follows), and two narrow tables
-- make that a service invariant over two plain primary keys rather than a kind filter on
-- every read.
--
-- EXPAND ONLY. `friendships` (migration 138) and `users."friendCode"` (migration 187) are
-- left in place for the old code that runs until the containers are rebuilt; they are
-- dropped by a later CONTRACT migration (docs/DEFERRED_WORK.md, "friendships +
-- friendCode drop"). A friendship created by the old code between this migration and the
-- rebuild is NOT carried over — acceptable on PPE (no customers), and re-running the
-- INSERTs below by hand picks it up (they are idempotent).
--
-- Idempotent: safe to re-run.

CREATE TABLE IF NOT EXISTS follows (
  -- Who follows. CASCADE: deleting an account removes its edges.
  "followerId"  uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Who is followed.
  "followeeId"  uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "createdAt"   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("followerId", "followeeId"),
  CONSTRAINT follows_no_self CHECK ("followerId" <> "followeeId")
);

-- The PK serves "who do I follow" (leading column). This serves "who follows me" — the
-- Followers list.
CREATE INDEX IF NOT EXISTS follows_followee_idx ON follows ("followeeId", "createdAt" DESC);

CREATE TABLE IF NOT EXISTS user_blocks (
  -- Who blocked. Only the blocker may lift it (Settings → Blocked accounts).
  "blockerId"  uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Who is blocked. Never told.
  "blockedId"  uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "createdAt"  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("blockerId", "blockedId"),
  CONSTRAINT user_blocks_no_self CHECK ("blockerId" <> "blockedId")
);

-- "Has anyone blocked me" — read from the blocked side by search and the pair check.
CREATE INDEX IF NOT EXISTS user_blocks_blocked_idx ON user_blocks ("blockedId");

-- ── Carry-over from `friendships` ──────────────────────────────────────────────────────
-- An ACCEPTED friendship becomes a MUTUAL follow (two rows), so nobody's board changes.
-- "createdAt" is the accept time, i.e. when the two started following each other.
INSERT INTO follows ("followerId", "followeeId", "createdAt")
SELECT "requesterId", "addresseeId", COALESCE("respondedAt", "createdAt")
  FROM friendships WHERE status = 'accepted'
ON CONFLICT DO NOTHING;

INSERT INTO follows ("followerId", "followeeId", "createdAt")
SELECT "addresseeId", "requesterId", COALESCE("respondedAt", "createdAt")
  FROM friendships WHERE status = 'accepted'
ON CONFLICT DO NOTHING;

-- A PENDING request becomes requester → addressee: the requester already wanted to follow.
INSERT INTO follows ("followerId", "followeeId", "createdAt")
SELECT "requesterId", "addresseeId", "createdAt"
  FROM friendships WHERE status = 'pending'
ON CONFLICT DO NOTHING;

-- The per-pair Study Challenge opt-outs (migration 148) are NOT carried over: the general
-- block replaces them, and turning "no challenges with this friend" into a full block
-- would remove follows the user never asked to remove. Study Challenge is flagged off and
-- the flags had no UI (the profile page that set them was deleted 2026-11-13).
