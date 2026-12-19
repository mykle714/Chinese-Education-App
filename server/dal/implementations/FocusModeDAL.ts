import type {
  FocusCardFaceRow,
  FocusCardRow,
  FocusSnapshot,
  FocusState,
  IFocusModeDAL,
} from '../interfaces/IFocusModeDAL.js';
import type { MasteryWorldId, TypedMarkHistory } from '../../contracts/wire.js';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import { ValidationError } from '../../types/dal.js';
import {
  vetReadFrom,
  vetSortedClause,
  WRITING_MASTERY_SELECT,
} from '../shared/vetTable.js';
import { DICT_JOIN } from '../shared/dictJoin.js';
import { writingDeckFrom, materializeWritingIds } from '../shared/writingDeck.js';

/**
 * A world's card population as FROM source + membership WHERE fragment, so the three
 * card reads below cannot drift apart. Same population as the tower's ready counts
 * (`OnDeckVocabDAL.findReadinessRows`): the core and reading worlds are the learner's
 * SORTED cards; the writing world is the writing deck (dal/shared/writingDeck.ts) —
 * single characters of sorted words, hidden and virtual (negative-id) character rows
 * included — which is its own membership rule, so it takes no sorted filter.
 */
function worldSource(world: MasteryWorldId, language: string): { from: string; membership: string } {
  return world === 'writing'
    ? { from: writingDeckFrom('$1'), membership: '' }
    : { from: vetReadFrom(language), membership: `AND ${vetSortedClause()}` };
}

/**
 * Data access for focus mode (docs/FOCUS_MODE.md § 2). LAYER: DAL.
 *
 * Tables: user_languages."focusWorlds" / ."focusEndedNotices" and focus_daily_snapshots
 * (migration 176). Every value is bound; the only interpolated SQL is the vet table
 * name, which `vetReadFrom` whitelists.
 */
export class FocusModeDAL implements IFocusModeDAL {
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

  async getState(userId: string, language: string): Promise<FocusState> {
    if (!userId) throw new ValidationError('userId is required');
    // LEFT JOIN from users: a learner who has never earned a minute in this language
    // has no user_languages row yet, which simply means focus is off everywhere.
    const result = await this.dbManager.executeQuery<{
      timezone: string | null;
      focusWorlds: MasteryWorldId[] | null;
      focusEndedNotices: MasteryWorldId[] | null;
    }>((client) => client.query(
      `SELECT u.timezone, ul."focusWorlds", ul."focusEndedNotices"
         FROM users u
         LEFT JOIN user_languages ul ON ul."userId" = u.id AND ul.language = $2
        WHERE u.id = $1`,
      [userId, language]
    ));
    const row = result.recordset[0];
    return {
      timezone: row?.timezone || 'UTC',
      focusWorlds: row?.focusWorlds ?? [],
      focusEndedNotices: row?.focusEndedNotices ?? [],
    };
  }

  async setWorldOn(userId: string, language: string, world: MasteryWorldId, on: boolean): Promise<void> {
    if (!userId) throw new ValidationError('userId is required');
    // Upsert: turning focus on must work for a learner with no user_languages row yet.
    // array_remove + append keeps the array duplicate-free whichever way it is flipped.
    await this.dbManager.executeQuery((client) => client.query(
      `INSERT INTO user_languages ("userId", language, "focusWorlds")
       VALUES ($1, $2, CASE WHEN $4 THEN ARRAY[$3]::text[] ELSE '{}'::text[] END)
       ON CONFLICT ("userId", language) DO UPDATE
         SET "focusWorlds" = CASE
               WHEN $4 THEN array_append(array_remove(user_languages."focusWorlds", $3), $3)
               ELSE array_remove(user_languages."focusWorlds", $3)
             END`,
      [userId, language, world, on]
    ));
  }

