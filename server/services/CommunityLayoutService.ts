import { ICommunityLayoutDAL } from '../dal/interfaces/ICommunityLayoutDAL.js';
import { Language } from '../types/index.js';
import { ValidationError, NotFoundError } from '../types/dal.js';
import { isAdvancedLayout } from '../dal/shared/advancedLayout.js';

/**
 * The longest `entryKey` a vote may name.
 *
 * `community_layout_votes."entryKey"` is an unconstrained `VARCHAR` — no length, no
 * foreign key — so before this guard a single request could store a key of any size
 * the JSON body limit allowed. Sized well above the longest real headword in either
 * corpus; it is a sanity bound, not a linguistic rule.
 *
 * ⚠️ A `VARCHAR(64)` on the column would be the durable fix and would also cover the
 * rows already there. That is a schema change, so it is proposed rather than applied.
 */
const MAX_VOTE_ENTRY_KEY_LENGTH = 64;

function assertVotableEntryKey(entryKey: string): void {
  if (typeof entryKey !== 'string' || entryKey.trim().length === 0) {
    throw new ValidationError('entryKey is required');
  }
  if (entryKey.length > MAX_VOTE_ENTRY_KEY_LENGTH) {
    throw new ValidationError(`entryKey must be ${MAX_VOTE_ENTRY_KEY_LENGTH} characters or fewer`);
  }
}
import {
  CommunityDesign,
  CommunityFeedScope,
  VotedDesignKey,
  VoteResult,
  AddDesignResult,
  RemoveDesignResult,
} from '../types/community.js';

/**
 * Orchestrates the Community page (docs/COMMUNITY_PAGE.md): paginated feeds of other users'
 * advanced card-icon layouts, the once-a-week upvote rule, and the design library + USE-mode
 * link (migration 210) that replaced copying a design onto the viewer's card.
 */
export class CommunityLayoutService {
  constructor(
    private communityLayoutDAL: ICommunityLayoutDAL,
  ) {}

  getTopFeed(
    viewerUserId: string,
    language: Language,
    scope: CommunityFeedScope,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]> {
    return this.communityLayoutDAL.getTopFeed(viewerUserId, language, scope, excludeAuthors, excludeKeys, limit);
  }

  /** Designs made this week (vet "designedAt", migration 214), newest first. */
  getNewFeed(
    viewerUserId: string,
    language: Language,
    scope: CommunityFeedScope,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]> {
    return this.communityLayoutDAL.getNewFeed(viewerUserId, language, scope, excludeAuthors, excludeKeys, limit);
  }

  getDesignsForEntry(
    viewerUserId: string,
    language: Language,
    entryKey: string,
    excludeAuthors: string[],
    excludeKeys: string[],
    limit: number,
  ): Promise<CommunityDesign[]> {
    return this.communityLayoutDAL.getDesignsForEntry(viewerUserId, language, entryKey, excludeAuthors, excludeKeys, limit);
  }

  getMyVotesThisWeek(viewerUserId: string): Promise<VotedDesignKey[]> {
    return this.communityLayoutDAL.getMyVotesThisWeek(viewerUserId);
  }

  /** Cast a vote (rejected with 'already-voted' if the viewer already voted this design this week). */
  async vote(
    voterUserId: string,
    ownerUserId: string,
    entryKey: string,
    language: Language,
  ): Promise<VoteResult> {
    if (voterUserId === ownerUserId) {
      // Shouldn't reach here (feeds exclude the viewer's own designs), but guard anyway.
      throw new ValidationError('You cannot vote for your own design');
    }
    assertVotableEntryKey(entryKey);
    // THE DESIGN MUST EXIST. `community_layout_votes` has FKs on both user columns
    // but none on `entryKey` — nothing tied a vote to a real design, so a hand-rolled
    // POST could write vote rows naming words the owner has never laid out, and the
    // tally for a design is a COUNT over exactly those rows. `addDesign` re-checks
    // the snapshot for the same reason (an owner may change a design between page
    // load and action).
    const snapshot = await this.communityLayoutDAL.getDesignLayout(ownerUserId, entryKey, language);
    if (!snapshot || !isAdvancedLayout(snapshot.iconLayout)) {
      throw new NotFoundError('That design no longer exists');
    }
    return this.communityLayoutDAL.recordVote(voterUserId, ownerUserId, entryKey, language);
  }

