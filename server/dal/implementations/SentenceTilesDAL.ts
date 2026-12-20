import type { PoolClient } from 'pg';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import type {
  ISentenceTilesDAL,
  SentenceTilesGameRow,
  SentenceTilesGameState,
  SentenceTilesMessageRow,
  SentenceTilesMoveRow,
  SentenceTilesPlayerIdentity,
  SentenceTilesTopicVerdictRow,
  SentenceTilesVerdictRow,
} from '../interfaces/ISentenceTilesDAL.js';
import { ValidationError } from '../../types/dal.js';

/** Every column of a `sentence_tile_games` row, in SentenceTilesGameRow's shape. */
const GAME_COLUMNS = `g.id, g.language, g."playerAId", g."playerBId", g.status, g."turnUserId", g.board,
  g."creditsA", g."creditsB", g."currentTopicId", g."scoreA", g."scoreB", g.version, g."judgeStartedAt",
  g."winnerId", g."matchLevel", g."createdAt", g."updatedAt", g."finishedAt"`;

const UNFINISHED = `('draft', 'pending', 'active')`;

/**
 * Every column of a `sentence_tile_moves` row, in SentenceTilesMoveRow's shape. The two bigint
 * ids come back from node-postgres as strings; cast so they are numbers (they go on the wire as
 * the move id the moves log asks for).
 */
const MOVE_COLUMNS = `id::int AS id, "gameId", "userId", "turnNumber", kind, placements, "lineWords", points,
  "verdictId"::int AS "verdictId", "topicId", "creditsSpent", "topicVerdictId"::int AS "topicVerdictId", "createdAt"`;

const TOPIC_VERDICT_COLUMNS = `id::int AS id, language, line, "topicId", "judgeVersion", rating, reason, model`;

/**
 * Every column of a `sentence_tile_verdicts` row the service reads, in SentenceTilesVerdictRow's
 * shape. `id` is a bigserial, which node-postgres returns as a string; cast so it is a number.
 */
/** Every column of a `sentence_tile_messages` row (migration 217); the bigserial id cast to a number. */
const MESSAGE_COLUMNS = `id::int AS id, "gameId", "userId", body, "createdAt"`;

const VERDICT_COLUMNS = `id::int AS id, language, line, legal, reason, "naturalPhrasing", "grammarTip", model, "judgeVersion"`;

/**
 * Persists Sentence Tiles (migration 204, docs/SENTENCE_TILES_GAME.md § "Data model").
 *
 * The jsonb board comes back already parsed by node-postgres and is written
 * with JSON.stringify + an explicit ::jsonb cast.
 *
 * Every method takes an optional PoolClient so the service can enlist it in a transaction —
 * the shape docs/BACKEND_LAYERING.md § 3 prescribes.
 */
export class SentenceTilesDAL implements ISentenceTilesDAL {
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

  /** Run `fn` on the caller's client when given one, otherwise on a pooled connection. */
  private async run<T>(client: PoolClient | undefined, fn: (c: PoolClient) => Promise<any>): Promise<T[]> {
    if (client) return ((await fn(client)).rows ?? []) as T[];
    return (await this.dbManager.executeQuery<T>(fn)).recordset;
  }

  private requireId(value: unknown, label: string): string {
    if (!value || typeof value !== 'string') throw new ValidationError(`${label} is required`);
    return value;
  }