  async endWithNotice(userId: string, language: string, world: MasteryWorldId): Promise<void> {
    if (!userId) throw new ValidationError('userId is required');
    // UPDATE, not upsert: focus can only have been on if the row exists.
    await this.dbManager.executeQuery((client) => client.query(
      `UPDATE user_languages
          SET "focusWorlds"       = array_remove("focusWorlds", $3),
              "focusEndedNotices" = array_append(array_remove("focusEndedNotices", $3), $3)
        WHERE "userId" = $1 AND language = $2`,
      [userId, language, world]
    ));
  }

  async clearNotices(userId: string, language: string, worlds: MasteryWorldId[]): Promise<void> {
    if (!userId) throw new ValidationError('userId is required');
    if (worlds.length === 0) return;
    await this.dbManager.executeQuery((client) => client.query(
      `UPDATE user_languages
          SET "focusEndedNotices" = ARRAY(
                SELECT w FROM unnest("focusEndedNotices") AS w WHERE NOT (w = ANY($3::text[]))
              )
        WHERE "userId" = $1 AND language = $2`,
      [userId, language, worlds]
    ));
  }

  async getSnapshot(userId: string, language: string, world: MasteryWorldId): Promise<FocusSnapshot | null> {
    if (!userId) throw new ValidationError('userId is required');
    const result = await this.dbManager.executeQuery<FocusSnapshot>((client) => client.query(
      `SELECT to_char("streakDate", 'YYYY-MM-DD') AS "streakDate", "vetIds"
         FROM focus_daily_snapshots
        WHERE "userId" = $1 AND language = $2 AND world = $3`,
      [userId, language, world]
    ));
    return result.recordset[0] ?? null;
  }

  async claimSnapshot(
    userId: string,
    language: string,
    world: MasteryWorldId,
    streakDate: string,
    vetIds: number[]
  ): Promise<FocusSnapshot> {
    if (!userId) throw new ValidationError('userId is required');
    // The conditional DO UPDATE is the whole race guard: an older day's row is replaced,
    // but a row already holding THIS day is left alone and RETURNING yields nothing — in
    // which case the stored set is read back and wins.
    const claimed = await this.dbManager.executeQuery<FocusSnapshot>((client) => client.query(
      `INSERT INTO focus_daily_snapshots ("userId", language, world, "streakDate", "vetIds")
       VALUES ($1, $2, $3, $4::date, $5::int[])
       ON CONFLICT ("userId", language, world) DO UPDATE
         SET "streakDate" = EXCLUDED."streakDate",
             "vetIds"     = EXCLUDED."vetIds",
             "takenAt"    = now()
         WHERE focus_daily_snapshots."streakDate" <> EXCLUDED."streakDate"
       RETURNING to_char("streakDate", 'YYYY-MM-DD') AS "streakDate", "vetIds"`,
      [userId, language, world, streakDate, vetIds]
    ));
    if (claimed.recordset[0]) return claimed.recordset[0];
    const stored = await this.getSnapshot(userId, language, world);
    return stored ?? { streakDate, vetIds };
  }

  async extendSnapshot(
    userId: string,
    language: string,
    world: MasteryWorldId,
    streakDate: string,
    expectedIds: number[],
    addIds: number[]
  ): Promise<boolean> {
    if (!userId) throw new ValidationError('userId is required');
    // Comparing "vetIds" with what the caller read is the race guard: of two concurrent
    // "do another" taps, the second matches no row, so only one set is added.
    const result = await this.dbManager.executeQuery<{ world: string }>((client) => client.query(
      `UPDATE focus_daily_snapshots
          SET "vetIds" = "vetIds" || $6::int[]
        WHERE "userId" = $1 AND language = $2 AND world = $3
          AND "streakDate" = $4::date
          AND "vetIds" = $5::int[]
        RETURNING world`,
      [userId, language, world, streakDate, expectedIds, addIds]
    ));
    return result.recordset.length > 0;
  }