  /** Remove the voter's vote for a design this week (toggle off). Idempotent: false if none existed. */
  unvote(
    voterUserId: string,
    ownerUserId: string,
    entryKey: string,
    language: Language,
  ): Promise<boolean> {
    // Length-checked but NOT existence-checked: removing a vote is subtractive, so a
    // key naming nothing simply deletes nothing. Requiring the design to still exist
    // would make a vote un-removable the moment its owner deleted the layout.
    assertVotableEntryKey(entryKey);
    return this.communityLayoutDAL.removeVote(voterUserId, ownerUserId, entryKey, language);
  }

  /**
   * "Add to Designs" (and, with `use`, "Add to Design and use") — migration 210.
   *
   * Saves a bookmark to the owner's design in the viewer's library; with `use` it also links the
   * viewer's card for that word to it (USE mode — the card renders the design LIVE, its own look
   * kept underneath). One entry point for every caller that ends with "this design is in my
   * library": the Community zoom's two keys, the editor's Save in use mode, and the tray's Undo
   * after a remove (which re-links when the removed design was in use).
   *
   *   - own design                → ValidationError (the feeds never offer it)
   *   - design gone / not advanced → NotFoundError
   *   - `use` and no card for the word → NotFoundError, and NOTHING is saved (the owner chose
   *     2026-12-07 that neither key adds the card; the client disables "…and use" until then)
   *
   * The link is written BEFORE the library row so the no-card case saves nothing. If the
   * library insert then failed, the card would be linked to a design missing from its tray —
   * harmless (it still renders, and saving another mode clears it), so no transaction.
   */
  async addDesign(
    viewerUserId: string,
    ownerUserId: string,
    entryKey: string,
    language: Language,
    use: boolean,
  ): Promise<AddDesignResult> {
    if (viewerUserId === ownerUserId) {
      throw new ValidationError('You cannot save your own design');
    }
    assertVotableEntryKey(entryKey);
    const snapshot = await this.communityLayoutDAL.getDesignLayout(ownerUserId, entryKey, language);
    if (!snapshot || !isAdvancedLayout(snapshot.iconLayout)) {
      throw new NotFoundError('That design is no longer available');
    }
    if (use) {
      const linked = await this.communityLayoutDAL.setUsingDesign(viewerUserId, entryKey, language, ownerUserId);
      if (!linked) throw new NotFoundError('Add this word to your cards before using a design on it');
    }
    const added = await this.communityLayoutDAL.addToDesignLibrary(viewerUserId, ownerUserId, entryKey, language);
    return { added, using: use };
  }

  /**
   * Remove a design from the viewer's library. Unlinks the viewer's card in the same statement
   * if it was using the design (a card is never linked to a design outside its library).
   * Not existence-checked, like `unvote`: removal is subtractive and must work for a design
   * whose owner has since deleted it.
   */
  removeDesign(
    viewerUserId: string,
    ownerUserId: string,
    entryKey: string,
    language: Language,
  ): Promise<RemoveDesignResult> {
    assertVotableEntryKey(entryKey);
    return this.communityLayoutDAL.removeFromDesignLibrary(viewerUserId, ownerUserId, entryKey, language);
  }

  /** The viewer's saved designs for one word (the editor's use tray), newest first. */
  getDesignLibraryForEntry(viewerUserId: string, entryKey: string, language: Language): Promise<CommunityDesign[]> {
    assertVotableEntryKey(entryKey);
    return this.communityLayoutDAL.getDesignLibraryForEntry(viewerUserId, entryKey, language);
  }
}
