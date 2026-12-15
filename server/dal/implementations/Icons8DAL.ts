import { IIcons8DAL, Icons8Asset, Icons8Page, Icons8ListItem } from '../interfaces/IIcons8DAL.js';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import { ValidationError } from '../../types/dal.js';
import { getIconById, searchIcons } from '../../services/Icons8FetchService.js';
import { dictTableForLanguage } from '../shared/dictTable.js';

/**
 * Data Access Layer for the `icons8` table (downloaded icons8 icons + their v5
 * search-API metadata; see migration 71). Currently read-only — population happens
 * via a backfill script, not the request path.
 */
export class Icons8DAL implements IIcons8DAL {

  /**
   * The connection manager, injected so the DAL can be substituted in a test.
   * Defaults to the process-wide singleton, so `new Icons8DAL()` at the composition
   * root (dal/setup.ts) keeps working unchanged.
   * See docs/CORRECTNESS_AND_PERFORMANCE_REVIEW.md finding 2.
   */
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

  async getAssetById(icons8Id: string): Promise<Icons8Asset | null> {
    if (!icons8Id) throw new ValidationError('icons8Id is required');

    const result = await this.dbManager.executeQuery<Icons8Asset>(async (client) => {
      // Only return rows that actually have bytes — an icon row can exist as
      // metadata-only (assetBytes NULL) before it has been downloaded.
      return await client.query(`
        SELECT "assetBytes", "downloadedFormat"
        FROM icons8
        WHERE "icons8Id" = $1 AND "assetBytes" IS NOT NULL
      `, [icons8Id]);
    });

    return result.recordset[0] ?? null;
  }

  async iconExists(icons8Id: string): Promise<boolean> {
    if (!icons8Id) throw new ValidationError('icons8Id is required');

    const result = await this.dbManager.executeQuery<{ exists: boolean }>(async (client) => {
      // Mirror getAssetById: only downloaded icons (assetBytes NOT NULL) are pickable.
      return await client.query(`
        SELECT EXISTS (
          SELECT 1 FROM icons8 WHERE "icons8Id" = $1 AND "assetBytes" IS NOT NULL
        ) AS exists
      `, [icons8Id]);
    });

    return result.recordset[0]?.exists === true;
  }

  async listIcons(offset: number, limit: number, excludeUserId?: string): Promise<Icons8Page> {
    // Guard the pagination params so a bad query string can't trigger a huge scan or
    // a negative OFFSET error at the DB layer.
    const safeLimit = Math.min(Math.max(Math.trunc(limit) || 0, 1), 100);
    const safeOffset = Math.max(Math.trunc(offset) || 0, 0);

    const result = await this.dbManager.executeQuery<{ icons8id: string; name: string; total: string }>(async (client) => {
      // Ordered by POPULARITY AMONG OTHER USERS' AVATARS — how many other accounts wear
      // the icon as their avatar — so the picker's empty-search browse opens on the icons
      // people actually choose rather than on "0", "00s", "10"… alphabetically. The
      // requester's own avatar is excluded (the owner's call, 2026-12-14: "only take into
      // account other users' avatars"); dictionary icons, card placements and document /
      // story icons deliberately do NOT count. Icons nobody wears fall back to name order.
      // Window-function COUNT(*) OVER () returns the full match count alongside the
      // page slice in one round-trip (avoids a separate COUNT query). Stable order:
      // avatar count, then name, then id, so offset paging never skips/repeats across
      // requests (unless someone changes avatar between two page fetches — harmless: at
      // worst one icon shows twice or is skipped in that session's scroll).
      // Docs: docs/CARD_ICON_LAYOUT.md § "Icon picker dialog".
      return await client.query(`
        WITH popularity AS (
          SELECT "avatarIconId" AS icon_id, COUNT(*) AS use_count
            FROM users
           WHERE "avatarIconId" IS NOT NULL
             AND ($3::uuid IS NULL OR id <> $3::uuid)
           GROUP BY "avatarIconId"
        )
        SELECT i."icons8Id" AS icons8id, i.name, COUNT(*) OVER () AS total
        FROM icons8 i
        LEFT JOIN popularity p ON p.icon_id = i."icons8Id"
        WHERE i."assetBytes" IS NOT NULL
        ORDER BY COALESCE(p.use_count, 0) DESC, i.name ASC, i."icons8Id" ASC
        LIMIT $1 OFFSET $2
      `, [safeLimit, safeOffset, excludeUserId ?? null]);
    });

    const icons: Icons8ListItem[] = result.recordset.map(row => ({
      id: row.icons8id,
      name: row.name,
    }));
    // total is identical on every row of the window; 0 rows => empty page => total 0.
    const total = result.recordset.length > 0 ? parseInt(result.recordset[0].total, 10) : 0;

    return { icons, total, hasMore: safeOffset + icons.length < total };
  }

