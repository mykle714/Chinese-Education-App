import { ICommunityLayoutDAL } from '../interfaces/ICommunityLayoutDAL.js';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import { ValidationError } from '../../types/dal.js';
import { CommunityDesign, CommunityFeedScope, VotedDesignKey, VoteResult } from '../../types/community.js';
import { vetReadFrom, vetTableForLanguage, vetSortedClause } from '../shared/vetTable.js';
import { DICT_JOIN } from '../shared/dictJoin.js';
import { resolveDisplayDefinition, resolveDisplayPronunciation } from '../../utils/definitions.js';
import { WEEK_BOUNDARY } from '../shared/weekBoundary.js';
import { IS_ADVANCED_LAYOUT } from '../shared/advancedLayout.js';

/**
 * The AUTHOR of the design on a vet row aliased `ve` (migration 119): who made the layout, as
 * opposed to `ve."userId"` who merely has it on their card. NULL (every pre-118 row, and any
 * row saved outside the editor) falls back to the owner — i.e. "assume self-authored".
 */
const AUTHOR_OF_VE = `COALESCE(ve.author, ve."userId")`;

/**
 * Joins the AUTHOR's `users` row so a feed tile can credit whoever designed the layout, not
 * whichever user happens to hold the copy that survived dedupe. LEFT so a deleted author (the
 * FK nulls `author`, migration 119) still yields the row — the client falls back to `ownerName`.
 */
const AUTHOR_JOIN = `LEFT JOIN users author_u ON author_u.id = ${AUTHOR_OF_VE}`;

/**
 * Reads of OTHER users' advanced card-icon layouts for the Community feeds, plus the upvote
 * log (community_layout_votes, migration 86). See docs/COMMUNITY_PAGE.md.
 *
 * The feeds join the VIEWER's `users` row (aliased `u`) so the per-design vote tally and the
 * once-a-week window use the viewer's timezone-based week boundary (${WEEK_BOUNDARY}). They
 * read through `vetReadFrom`/`DICT_JOIN` (the same vet→det plumbing as normal card reads) and
 * gate on `IS_ADVANCED_LAYOUT` so only genuinely-decorated designs surface.
 *
 * Duplicate suppression (migration 119) has two halves: `dupRank` collapses rows that share one
 * design (same word + same author + equal layout jsonb) within a page, and `excludeAuthors`/
 * `excludeKeys` — parallel arrays of already-shown (authorUserId, entryKey) pairs — carry that
 * across pages, giving the infinite-scroll no-duplicates contract.
 */
export class CommunityLayoutDAL implements ICommunityLayoutDAL {

  /**
   * The connection manager, injected so the DAL can be substituted in a test.
   * Defaults to the process-wide singleton, so `new CommunityLayoutDAL()` at the composition
   * root (dal/setup.ts) keeps working unchanged.
   * See docs/CORRECTNESS_AND_PERFORMANCE_REVIEW.md finding 2.
   */
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