  async lockUsers(userIds: string[], client: PoolClient): Promise<void> {
    // Sorted + de-duplicated so every caller takes the locks in the same order (no deadlock).
    // Seed 204 keeps this lock space apart from Study Challenge's (seed 0) on the same ids.
    for (const userId of [...new Set(userIds)].sort()) {
      this.requireId(userId, 'userId');
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text, 204))', [userId]);
    }
  }

  async lockMatchmaking(client: PoolClient): Promise<void> {
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended('sentence-tiles-matchmaking', 204))`);
  }

  async claimOpenSeat(userId: string, language: string, level: number, client: PoolClient): Promise<SentenceTilesGameRow | null> {
    this.requireId(userId, 'userId');
    // Longest-waiting first. "updatedAt" is when the opening was played: nothing else writes to
    // a game while its seat is open. SKIP LOCKED passes over a game being withdrawn right now.
    const { rows } = await client.query(
      `UPDATE sentence_tile_games AS g SET
         "playerBId" = $1, "turnUserId" = $1, status = 'active', version = g.version + 1, "updatedAt" = now()
       WHERE g.id = (
         SELECT o.id FROM sentence_tile_games o
         WHERE o."playerBId" IS NULL AND o.status = 'pending'
           AND o.language = $2 AND o."matchLevel" = $3
           AND o."playerAId" <> $1
           AND NOT EXISTS (
             SELECT 1 FROM user_blocks b
             WHERE (b."blockerId" = $1 AND b."blockedId" = o."playerAId")
                OR (b."blockerId" = o."playerAId" AND b."blockedId" = $1))
           -- One open game per pair.
           AND NOT EXISTS (
             SELECT 1 FROM sentence_tile_games p
             WHERE p.status IN ('pending', 'active')
               AND ((p."playerAId" = $1 AND p."playerBId" = o."playerAId")
                 OR (p."playerAId" = o."playerAId" AND p."playerBId" = $1)))
         ORDER BY o."updatedAt", o.id
         LIMIT 1
         FOR UPDATE OF o SKIP LOCKED
       )
       RETURNING ${GAME_COLUMNS}`,
      [userId, language, level]
    );
    return rows[0] ?? null;
  }

  async findOwnOpenSeat(userId: string, client: PoolClient): Promise<SentenceTilesGameRow | null> {
    this.requireId(userId, 'userId');
    const { rows } = await client.query(
      `SELECT ${GAME_COLUMNS} FROM sentence_tile_games g
       WHERE g."playerAId" = $1 AND g."playerBId" IS NULL AND g.status = 'pending'
       ORDER BY g."updatedAt" LIMIT 1`,
      [userId]
    );
    return rows[0] ?? null;
  }

  async findActiveSolo(userId: string, client: PoolClient): Promise<SentenceTilesGameRow | null> {
    this.requireId(userId, 'userId');
    const { rows } = await client.query(
      `SELECT ${GAME_COLUMNS} FROM sentence_tile_games g
       WHERE g."playerAId" = $1 AND g."playerBId" IS NULL AND g."matchLevel" IS NULL AND g.status = 'active'
       ORDER BY g."updatedAt" DESC LIMIT 1`,
      [userId]
    );
    return rows[0] ?? null;
  }

  async bestSoloScore(userId: string, excludeGameId: string): Promise<number | null> {
    this.requireId(userId, 'userId');
    const rows = await this.run<{ best: number | null }>(undefined, (c) =>
      c.query(
        `SELECT MAX("scoreA") AS best FROM sentence_tile_games
         WHERE "playerAId" = $1 AND "playerBId" IS NULL AND "matchLevel" IS NULL AND status = 'finished' AND id <> $2`,
        [userId, excludeGameId]
      )
    );
    return rows[0]?.best ?? null;
  }

  async countUnfinishedGames(userId: string, client?: PoolClient): Promise<number> {
    this.requireId(userId, 'userId');
    const rows = await this.run<{ n: number }>(client, (c) =>
      c.query(
        `SELECT count(*)::int AS n FROM sentence_tile_games
         WHERE ("playerAId" = $1 OR "playerBId" = $1) AND status IN ${UNFINISHED}
           AND NOT (status = 'draft' AND "playerBId" = $1)`,
        [userId]
      )
    );
    return rows[0]?.n ?? 0;
  }

  async countOpenGamesBetween(userA: string, userB: string, excludeGameId: string | null, client?: PoolClient): Promise<number> {
    this.requireId(userA, 'userA');
    this.requireId(userB, 'userB');
    const rows = await this.run<{ n: number }>(client, (c) =>
      c.query(
        `SELECT count(*)::int AS n FROM sentence_tile_games
         WHERE status IN ('pending', 'active')
           AND (("playerAId" = $1 AND "playerBId" = $2) OR ("playerAId" = $2 AND "playerBId" = $1))
           AND ($3::uuid IS NULL OR id <> $3::uuid)`,
        [userA, userB, excludeGameId]
      )
    );
    return rows[0]?.n ?? 0;
  }

  async cancelOpenGamesBetween(userA: string, userB: string, client: PoolClient): Promise<number> {
    this.requireId(userA, 'userA');
    this.requireId(userB, 'userB');
    // The same columns saveState writes on a finish, minus the board/racks (left as they
    // stood, so the game still reads back). `version` bumps so an in-flight judged play is
    // refused by its version check rather than landing on a cancelled game.
    const { rowCount } = await client.query(
      `UPDATE sentence_tile_games SET
         status = 'cancelled', "turnUserId" = NULL, "winnerId" = NULL,
         "finishedAt" = now(), version = version + 1, "judgeStartedAt" = NULL, "updatedAt" = now()
       WHERE status IN ${UNFINISHED}
         AND (("playerAId" = $1 AND "playerBId" = $2) OR ("playerAId" = $2 AND "playerBId" = $1))`,
      [userA, userB]
    );
    return rowCount ?? 0;
  }

  async deleteDrafts(challengerId: string, gameId: string | null, staleSeconds: number, client?: PoolClient): Promise<number> {
    this.requireId(challengerId, 'challengerId');
    // One statement, so the status check and the delete cannot be raced apart: a concurrent
    // opening play holds the row lock, and once it commits the row is 'pending' and no longer
    // matches. sentence_tile_moves rows (rejected attempts) go with it (ON DELETE CASCADE).
    const rows = await this.run<{ id: string }>(client, (c) =>
      c.query(
        `DELETE FROM sentence_tile_games
         WHERE "playerAId" = $1 AND status = 'draft'
           AND ($2::uuid IS NULL OR id = $2::uuid)
           AND ("judgeStartedAt" IS NULL OR "judgeStartedAt" < now() - make_interval(secs => $3))
         RETURNING id`,
        [challengerId, gameId, staleSeconds]
      )
    );
    return rows.length;
  }

  async insertGame(
    game: Pick<SentenceTilesGameRow, 'language' | 'playerAId' | 'playerBId' | 'turnUserId' | 'creditsA' | 'creditsB' | 'currentTopicId' | 'matchLevel'>,
    client: PoolClient
  ): Promise<SentenceTilesGameRow> {
    const { rows } = await client.query(
      `INSERT INTO sentence_tile_games AS g (language, "playerAId", "playerBId", "turnUserId", "creditsA", "creditsB", "currentTopicId", "matchLevel")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING ${GAME_COLUMNS}`,
      [
        game.language, game.playerAId, game.playerBId, game.turnUserId,
        game.creditsA, game.creditsB, game.currentTopicId, game.matchLevel,
      ]
    );
    return rows[0];
  }

  async findGame(id: string, client?: PoolClient, forUpdate = false): Promise<SentenceTilesGameRow | null> {
    this.requireId(id, 'id');
    const rows = await this.run<SentenceTilesGameRow>(client, (c) =>
      c.query(`SELECT ${GAME_COLUMNS} FROM sentence_tile_games g WHERE g.id = $1 ${forUpdate ? 'FOR UPDATE' : ''}`, [id])
    );
    return rows[0] ?? null;
  }

  async saveState(id: string, s: SentenceTilesGameState, client: PoolClient): Promise<SentenceTilesGameRow> {
    const { rows } = await client.query(
      `UPDATE sentence_tile_games AS g SET
         status = $2, "turnUserId" = $3, board = $4::jsonb, "creditsA" = $5, "creditsB" = $6,
         "currentTopicId" = $7, "scoreA" = $8, "scoreB" = $9, "winnerId" = $10,
         "finishedAt" = CASE WHEN $11 THEN now() ELSE g."finishedAt" END,
         version = g.version + 1, "judgeStartedAt" = NULL, "updatedAt" = now()
       WHERE g.id = $1
       RETURNING ${GAME_COLUMNS}`,
      [
        id, s.status, s.turnUserId, JSON.stringify(s.board), s.creditsA, s.creditsB,
        s.currentTopicId, s.scoreA, s.scoreB, s.winnerId, s.finished,
      ]
    );
    return rows[0];
  }

  async claimJudge(id: string, expectedVersion: number, staleSeconds: number, client?: PoolClient): Promise<boolean> {
    // One statement: the version check and the in-flight check cannot be raced apart.
    const rows = await this.run<{ id: string }>(client, (c) =>
      c.query(
        `UPDATE sentence_tile_games SET "judgeStartedAt" = now()
         WHERE id = $1 AND version = $2
           AND ("judgeStartedAt" IS NULL OR "judgeStartedAt" < now() - make_interval(secs => $3))
         RETURNING id`,
        [id, expectedVersion, staleSeconds]
      )
    );
    return rows.length > 0;
  }

  async releaseJudge(id: string, client?: PoolClient): Promise<void> {
    await this.run(client, (c) => c.query(`UPDATE sentence_tile_games SET "judgeStartedAt" = NULL WHERE id = $1`, [id]));
  }

  async listGamesForUser(userId: string, limit: number) {
    this.requireId(userId, 'userId');
    const rows = await this.run<SentenceTilesGameRow & { oppId: string | null; oppName: string | null; oppUsername: string | null }>(
      undefined,
      (c) =>
        c.query(
          `SELECT ${GAME_COLUMNS}, u.id AS "oppId", u.name AS "oppName", u.username AS "oppUsername"
           FROM sentence_tile_games g
           -- LEFT: an open stranger seat has no opponent yet, and a solo game never does.
           LEFT JOIN users u ON u.id = CASE WHEN g."playerAId" = $1 THEN g."playerBId" ELSE g."playerAId" END
           WHERE (g."playerAId" = $1 OR g."playerBId" = $1)
             -- A draft (no move played) is not a game yet: it is scrapped when the challenger
             -- leaves it, so no list shows it — not even the challenger's.
             AND g.status <> 'draft'
           ORDER BY (g.status IN ${UNFINISHED}) DESC, g."updatedAt" DESC
           LIMIT $2`,
          [userId, limit]
        )
    );
    return rows.map(({ oppId, oppName, oppUsername, ...game }) => ({
      game: game as SentenceTilesGameRow,
      opponent: { userId: oppId, name: oppName, username: oppUsername ?? '' },
    }));
  }

  async getPlayerIdentities(userIds: string[]): Promise<SentenceTilesPlayerIdentity[]> {
    return this.run<SentenceTilesPlayerIdentity>(undefined, (c) =>
      c.query(`SELECT id AS "userId", name, username FROM users WHERE id = ANY($1::uuid[])`, [userIds])
    );
  }

  async insertMove(
    m: Pick<SentenceTilesMoveRow, 'gameId' | 'userId' | 'turnNumber' | 'kind' | 'placements' | 'lineWords' | 'points'> &
      Partial<Pick<SentenceTilesMoveRow, 'verdictId' | 'topicId' | 'creditsSpent' | 'topicVerdictId'>>,
    client?: PoolClient
  ): Promise<number> {
    const rows = await this.run<{ id: number }>(client, (c) =>
      c.query(
        `INSERT INTO sentence_tile_moves ("gameId", "userId", "turnNumber", kind, placements, "lineWords", points, "verdictId",
           "topicId", "creditsSpent", "topicVerdictId")
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::text[], $7, $8, $9, $10, $11)
         RETURNING id::int AS id`,
        [
          m.gameId, m.userId, m.turnNumber, m.kind, m.placements ? JSON.stringify(m.placements) : null, m.lineWords, m.points,
          m.verdictId ?? null, m.topicId ?? null, m.creditsSpent ?? 0, m.topicVerdictId ?? null,
        ]
      )
    );
    return rows[0].id;
  }

  async listMoves(gameId: string, client?: PoolClient): Promise<SentenceTilesMoveRow[]> {
    return this.run<SentenceTilesMoveRow>(client, (c) =>
      c.query(`SELECT ${MOVE_COLUMNS} FROM sentence_tile_moves WHERE "gameId" = $1 ORDER BY id`, [gameId])
    );
  }

  async findMove(gameId: string, moveId: number): Promise<SentenceTilesMoveRow | null> {
    const rows = await this.run<SentenceTilesMoveRow>(undefined, (c) =>
      c.query(`SELECT ${MOVE_COLUMNS} FROM sentence_tile_moves WHERE "gameId" = $1 AND id = $2`, [gameId, moveId])
    );
    return rows[0] ?? null;
  }

  async countCompletedTurns(gameId: string, client?: PoolClient): Promise<number> {
    const rows = await this.run<{ n: number }>(client, (c) =>
      // Mirrors SENTENCE_TILES_NON_TURN_KINDS: a rejected line (and an old game's free swap) doesn't use a turn.
      c.query(`SELECT count(*)::int AS n FROM sentence_tile_moves WHERE "gameId" = $1 AND kind NOT IN ('rejected', 'swap')`, [gameId])
    );
    return rows[0]?.n ?? 0;
  }

  async findVerdict(language: string, line: string, judgeVersion: number): Promise<SentenceTilesVerdictRow | null> {
    const rows = await this.run<SentenceTilesVerdictRow>(undefined, (c) =>
      c.query(
        `SELECT ${VERDICT_COLUMNS} FROM sentence_tile_verdicts
         WHERE language = $1 AND line = $2 AND "judgeVersion" = $3`,
        [language, line, judgeVersion]
      )
    );
    return rows[0] ?? null;
  }

  async findVerdictById(id: number): Promise<SentenceTilesVerdictRow | null> {
    const rows = await this.run<SentenceTilesVerdictRow>(undefined, (c) =>
      c.query(`SELECT ${VERDICT_COLUMNS} FROM sentence_tile_verdicts WHERE id = $1`, [id])
    );
    return rows[0] ?? null;
  }

  async findLatestVerdict(language: string, line: string): Promise<SentenceTilesVerdictRow | null> {
    const rows = await this.run<SentenceTilesVerdictRow>(undefined, (c) =>
      c.query(
        `SELECT ${VERDICT_COLUMNS} FROM sentence_tile_verdicts
         WHERE language = $1 AND line = $2 ORDER BY "judgeVersion" DESC LIMIT 1`,
        [language, line]
      )
    );
    return rows[0] ?? null;
  }

  async saveVerdict(v: SentenceTilesVerdictRow & { requestedBy: string }): Promise<SentenceTilesVerdictRow> {
    // ON CONFLICT DO NOTHING + re-read: if two games judged the same line at once, the first
    // verdict stored is the one both see, so a line never has two rulings per judge version.
    await this.run(undefined, (c) =>
      c.query(
        `INSERT INTO sentence_tile_verdicts
           (language, line, legal, reason, "naturalPhrasing", "grammarTip", model, "judgeVersion", "requestedBy")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (language, line, "judgeVersion") DO NOTHING`,
        [v.language, v.line, v.legal, v.reason, v.naturalPhrasing, v.grammarTip, v.model, v.judgeVersion, v.requestedBy]
      )
    );
    return (await this.findVerdict(v.language, v.line, v.judgeVersion)) ?? v;
  }

  async findTopicVerdict(language: string, line: string, topicId: string, judgeVersion: number): Promise<SentenceTilesTopicVerdictRow | null> {
    const rows = await this.run<SentenceTilesTopicVerdictRow>(undefined, (c) =>
      c.query(
        `SELECT ${TOPIC_VERDICT_COLUMNS} FROM sentence_tile_topic_verdicts
         WHERE language = $1 AND line = $2 AND "topicId" = $3 AND "judgeVersion" = $4`,
        [language, line, topicId, judgeVersion]
      )
    );
    return rows[0] ?? null;
  }

  async findTopicVerdictById(id: number): Promise<SentenceTilesTopicVerdictRow | null> {
    const rows = await this.run<SentenceTilesTopicVerdictRow>(undefined, (c) =>
      c.query(`SELECT ${TOPIC_VERDICT_COLUMNS} FROM sentence_tile_topic_verdicts WHERE id = $1`, [id])
    );
    return rows[0] ?? null;
  }

  async saveTopicVerdict(v: SentenceTilesTopicVerdictRow & { requestedBy: string }): Promise<SentenceTilesTopicVerdictRow> {
    // First rating stored wins, as in saveVerdict.
    await this.run(undefined, (c) =>
      c.query(
        `INSERT INTO sentence_tile_topic_verdicts
           (language, line, "topicId", "judgeVersion", rating, reason, model, "requestedBy")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (language, line, "topicId", "judgeVersion") DO NOTHING`,
        [v.language, v.line, v.topicId, v.judgeVersion, v.rating, v.reason, v.model, v.requestedBy]
      )
    );
    return (await this.findTopicVerdict(v.language, v.line, v.topicId, v.judgeVersion)) ?? v;
  }

  async countVerdictsLastDay(): Promise<number> {
    const rows = await this.run<{ n: number }>(undefined, (c) =>
      c.query(
        `SELECT ((SELECT count(*) FROM sentence_tile_verdicts WHERE "createdAt" > now() - interval '24 hours')
               + (SELECT count(*) FROM sentence_tile_topic_verdicts WHERE "createdAt" > now() - interval '24 hours'))::int AS n`
      )
    );
    return rows[0]?.n ?? 0;
  }

  async reserveJudgeCall(userId: string, usageDate: string, limit: number): Promise<boolean> {
    // Conditional upsert: the WHERE on the conflict branch makes "check the cap and take one"
    // a single statement, so parallel requests cannot all slip in under the limit.
    const rows = await this.run<{ count: number }>(undefined, (c) =>
      c.query(
        `INSERT INTO sentence_tile_judge_usage ("userId", "usageDate", count)
         SELECT $1, $2, 1 WHERE $3 > 0
         ON CONFLICT ("userId", "usageDate") DO UPDATE
           SET count = sentence_tile_judge_usage.count + 1
           WHERE sentence_tile_judge_usage.count < $3
         RETURNING count`,
        [userId, usageDate, limit]
      )
    );
    return rows.length > 0;
  }

  async refundJudgeCall(userId: string, usageDate: string): Promise<void> {
    await this.run(undefined, (c) =>
      c.query(
        `UPDATE sentence_tile_judge_usage SET count = GREATEST(count - 1, 0) WHERE "userId" = $1 AND "usageDate" = $2`,
        [userId, usageDate]
      )
    );
  }

  async getJudgeUsage(userId: string, usageDate: string): Promise<number> {
    const rows = await this.run<{ count: number }>(undefined, (c) =>
      c.query(`SELECT count FROM sentence_tile_judge_usage WHERE "userId" = $1 AND "usageDate" = $2`, [userId, usageDate])
    );
    return rows[0]?.count ?? 0;
  }

  // ── Chat (migration 217) ──

  async insertMessage(gameId: string, userId: string, body: string): Promise<SentenceTilesMessageRow> {
    this.requireId(gameId, 'gameId');
    this.requireId(userId, 'userId');
    const rows = await this.run<SentenceTilesMessageRow>(undefined, (c) =>
      c.query(
        `INSERT INTO sentence_tile_messages ("gameId", "userId", body) VALUES ($1, $2, $3) RETURNING ${MESSAGE_COLUMNS}`,
        [gameId, userId, body]
      )
    );
    return rows[0];
  }

  async listMessages(gameId: string): Promise<SentenceTilesMessageRow[]> {
    return this.run<SentenceTilesMessageRow>(undefined, (c) =>
      c.query(`SELECT ${MESSAGE_COLUMNS} FROM sentence_tile_messages WHERE "gameId" = $1 ORDER BY id`, [gameId])
    );
  }

  async latestMessageId(gameId: string): Promise<number> {
    const rows = await this.run<{ id: number | null }>(undefined, (c) =>
      c.query(`SELECT MAX(id)::int AS id FROM sentence_tile_messages WHERE "gameId" = $1`, [gameId])
    );
    return rows[0]?.id ?? 0;
  }

  async countMessages(gameId: string): Promise<number> {
    const rows = await this.run<{ n: number }>(undefined, (c) =>
      c.query(`SELECT count(*)::int AS n FROM sentence_tile_messages WHERE "gameId" = $1`, [gameId])
    );
    return rows[0]?.n ?? 0;
  }
}
