import { CommunityDesign, CommunityFeedScope, VotedDesignKey, VoteResult } from '../../types/community.js';

/**
 * Data-access contract for community-shared advanced card-icon layouts and their upvotes
 * (community_layout_votes, migration 86). See docs/COMMUNITY_PAGE.md.
 *
 * "This week" everywhere means: since the VIEWER's most-recent-Sunday-04:00 in their local
 * timezone — the same boundary the wins/weeklies system uses (server/dal/shared/weekBoundary.ts).
 * Every feed/vote query is language-scoped and reads only OTHER users' advanced layouts
 * (server/dal/shared/advancedLayout.ts). `excludeAuthors`/`excludeKeys` are parallel arrays
 * naming (authorUserId, entryKey) pairs already shown to the client, so infinite scroll never
 * repeats a design — keyed on the AUTHOR (migration 119) so copies of an already-shown design
 * are excluded too. Feeds additionally collapse same-word/same-author/equal-layout rows to one.
 */
export interface ICommunityLayoutDAL {
  /**
   * The Top feed — a page of other users' advanced layouts ranked by votes this week
   * (descending, stable tiebreak), excluding already-shown designs. `scope` 'mine' keeps only
   * words in the viewer's deck (CommunityFeedScope). `inLibrary` reflects whether the viewer
   * already owns each word.
   */
  getTopFeed(
    viewerUserId: string,
    language: string,
    scope: CommunityFeedScope,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]>;

  /**
   * The New feed — other users' layouts DESIGNED this week (vet "designedAt", migration 214),
   * newest first, same scope / dedupe / exclude rules as the Top feed.
   */
  getNewFeed(
    viewerUserId: string,
    language: string,
    scope: CommunityFeedScope,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]>;

  /**
   * The word feed — a page of other users' advanced layouts for ONE specific word (`entryKey`), ranked
   * by votes this week (descending, stable tiebreak), excluding already-shown designs. Backs the
   * Community page's search bar: "highest rated designs for this entry." `inLibrary` reflects
   * whether the viewer already owns the word.
   */
  getDesignsForEntry(
    viewerUserId: string,
    language: string,
    entryKey: string,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]>;

  /**
   * Every advanced layout ONE user has, oldest-entryKey-first — the card-design list on
   * their profile page (docs/USER_PROFILE_PAGE.md).
   *
   * Unlike the three feeds this is not a discovery surface, so it does NOT exclude the
   * viewer's own rows (a viewer may open their own profile) and does not collapse
   * duplicates (within one owner there are none). It pages by KEYSET on `entryKey`
   * — pass the previous page's last `entryKey` as `afterEntryKey`, or null for the
   * first page — because the order here is total and stable, unlike the feeds'.
   *
   * `voteCountThisWeek` and `inLibrary` are still resolved against the VIEWER, so the
   * same vote/apply controls work on a profile tile as on a feed tile.
   */
  getDesignsByOwner(
    viewerUserId: string,
    ownerUserId: string,
    language: string,
    afterEntryKey: string | null,
    limit: number,
  ): Promise<CommunityDesign[]>;

  /** The design keys the viewer has voted on since their current week boundary. */
  getMyVotesThisWeek(viewerUserId: string): Promise<VotedDesignKey[]>;

  /**
   * Cast a vote for a design, but only if the voter hasn't already voted for it this week.
   * Returns 'recorded' if inserted, 'already-voted' if a vote already exists in the window.
   */
  recordVote(
    voterUserId: string,
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<VoteResult>;

  /**
   * Remove the voter's vote for a design cast this week (the toggle/unvote action). Returns true
   * if a vote row was deleted, false if there was nothing to remove.
   */
  removeVote(
    voterUserId: string,
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<boolean>;

  /**
   * The owner's saved iconLayout for one design plus its author (migration 119, defaulted to the
   * owner when unattributed), or null if the row is gone. The apply flow carries `author` onto
   * the copy so attribution survives re-sharing.
   */
  getDesignLayout(
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<{ iconLayout: unknown[] | null; author: string } | null>;

  // ── Design library + USE mode (migration 210, docs/COMMUNITY_PAGE.md) ──

  /** Save a design to the user's library. False when it was already there (no-op). */
  addToDesignLibrary(userId: string, ownerUserId: string, entryKey: string, language: string): Promise<boolean>;

  /**
   * Remove a design from the user's library AND, in the same statement, unlink the user's card
   * if it was using it. `wasUsing` lets the client's Undo restore the link.
   */
  removeFromDesignLibrary(
    userId: string,
    ownerUserId: string,
    entryKey: string,
    language: string,
  ): Promise<{ removed: boolean; wasUsing: boolean }>;

  /** Link the user's card for this word to a design (writes only the link). False = no card. */
  setUsingDesign(userId: string, entryKey: string, language: string, ownerUserId: string): Promise<boolean>;

  /**
   * The user's saved designs for one word, newest first — the editor's use tray. Includes
   * designs that have since gone away, flagged `available: false` with no look.
   */
  getDesignLibraryForEntry(viewerUserId: string, entryKey: string, language: string): Promise<CommunityDesign[]>;
}