  // Shared SELECT list for a feed row: design identity + det render fields + this-week tally.
  // `$1` is always the viewer's id (also the `u` row), so the correlated vote-count subquery's
  // ${WEEK_BOUNDARY} resolves against the viewer's timezone.
  //
  // `inDesigns` / `usingThis` (migration 210) read the VIEWER's design library and card through
  // `u.id` (every caller joins the viewer as `u`), so they need no extra bind parameter.
  private feedSelect(language: string, voteCountAlias = 'voteCountThisWeek'): string {
    const viewerTable = vetTableForLanguage(language);
    return `
      ve."userId"     AS "ownerUserId",
      owner.name      AS "ownerName",
      ${AUTHOR_OF_VE} AS "authorUserId",
      author_u.name   AS "authorName",
      ve."entryKey"   AS "entryKey",
      ve.language     AS language,
      ve."iconLayout" AS "iconLayout",
      -- The rest of the design's look, so a preview matches what a card in USE mode will show
      -- (the owner's whole look travels with a link — docs/COMMUNITY_PAGE.md).
      ve."textLayout" AS "textLayout",
      ve."textColors" AS "textColors",
      ve."cardColor"  AS "cardColor",
      EXISTS (
        SELECT 1 FROM design_library dl
        WHERE dl."userId" = u.id AND dl."ownerUserId" = ve."userId"
          AND dl."entryKey" = ve."entryKey" AND dl.language = ve.language
      ) AS "inDesigns",
      EXISTS (
        SELECT 1 FROM ${viewerTable} using_card
        WHERE using_card."userId" = u.id AND using_card."entryKey" = ve."entryKey"
          AND using_card.language = ve.language AND using_card."usingDesignOwnerId" = ve."userId"
      ) AS "usingThis",
      de.pronunciation,
      de.tone,
      de.script,
      de.definition,
      -- Fed to the display resolvers in normalize() and stripped there; never part of the
      -- API shape. The selectedSense read is the DESIGN OWNER's sense pick, which is the
      -- right one here: the feed shows their card as they built it, not as the viewer would.
      de."definitionClusters",
      ve."selectedSense",
      (
        SELECT COUNT(*) FROM community_layout_votes v
        WHERE v."ownerUserId" = ve."userId"
          AND v."entryKey"    = ve."entryKey"
          AND v.language      = ve.language
          AND v."votedAt" >= ${WEEK_BOUNDARY}
      )::int AS "${voteCountAlias}"`;
  }

  // NOT-EXISTS clause that drops any (authorUserId, entryKey) already shown to the client.
  // `$3` = uuid[] of AUTHORS, `$4` = text[] of entryKeys (parallel arrays).
  //
  // Keyed on the author rather than the row owner (migration 119) so pagination inherits the
  // duplicate collapsing: once a design by author A for word W has been shown, every other
  // user's *copy* of it is excluded from all later pages too — `dupRank` below only dedupes
  // within a single page. The cost is that a same-author/same-word row carrying a genuinely
  // different layout is also skipped on later pages; that is rare and preferable to repeats.
  private readonly excludeClause = `
    AND NOT EXISTS (
      SELECT 1 FROM unnest($3::uuid[], $4::text[]) AS ex(author, key)
      WHERE ex.author = ${AUTHOR_OF_VE} AND ex.key = ve."entryKey"
    )`;

  // Window that ranks rows sharing one design — same word, same author, byte-equal layout
  // (jsonb equality is key-order-independent). The outer query keeps rank 1, so a design and
  // all the copies made from it collapse to a single feed tile. The ORDER BY prefers the row
  // whose owner IS the author (the original) and falls back to a stable owner-id tiebreak.
  private readonly dupRank = `
    ROW_NUMBER() OVER (
      PARTITION BY ve."entryKey", ${AUTHOR_OF_VE}, ve."iconLayout"
      ORDER BY (ve."userId" = ${AUTHOR_OF_VE}) DESC, ve."userId"
    ) AS "dupRank"`;

  /**
   * The `scope` filter (CommunityFeedScope): `mine` keeps only words in the viewer's own deck —
   * SORTED rows in any utcm band (vetSortedClause: never a provisional card a game lent them),
   * Mastered included. `all` adds nothing. `$1` = viewer, `$2` = language in every feed.
   */
  private scopeClause(language: string, scope: CommunityFeedScope): string {
    if (scope !== 'mine') return '';
    return `
          AND ve."entryKey" IN (
            SELECT lib."entryKey" FROM ${vetTableForLanguage(language)} lib
            WHERE lib."userId" = $1 AND lib.language = $2 AND ${vetSortedClause('lib')}
          )`;
  }