  async listWorldCards(userId: string, language: string, world: MasteryWorldId): Promise<FocusCardRow[]> {
    if (!userId) throw new ValidationError('userId is required');
    // Same population as OnDeckVocabService.getFlpReadyCounts (the tower's own figure),
    // ordered by id so ties in the queue ranking are deterministic. DICT_JOIN supplies
    // the stale tier's ease keys (cardQueueRanking.rankCardQueue). Sorted-only — or, on
    // writing, the writing deck, whose hidden character rows are 'tracked' (migration
    // 203) — so no row is here BECAUSE it was lent and starterPackBucket is not needed.
    const source = worldSource(world, language);
    const result = await this.dbManager.executeQuery<CardRowSource>((client) => client.query(
      `SELECT ve.id, ve."typedMarkHistory", ${WRITING_MASTERY_SELECT},
              de."difficulty", de."maxCharStrokeCount"
         FROM ${source.from} ${DICT_JOIN}
        WHERE ve."userId" = $1
          AND ve."language" = $2
          ${source.membership}
        ORDER BY ve.id`,
      [userId, language]
    ));
    return result.recordset.map(toCardRow);
  }

  async listCardsByIds(userId: string, language: string, world: MasteryWorldId, ids: number[]): Promise<FocusCardRow[]> {
    if (!userId) throw new ValidationError('userId is required');
    if (ids.length === 0) return [];
    // Still the world's population: a card that has left it since (removed, or — on
    // writing — a character whose last sorted word was removed) drops out of the set.
    const source = worldSource(world, language);
    const result = await this.dbManager.executeQuery<CardRowSource>((client) => client.query(
      `SELECT ve.id, ve."typedMarkHistory", ${WRITING_MASTERY_SELECT}
         FROM ${source.from}
        WHERE ve."userId" = $1
          AND ve."language" = $2
          AND ve.id = ANY($3::int[])
          ${source.membership}`,
      [userId, language, ids]
    ));
    return result.recordset.map(toCardRow);
  }

  async listCardFaceRows(userId: string, language: string, world: MasteryWorldId, ids: number[]): Promise<FocusCardFaceRow[]> {
    if (!userId) throw new ValidationError('userId is required');
    if (ids.length === 0) return [];
    // Same population as listCardsByIds. The main icon is the card's own layout's first
    // item (the learner's pick), falling back to the det default — what the flp face leads
    // with. A writing deck's virtual rows carry no layout, so they take the det icon.
    const source = worldSource(world, language);
    const result = await this.dbManager.executeQuery<FocusCardFaceRow>((client) => client.query(
      `SELECT ve.id, ve."entryKey", ve."selectedSense",
              de.pronunciation, de.definition, de."definitionClusters",
              COALESCE(ve."iconLayout"->0->>'iconId', de."iconId") AS "iconId"
         FROM ${source.from} ${DICT_JOIN}
        WHERE ve."userId" = $1
          AND ve."language" = $2
          AND ve.id = ANY($3::int[])
          ${source.membership}`,
      [userId, language, ids]
    ));
    return result.recordset;
  }

  async materializeWritingIds(userId: string, ids: number[]): Promise<number[]> {
    if (!userId) throw new ValidationError('userId is required');
    if (!ids.some((id) => id < 0)) return ids;
    // executeQuery wants a pg-shaped result, so the ids travel as rows.
    const result = await this.dbManager.executeQuery<number>(async (client) =>
      ({ rows: await materializeWritingIds(client, userId, ids) }));
    return result.recordset;
  }
}

/** The raw row both card reads return; the ease keys are only selected by listWorldCards. */
interface CardRowSource {
  id: number;
  typedMarkHistory: TypedMarkHistory | null;
  writingMastery: number | null;
  difficulty?: number | null;
  maxCharStrokeCount?: number | null;
}

function toCardRow(row: CardRowSource): FocusCardRow {
  return {
    id: row.id,
    typedMarkHistory: row.typedMarkHistory ?? undefined,
    writingMastery: row.writingMastery,
    difficulty: row.difficulty,
    maxCharStrokeCount: row.maxCharStrokeCount,
  };
}
