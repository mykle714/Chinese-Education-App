import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import type { ILaunchDuelDAL, LaunchWordRow } from '../interfaces/ILaunchDuelDAL.js';
import { ensureTrackedRows } from '../shared/trackedRows.js';
import { CORE_CATEGORY_EXPR, vetSortedClause } from '../shared/vetTable.js';

/**
 * LaunchDuelDAL — word supply and the mark target row for the Launch duel.
 * LAYER: DAL (SQL only). Docs: docs/LAUNCH_GAME.md § 5.
 * Referenced by: server/dal/setup.ts, server/services/launchDuel/LaunchDuelService.ts.
 */
const WORD_COLUMNS = `d.word1, d.definitions->>0 AS definition, d."definitionClusters"`;
/** Playable on the field: enriched, all Chinese characters, short enough. `$1` = max characters. */
const PLAYABLE = `d.language = 'zh' AND d.discoverable = TRUE
  AND char_length(d.word1) <= $1 AND d.word1 ~ '^[一-鿿]+$'`;

export class LaunchDuelDAL implements ILaunchDuelDAL {
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

  private async words(sql: string, params: unknown[]): Promise<LaunchWordRow[]> {
    return (await this.dbManager.executeQuery<LaunchWordRow>((c) => c.query(sql, params))).recordset;
  }

  findWordsAtLevel(level: number, maxChars: number, limit: number): Promise<LaunchWordRow[]> {
    return this.words(
      `SELECT ${WORD_COLUMNS} FROM dictionaryentries_zh d
        WHERE ${PLAYABLE} AND d.difficulty = $2
        ORDER BY RANDOM() LIMIT $3`,
      [maxChars, level, limit],
    );
  }

  findSharedLearningWords(userIds: string[], maxChars: number, limit: number): Promise<LaunchWordRow[]> {
    return this.words(
      `SELECT ${WORD_COLUMNS} FROM dictionaryentries_zh d
         JOIN (SELECT ve."entryKey"
                 FROM vocabentries_zh ve
                WHERE ve."userId" = ANY($2::uuid[]) AND ve.language = 'zh'
                  AND ${vetSortedClause()} AND ${CORE_CATEGORY_EXPR} <> 'Mastered'
                GROUP BY ve."entryKey"
               HAVING COUNT(DISTINCT ve."userId") = cardinality($2::uuid[])) shared
           ON shared."entryKey" = d.word1
        WHERE ${PLAYABLE}
        ORDER BY RANDOM() LIMIT $3`,
      [maxChars, userIds, limit],
    );
  }

  findEasiestUnknownWords(userIds: string[], maxChars: number, limit: number): Promise<LaunchWordRow[]> {
    return this.words(
      `SELECT ${WORD_COLUMNS} FROM dictionaryentries_zh d
        WHERE ${PLAYABLE} AND d.difficulty IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM vocabentries_zh ve
                           WHERE ve."userId" = ANY($2::uuid[]) AND ve.language = 'zh'
                             AND ve."entryKey" = d.word1 AND ${vetSortedClause()})
        ORDER BY d.difficulty, d."frequencyScore" DESC NULLS LAST, RANDOM() LIMIT $3`,
      [maxChars, userIds, limit],
    );
  }

  async ensureWordCard(userId: string, word: string): Promise<number | null> {
    return this.dbManager.executeInTransaction(async (tx) =>
      (await ensureTrackedRows(tx.getClient(), userId, [word])).get(word) ?? null);
  }
}