  /**
   * The body shared by the Top and New feeds: other users' advanced layouts, deduped, scoped,
   * minus what was already shown. `extraWhere` narrows it; `orderBy` ranks the deduped rows `d`.
   */
  private async getScopedFeed(
    viewerUserId: string,
    language: string,
    scope: CommunityFeedScope,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
    extraWhere: string,
    orderBy: string,
  ): Promise<CommunityDesign[]> {
    if (!viewerUserId) throw new ValidationError('viewerUserId is required');
    const libTable = vetTableForLanguage(language);

    const result = await this.dbManager.executeQuery<CommunityDesign>(async (client) => {
      return await client.query(`
        SELECT * FROM (
        SELECT
          ${this.feedSelect(language)},
          EXISTS (
            SELECT 1 FROM ${libTable} mine
            WHERE mine."userId" = $1 AND mine.language = $2 AND mine."entryKey" = ve."entryKey"
          ) AS "inLibrary",
          ve."designedAt" AS "designedAt",  -- ranks the New feed; stripped in normalize()
          ${this.dupRank}
        FROM ${vetReadFrom(language)}
        JOIN users u ON u.id = $1       -- viewer row → week boundary timezone
        JOIN users owner ON owner.id = ve."userId" AND owner."claimedAt" IS NOT NULL  -- row owner → display name; a guest's designs are never shown (docs/GUEST_MODE.md)
        ${AUTHOR_JOIN}
        ${DICT_JOIN}
        WHERE ve.language = $2
          AND ve."userId" <> $1
          AND ${AUTHOR_OF_VE} <> $1    -- never the viewer's own design via someone else's copy
          AND ${IS_ADVANCED_LAYOUT}
          ${extraWhere}
          ${this.scopeClause(language, scope)}
          ${this.excludeClause}
        ) d
        WHERE d."dupRank" = 1          -- one tile per distinct design (see dupRank)
        ORDER BY ${orderBy}
        LIMIT $5
      `, [viewerUserId, language, excludeAuthors, excludeKeys, limit]);
    });

    return result.recordset.map(this.normalize);
  }

  async getTopFeed(
    viewerUserId: string,
    language: string,
    scope: CommunityFeedScope,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]> {
    // Every advanced layout is eligible; designs with no vote this week still appear, sorted
    // to the bottom. Stable tiebreak so pages never shuffle.
    return this.getScopedFeed(viewerUserId, language, scope, excludeAuthors, excludeKeys, limit,
      '', 'd."voteCountThisWeek" DESC, d."ownerUserId", d."entryKey"');
  }

  async getNewFeed(
    viewerUserId: string,
    language: string,
    scope: CommunityFeedScope,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]> {
    // Designed since the viewer's week boundary (migration 214 → "designedAt", stamped by the
    // editor's Save). Newest first; a design from before 2026-12-10 has no date and never shows.
    return this.getScopedFeed(viewerUserId, language, scope, excludeAuthors, excludeKeys, limit,
      `AND ve."designedAt" >= ${WEEK_BOUNDARY}`, 'd."designedAt" DESC, d."ownerUserId", d."entryKey"');
  }

