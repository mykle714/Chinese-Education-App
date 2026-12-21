import { randomUUID } from 'node:crypto';
import type { TypedMarkHistory } from '../../../types/index.js';
import { sql } from './db.js';

/**
 * Fixture builders for the integration suite. Each inserts the SMALLEST row the
 * schema accepts plus whatever the caller overrides, and returns what a test needs
 * to refer to it. Columns are named explicitly so a schema change that adds a NOT
 * NULL column without a default fails here, loudly, rather than deep inside a test.
 *
 * Referenced by: docs/INTEGRATION_TESTS.md § "Fixture builders".
 */

export interface UserFixture {
  id: string;
  username: string;
}

/** A users row. `timezone` drives every 04:00-local-day computation (streaks, crons). */
export async function createUser(opts: { timezone?: string; username?: string } = {}): Promise<UserFixture> {
  const username = opts.username ?? `it_${randomUUID().slice(0, 8)}`;
  const [row] = await sql<{ id: string }>(
    `INSERT INTO users (email, name, password, username, timezone)
     VALUES ($1, $2, 'not-a-real-hash', $3, $4)
     RETURNING id`,
    // name (varchar) and username (text) get separate parameters: one $n used for
    // both makes Postgres reject the statement ("inconsistent types deduced").
    [`${username}@integration.test`, username, username, opts.timezone ?? 'UTC'],
  );
  return { id: row.id, username };
}

/** A Chinese det row (dictionaryentries_zh). Returns its surrogate id. */
export async function createDetZh(opts: {
  word1: string;
  definitions?: string[];
  pronunciation?: string;
  discoverable?: boolean;
}): Promise<number> {
  const [row] = await sql<{ id: number }>(
    `INSERT INTO dictionaryentries_zh (language, word1, pronunciation, definitions, discoverable)
     VALUES ('zh', $1, $2, $3::jsonb, $4)
     RETURNING id`,
    [opts.word1, opts.pronunciation ?? null, JSON.stringify(opts.definitions ?? [`def of ${opts.word1}`]), opts.discoverable ?? true],
  );
  return row.id;
}

export type VetBucket = 'library' | 'provisional' | 'tracked' | 'skip';

/**
 * A vet row in the per-language table (vocabentries_zh / vocabentries_es — the
 * language picks the table exactly as server/dal/shared/vetTable.ts →
 * vetTableForLanguage does). Returns the card id.
 */
export async function createVet(opts: {
  userId: string;
  entryKey: string;
  language?: 'zh' | 'es';
  bucket?: VetBucket;
  typedMarkHistory?: TypedMarkHistory;
}): Promise<number> {
  const language = opts.language ?? 'zh';
  const table = language === 'es' ? 'vocabentries_es' : 'vocabentries_zh';
  const [row] = await sql<{ id: number }>(
    `INSERT INTO ${table} ("userId", "entryKey", language, "starterPackBucket", "typedMarkHistory")
     VALUES ($1, $2, $3, $4, $5::jsonb)
     RETURNING id`,
    [opts.userId, opts.entryKey, language, opts.bucket ?? 'library', JSON.stringify(opts.typedMarkHistory ?? {})],
  );
  return row.id;
}

/** Read a vet row's typedMarkHistory straight from the table (bypassing every DAL). */
export async function readTypedMarkHistory(cardId: number, language: 'zh' | 'es' = 'zh'): Promise<TypedMarkHistory> {
  const table = language === 'es' ? 'vocabentries_es' : 'vocabentries_zh';
  const [row] = await sql<{ h: TypedMarkHistory }>(`SELECT "typedMarkHistory" AS h FROM ${table} WHERE id = $1`, [cardId]);
  return row.h;
}

/** A user_languages row — the per-(user, language) wallet + streak (migration 130). */
export async function createUserLanguage(opts: {
  userId: string;
  language?: string;
  totalMinutePoints: number;
  lifetimeMinutesEarned?: number;
  currentStreak?: number;
  lastStreakDate?: string | null;
  lastPenaltyDate?: string | null;
}): Promise<void> {
  await sql(
    `INSERT INTO user_languages
       ("userId", language, "totalMinutePoints", "lifetimeMinutesEarned", "currentStreak", "lastStreakDate", "lastPenaltyDate")
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      opts.userId,
      opts.language ?? 'zh',
      opts.totalMinutePoints,
      opts.lifetimeMinutesEarned ?? opts.totalMinutePoints,
      opts.currentStreak ?? 0,
      opts.lastStreakDate ?? null,
      opts.lastPenaltyDate ?? null,
    ],
  );
}

/** A minute-ago-style ISO timestamp, `ms` in the past. */
export function isoAgo(ms: number): string {
  return new Date(Date.now() - ms).toISOString();
}
