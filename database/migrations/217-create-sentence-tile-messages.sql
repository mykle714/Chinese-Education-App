-- Migration 217: Sentence Tiles chat — free-text messages between the two players of a game.
--
-- Design: docs/SENTENCE_TILES_GAME.md § "Chat" (table approved by the owner 2026-12-12).
-- Code: server/dal/implementations/SentenceTilesDAL.ts (insertMessage, listMessages,
-- latestMessageId, countMessages), server/services/SentenceTilesService.ts → sendMessage,
-- server/contracts/sentenceTiles.ts → SentenceTilesChatMessageView.
--
-- One row per message. Players may post while the game is `draft`, `pending` or `active`; once
-- it ends the thread is read-only (enforced in the service, not here). A draft's messages are
-- the challenger's note to go with the challenge: the opponent sees them once it is sent, and
-- an unsent draft's hard delete takes them with it (the CASCADE below). A message does NOT bump
-- sentence_tile_games.version: that column is the optimistic lock for moves (§ Concurrency),
-- so an opponent's message mid-judge would otherwise 409 a play. The heartbeat instead
-- compares the newest message id alongside the version (`?chatSince=`).
--
-- Unread state is per device (localStorage on the client), so nothing here tracks reads.
--
-- Per-user data: NOT on /data-ppe-to-dev's pull list.
-- Additive: safe to auto-run by migrate.sh ahead of the new code (old code never reads it).

CREATE TABLE IF NOT EXISTS sentence_tile_messages (
    id          bigserial   PRIMARY KEY,
    "gameId"    uuid        NOT NULL REFERENCES sentence_tile_games(id) ON DELETE CASCADE,
    -- The sender.
    "userId"    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    -- Trimmed by the service; the cap mirrors SENTENCE_TILES_CHAT_MAX_CHARS.
    body        text        NOT NULL CHECK (char_length(body) BETWEEN 1 AND 300),
    "createdAt" timestamptz NOT NULL DEFAULT now()
);

-- The thread read (ORDER BY id) and the heartbeat's MAX(id) both scan by game.
CREATE INDEX IF NOT EXISTS sentence_tile_messages_game_idx ON sentence_tile_messages ("gameId", id);