  async getDesignsByOwner(
    viewerUserId: string,
    ownerUserId: string,
    language: string,
    afterEntryKey: string | null,
    limit: number,
  ): Promise<CommunityDesign[]> {
    if (!viewerUserId) throw new ValidationError('viewerUserId is required');
    if (!ownerUserId) throw new ValidationError('ownerUserId is required');
    const libTable = vetTableForLanguage(language);

    const result = await this.dbManager.executeQuery<CommunityDesign>(async (client) => {
      // THREE deliberate differences from the feeds above, all of them because this
      // query answers "what has THIS person designed" rather than "what should the
      // viewer be shown":
      //
      //  1. No `ve."userId" <> $1` exclusion. A viewer may open their OWN profile,
      //     and a profile that hid its owner's designs from its owner would be
      //     absurd. The feeds exclude self because a feed is a discovery surface.
      //  2. No dupRank. Duplicate collapsing exists to stop one design appearing as
      //     N tiles across N owners; within ONE owner a (word, layout) pair is
      //     unique by the vet row's own identity, so there is nothing to collapse.
      //  3. Keyset pagination on `entryKey`, not the feeds' exclude-arrays. The
      //     exclude arrays exist because the feeds are randomly/vote ordered and
      //     therefore unstable; this list has a total, stable order, so a cursor is
      //     both cheaper and immune to the arrays growing without bound as a
      //     prolific designer's list is scrolled.
      return await client.query(`
        SELECT
          ${this.feedSelect(language)},
          EXISTS (
            SELECT 1 FROM ${libTable} mine
            WHERE mine."userId" = $1 AND mine.language = $3 AND mine."entryKey" = ve."entryKey"
          ) AS "inLibrary"
        FROM ${vetReadFrom(language)}
        JOIN users u ON u.id = $1                   -- viewer row → week-boundary timezone
        JOIN users owner ON owner.id = ve."userId" AND owner."claimedAt" IS NOT NULL  -- row owner → display name; a guest's designs are never shown (docs/GUEST_MODE.md)
        ${AUTHOR_JOIN}
        ${DICT_JOIN}
        WHERE ve.language = $3
          AND ve."userId" = $2
          AND ${IS_ADVANCED_LAYOUT}
          AND ($4::text IS NULL OR ve."entryKey" > $4::text)
        ORDER BY ve."entryKey"
        LIMIT $5
      `, [viewerUserId, ownerUserId, language, afterEntryKey, limit]);
    });

    return result.recordset.map(this.normalize);
  }

  async getDesignsForEntry(
    viewerUserId: string,
    language: string,
    entryKey: string,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]> {
    if (!viewerUserId) throw new ValidationError('viewerUserId is required');
    if (!entryKey) throw new ValidationError('entryKey is required');
    const libTable = vetTableForLanguage(language);

    const result = await this.dbManager.executeQuery<CommunityDesign>(async (client) => {
      return await client.query(`
        SELECT * FROM (
        SELECT
          ${this.feedSelect(language)},
          EXISTS (
            SELECT 1 FROM ${libTable} mine
            WHERE mine."userId" = $1 AND mine.language = $2 AND mine."entryKey" = ve."entryKey"
          ) AS "inLibrary",
          ${this.dupRank}
        FROM ${vetReadFrom(language)}
        JOIN users u ON u.id = $1
        JOIN users owner ON owner.id = ve."userId" AND owner."claimedAt" IS NOT NULL  -- row owner → display name; a guest's designs are never shown (docs/GUEST_MODE.md)
        ${AUTHOR_JOIN}
        ${DICT_JOIN}
        WHERE ve.language = $2
          AND ve."userId" <> $1
          AND ${AUTHOR_OF_VE} <> $1    -- never the viewer's own design via someone else's copy
          AND ve."entryKey" = $5
          AND ${IS_ADVANCED_LAYOUT}
          ${this.excludeClause}
        ) d
        WHERE d."dupRank" = 1          -- one tile per distinct design (see dupRank)
        ORDER BY d."voteCountThisWeek" DESC, d."ownerUserId"  -- top for this word, stable tiebreak
        LIMIT $6
      `, [viewerUserId, language, excludeAuthors, excludeKeys, entryKey, limit]);
    });

    return result.recordset.map(this.normalize);
  }

  async getMyVotesThisWeek(viewerUserId: string): Promise<VotedDesignKey[]> {
    if (!viewerUserId) throw new ValidationError('viewerUserId is required');

    const result = await this.dbManager.executeQuery<VotedDesignKey>(async (client) => {
      return await client.query(`
        SELECT DISTINCT v."ownerUserId" AS "ownerUserId", v."entryKey" AS "entryKey", v.language AS language
        FROM community_layout_votes v
        JOIN users u ON u.id = v."voterUserId"   -- voter row → week boundary timezone
        WHERE v."voterUserId" = $1 AND v."votedAt" >= ${WEEK_BOUNDARY}
      `, [viewerUserId]);
    });

    return result.recordset;
  }

