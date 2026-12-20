import type { PoolClient } from 'pg';
import { VET_TRACKED_BUCKET } from './vetTable.js';

/**
 * Give the learner a Chinese vet row for each of `entryKeys` — a hidden `tracked` row when they
 * have none, kept as-is (in any bucket) when they do — and return entryKey → vet id. The row is
 * what a mark is written to, so a surface can mark a word the learner has never sorted.
 *
 * LAYER: DAL shared SQL. Callers: writingDeck.ts → `ensureCharacterRows` (single characters),
 * LaunchDuelDAL (words matched in a Launch duel).
 * Docs: docs/PROVISIONAL_CARDS.md § "Tracked rows", docs/LAUNCH_GAME.md § 5.
 */
export async function ensureTrackedRows(
  client: PoolClient, userId: string, entryKeys: string[]
): Promise<Map<string, number>> {
  const unique = [...new Set(entryKeys)];
  if (unique.length === 0) return new Map();
  await client.query(
    `INSERT INTO vocabentries_zh ("userId", "entryKey", language, "starterPackBucket")
     SELECT $1, key, 'zh', $3 FROM unnest($2::text[]) AS key
     ON CONFLICT ("userId", "entryKey", language) DO NOTHING`,
    [userId, unique, VET_TRACKED_BUCKET]
  );
  const found = await client.query<{ id: number; entryKey: string }>(
    `SELECT id, "entryKey" FROM vocabentries_zh
      WHERE "userId" = $1 AND language = 'zh' AND "entryKey" = ANY($2::text[])`,
    [userId, unique]
  );
  return new Map(found.rows.map((row) => [row.entryKey, row.id]));
}