  async ensureCached(icons8Id: string): Promise<boolean> {
    if (!icons8Id) throw new ValidationError('icons8Id is required');

    // Already cached with bytes? Nothing to do.
    if (await this.iconExists(icons8Id)) return true;

    // Not cached yet — fetch the SVG + metadata from the live icons8 API.
    const full = await getIconById(icons8Id);
    const svg = typeof full?.svg === 'string' ? full.svg : null;
    if (!full || !svg) return false; // icons8 has no such icon (or no svg) — caller 404s.

    const assetBytes = Buffer.from(svg, 'utf8');

    await this.dbManager.executeQuery(async (client) => {
      // Column mapping mirrors the backfill's insertIcons8Row (see migration 71).
      // getById lacks the search-only metadata (isColor/isExplicit/authorId), so we
      // store what it provides and leave those NULL/false. On conflict we may have a
      // metadata-only row (assetBytes NULL) from an earlier pass, so UPDATE the bytes.
      return await client.query(
        `INSERT INTO icons8 (
            "icons8Id", name, "commonName", category, subcategory, platform,
            "isColor", "isAnimated", "isExplicit",
            "sourceFormat", "previewUrl",
            "assetBytes", "downloadedFormat", "downloadedAt"
         ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9,
            $10, $11,
            $12, 'svg', now()
         )
         ON CONFLICT ("icons8Id") DO UPDATE SET
            "assetBytes" = EXCLUDED."assetBytes",
            "downloadedFormat" = EXCLUDED."downloadedFormat",
            "downloadedAt" = EXCLUDED."downloadedAt",
            "previewUrl" = COALESCE(icons8."previewUrl", EXCLUDED."previewUrl")`,
        [
          full.id,
          full.name || '(unnamed)',
          full.commonName ?? null,
          full.categoryName ?? null,
          full.subcategoryName ?? null,
          full.platform ?? null,
          String(full.platform).toLowerCase() === 'color',
          full.isAnimated ?? false,
          false,
          'svg',
          full.previewUrl ?? null,
          assetBytes,
        ]
      );
    });

    return true;
  }

  async getOrWarmDefaultIconResults(
    language: string,
    entryKey: string,
    term: string
  ): Promise<Icons8ListItem[]> {
    if (!entryKey) throw new ValidationError('entryKey is required');

    const table = dictTableForLanguage(language);
    // (word1, language) identifies exactly one det row in both tables now — es since
    // migration 123 — so the cache lands on THE row for this word. The Spanish branch
    // used to take a `pos` argument and order by an exact-pos match, mirroring dictJoin,
    // to pick among a word's several rows; there is only one row to pick now.
    const row = await this.dbManager.executeQuery<{ id: number; cached: Icons8ListItem[] | null }>(
      async (client) => {
        return await client.query(
          `SELECT id, "defaultIconResults" AS cached
             FROM ${table}
            WHERE word1 = $1 AND language = $2
            LIMIT 1`,
          [entryKey, language]
        );
      }
    );

    const det = row.recordset[0];
    if (!det) return []; // No det row for this word -> nothing to cache; picker lives.

    // Cache hit: node-postgres parses jsonb into a JS array already. NULL = never
    // warmed (fall through to the live search); [] = warmed-but-empty (a valid hit).
    if (det.cached !== null && det.cached !== undefined) return det.cached;

    // Miss. Without a term there is nothing to search (and we don't want to cache an
    // empty result keyed to "no query"), so just return empty and leave the column NULL.
    const trimmed = term.trim();
    if (!trimmed) return [];

    const { icons } = await searchIcons(trimmed, { amount: 48 });
    const slim: Icons8ListItem[] = icons.map((i) => ({ id: i.id, name: i.name }));

    // Write the response back to the resolved det row so the next open is instant.
    await this.dbManager.executeQuery(async (client) =>
      client.query(
        `UPDATE ${table} SET "defaultIconResults" = $1::jsonb WHERE id = $2`,
        [JSON.stringify(slim), det.id]
      )
    );

    return slim;
  }
}