  async recordVote(
    voterUserId: string,
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<VoteResult> {
    if (!voterUserId) throw new ValidationError('voterUserId is required');
    if (!ownerUserId) throw new ValidationError('ownerUserId is required');
    if (!entryKey) throw new ValidationError('entryKey is required');
    if (!language) throw new ValidationError('language is required');

    // Insert iff no vote by this voter for this design exists since the voter's week boundary.
    // The single statement is race-safe enough for this use (the worst case under a double-tap
    // is two rows in the same week, which the tally tolerates and the UI greys after the first).
    const result = await this.dbManager.executeQuery<{ id: number }>(async (client) => {
      return await client.query(`
        INSERT INTO community_layout_votes ("voterUserId", "ownerUserId", "entryKey", language)
        -- Explicit casts: with bound params in an INSERT...SELECT, pg otherwise deduces
        -- conflicting types for a param used in both the SELECT list and the NOT EXISTS
        -- comparison (text vs character varying → error 42P08).
        SELECT $1::uuid, $2::uuid, $3::varchar, $4::varchar
        FROM users u
        WHERE u.id = $1::uuid
          AND NOT EXISTS (
            SELECT 1 FROM community_layout_votes v
            WHERE v."voterUserId" = $1::uuid AND v."ownerUserId" = $2::uuid
              AND v."entryKey" = $3::varchar AND v.language = $4::varchar
              AND v."votedAt" >= ${WEEK_BOUNDARY}
          )
        RETURNING id
      `, [voterUserId, ownerUserId, entryKey, language]);
    });

    return result.recordset.length > 0 ? 'recorded' : 'already-voted';
  }

  async removeVote(
    voterUserId: string,
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<boolean> {
    if (!voterUserId) throw new ValidationError('voterUserId is required');
    if (!ownerUserId) throw new ValidationError('ownerUserId is required');
    if (!entryKey) throw new ValidationError('entryKey is required');
    if (!language) throw new ValidationError('language is required');

    // Delete this voter's vote(s) for the design within the current week (the toggle/unvote).
    // `USING users u` brings the voter's timezone into scope for ${WEEK_BOUNDARY}.
    const result = await this.dbManager.executeQuery<{ id: number }>(async (client) => {
      return await client.query(`
        DELETE FROM community_layout_votes clv
        USING users u
        WHERE u.id = clv."voterUserId"
          AND clv."voterUserId" = $1::uuid AND clv."ownerUserId" = $2::uuid
          AND clv."entryKey" = $3::varchar AND clv.language = $4::varchar
          AND clv."votedAt" >= ${WEEK_BOUNDARY}
        RETURNING clv.id
      `, [voterUserId, ownerUserId, entryKey, language]);
    });

    return result.recordset.length > 0;
  }

  async getDesignLayout(
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<{ iconLayout: unknown[] | null; author: string } | null> {
    if (!ownerUserId) throw new ValidationError('ownerUserId is required');
    const table = vetTableForLanguage(language);

    // COALESCE(author, "userId") (migration 119): a legacy/unattributed row is treated as
    // authored by its owner, so a copy of it still carries a stable author forward.
    const result = await this.dbManager.executeQuery<{ iconLayout: unknown[] | null; author: string }>(async (client) => {
      return await client.query(`
        SELECT "iconLayout", COALESCE(author, "userId") AS author FROM ${table}
        WHERE "userId" = $1 AND "entryKey" = $2 AND language = $3
      `, [ownerUserId, entryKey, language]);
    });

    return result.recordset[0] ?? null;
  }

  // ── Design library + USE mode (migration 210, docs/COMMUNITY_PAGE.md) ──────────────────

  async addToDesignLibrary(
    userId: string,
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<boolean> {
    if (!userId) throw new ValidationError('userId is required');
    if (!ownerUserId) throw new ValidationError('ownerUserId is required');
    // ON CONFLICT DO NOTHING on uq_design_library_entry: a repeat "Add" is a no-op, reported as
    // `false` so the client can say "already in Designs" rather than erroring.
    const result = await this.dbManager.executeQuery<{ id: number }>(async (client) => {
      return await client.query(`
        INSERT INTO design_library ("userId", "ownerUserId", "entryKey", language)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT ("userId", "ownerUserId", "entryKey", language) DO NOTHING
        RETURNING id
      `, [userId, ownerUserId, entryKey, language]);
    });
    return result.recordset.length > 0;
  }

  async removeFromDesignLibrary(
    userId: string,
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<{ removed: boolean; wasUsing: boolean }> {
    if (!userId) throw new ValidationError('userId is required');
    if (!ownerUserId) throw new ValidationError('ownerUserId is required');
    const table = vetTableForLanguage(language);
    // ONE statement, so the library row and the card's link go together: a card must never be
    // left linked to a design that is no longer in its owner's library. `wasUsing` lets the
    // client's Undo put the link back (addToDesignLibrary + setUsingDesign).
    const result = await this.dbManager.executeQuery<{ removed: number; wasUsing: number }>(async (client) => {
      return await client.query(`
        WITH del AS (
          DELETE FROM design_library
          WHERE "userId" = $1 AND "ownerUserId" = $2 AND "entryKey" = $3 AND language = $4
          RETURNING 1
        ), unlink AS (
          UPDATE ${table} SET "usingDesignOwnerId" = NULL
          WHERE "userId" = $1 AND "entryKey" = $3 AND language = $4 AND "usingDesignOwnerId" = $2
          RETURNING 1
        )
        SELECT (SELECT COUNT(*) FROM del)::int AS removed, (SELECT COUNT(*) FROM unlink)::int AS "wasUsing"
      `, [userId, ownerUserId, entryKey, language]);
    });
    const row = result.recordset[0];
    return { removed: (row?.removed ?? 0) > 0, wasUsing: (row?.wasUsing ?? 0) > 0 };
  }

  async setUsingDesign(
    userId: string,
    entryKey: string,
    language: string,
    ownerUserId: string,
  ): Promise<boolean> {
    if (!userId) throw new ValidationError('userId is required');
    if (!ownerUserId) throw new ValidationError('ownerUserId is required');
    const table = vetTableForLanguage(language);
    // Writes ONLY the link. The card's own iconLayout / textLayout / textColors / cardColor are
    // left untouched, so leaving USE mode later restores the learner's own work. False when the
    // viewer has no row for the word (the zoom's "Add to Design and use" needs the card).
    const result = await this.dbManager.executeQuery<{ id: number }>(async (client) => {
      return await client.query(`
        UPDATE ${table} SET "usingDesignOwnerId" = $4
        WHERE "userId" = $1 AND "entryKey" = $2 AND language = $3
        RETURNING id
      `, [userId, entryKey, language, ownerUserId]);
    });
    return result.recordset.length > 0;
  }

  async getDesignLibraryForEntry(
    viewerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<CommunityDesign[]> {
    if (!viewerUserId) throw new ValidationError('viewerUserId is required');
    if (!entryKey) throw new ValidationError('entryKey is required');

    // Starts FROM the library row and LEFT-joins the owner's card, so a saved design that has
    // since gone away (card deleted, reset to basic) still comes back — flagged
    // `available = false` — and the learner can still see and remove it from the tray.
    // An unavailable design's look columns are nulled so a stale layout is never rendered.
    const result = await this.dbManager.executeQuery<CommunityDesign>(async (client) => {
      return await client.query(`
        SELECT
          dl."ownerUserId"                         AS "ownerUserId",
          owner.name                               AS "ownerName",
          COALESCE(ve.author, dl."ownerUserId")    AS "authorUserId",
          author_u.name                            AS "authorName",
          dl."entryKey"                            AS "entryKey",
          dl.language                              AS language,
          (ve.id IS NOT NULL AND ${IS_ADVANCED_LAYOUT}) AS available,
          CASE WHEN ${IS_ADVANCED_LAYOUT} THEN ve."iconLayout" END AS "iconLayout",
          CASE WHEN ${IS_ADVANCED_LAYOUT} THEN ve."textLayout" END AS "textLayout",
          CASE WHEN ${IS_ADVANCED_LAYOUT} THEN ve."textColors" END AS "textColors",
          CASE WHEN ${IS_ADVANCED_LAYOUT} THEN ve."cardColor"  END AS "cardColor",
          TRUE                                     AS "inDesigns",
          EXISTS (
            SELECT 1 FROM ${vetTableForLanguage(language)} mine
            WHERE mine."userId" = $1 AND mine."entryKey" = dl."entryKey" AND mine.language = dl.language
          ) AS "inLibrary",
          EXISTS (
            SELECT 1 FROM ${vetTableForLanguage(language)} using_card
            WHERE using_card."userId" = $1 AND using_card."entryKey" = dl."entryKey"
              AND using_card.language = dl.language AND using_card."usingDesignOwnerId" = dl."ownerUserId"
          ) AS "usingThis",
          de.pronunciation,
          de.tone,
          de.script,
          de.definition,
          de."definitionClusters",
          ve."selectedSense",
          0 AS "voteCountThisWeek"
        FROM design_library dl
        JOIN users owner ON owner.id = dl."ownerUserId"
        LEFT JOIN ${vetReadFrom(language)}
          ON ve."userId" = dl."ownerUserId" AND ve."entryKey" = dl."entryKey" AND ve.language = dl.language
        LEFT JOIN users author_u ON author_u.id = COALESCE(ve.author, dl."ownerUserId")
        ${DICT_JOIN}
        WHERE dl."userId" = $1 AND dl."entryKey" = $2 AND dl.language = $3
        ORDER BY dl."addedAt" DESC, dl.id DESC   -- newest saved first
      `, [viewerUserId, entryKey, language]);
    });

    return result.recordset.map(this.normalize);
  }

  // pg returns jsonb already parsed and the COUNT cast as a JS number; coerce defensively so
  // the API contract (numeric voteCountThisWeek, boolean inLibrary) holds regardless of driver.
  private normalize(row: any): CommunityDesign {
    // dupRank is an internal window value from the dedupe subquery — never part of the API shape;
    // designedAt (the scoped feeds) only orders the New feed.
    // definitionClusters / selectedSense are likewise internal: they exist only to feed the
    // display resolvers below, and dropping them here keeps `CommunityDesign` unchanged.
    const { dupRank, definitionClusters, selectedSense, designedAt, ...rest } = row;
    return {
      ...rest,
      // Sense-resolved rather than read straight off det. The `pronunciation` column is the
      // unreviewed CEDICT seed handed to the clusterer, so a corrected heteronym keeps the
      // wrong reading there forever (重点 = `chóng diǎn` in the column, `zhòng diǎn` in its
      // clusters) — a community card would print different pinyin than the same word's
      // flashcard. See docs/DEFINITION_CLUSTERS.md.
      pronunciation: resolveDisplayPronunciation({ ...row, definitionClusters, selectedSense }),
      definition: resolveDisplayDefinition({ ...row, definitionClusters, selectedSense }),
      voteCountThisWeek: Number(row.voteCountThisWeek) || 0,
      inLibrary: row.inLibrary === true,
      inDesigns: row.inDesigns === true,
      usingThis: row.usingThis === true,
      // Tray rows only (getDesignLibraryForEntry); feed rows are advanced by construction.
      ...(row.available !== undefined ? { available: row.available === true } : {}),
    };
  }
}
