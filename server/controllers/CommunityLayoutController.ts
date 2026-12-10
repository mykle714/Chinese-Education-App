import { Request, Response } from 'express';
import { CommunityLayoutService } from '../services/CommunityLayoutService.js';
import { requireUserId, getUserLanguage, handleControllerError } from '../utils/controllerUtils.js';
import { Language } from '../types/index.js';
import type { CommunityFeedScope } from '../types/community.js';

// A page never returns more than this many designs (guards against a client asking for a huge
// page). The UI requests 10 (the "set of 10" in the spec).
const MAX_PAGE = 30;
const DEFAULT_PAGE = 10;

/**
 * HTTP layer for the Community page (docs/COMMUNITY_PAGE.md).
 *
 * POST /api/community/topFeed      { language?, scope?, excludeAuthors[], excludeKeys[], limit? }
 * POST /api/community/newFeed      { language?, scope?, excludeAuthors[], excludeKeys[], limit? }
 * POST /api/community/entryFeed    { entryKey, language?, excludeAuthors[], excludeKeys[], limit? }
 * GET  /api/community/myVotes
 * POST /api/community/vote          { ownerUserId, entryKey, language? }
 * POST /api/community/unvote        { ownerUserId, entryKey, language? }
 * POST /api/community/designs/add    { ownerUserId, entryKey, language?, use? }
 * POST /api/community/designs/remove { ownerUserId, entryKey, language? }
 * POST /api/community/designs/forEntry { entryKey, language? }
 *
 * Feeds are POST (not GET) so the growing exclude lists aren't bound by URL length.
 * `excludeAuthors`/`excludeKeys` are parallel arrays naming already-shown (authorUserId, entryKey)
 * pairs, so infinite scroll never repeats a design — keyed on the design's AUTHOR (migration 119)
 * so other users' copies of an already-shown design are suppressed too.
 */
export class CommunityLayoutController {
  constructor(private service: CommunityLayoutService) {}

  // Resolve the request language: trust an explicit 'zh'|'es' from the body, else fall back to
  // the user's saved study language.
  private async resolveLanguage(req: Request, userId: string): Promise<Language> {
    const raw = req.body?.language;
    if (raw === 'zh' || raw === 'es') return raw;
    return getUserLanguage(userId);
  }

  // Parse + sanitize the exclude pair-arrays and page size from a feed request body.
  private parsePaging(req: Request): { excludeAuthors: string[]; excludeKeys: string[]; limit: number } {
    const authors = Array.isArray(req.body?.excludeAuthors) ? req.body.excludeAuthors.filter((s: unknown) => typeof s === 'string') : [];
    const keys = Array.isArray(req.body?.excludeKeys) ? req.body.excludeKeys.filter((s: unknown) => typeof s === 'string') : [];
    // unnest() pairs them positionally, so they MUST be the same length — truncate to the shorter.
    const n = Math.min(authors.length, keys.length);
    const rawLimit = Number(req.body?.limit);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), MAX_PAGE) : DEFAULT_PAGE;
    return { excludeAuthors: authors.slice(0, n), excludeKeys: keys.slice(0, n), limit };
  }

  // The feed's word scope (CommunityFeedScope): 'mine' only when asked for; anything else is 'all'.
  private parseScope(req: Request): CommunityFeedScope {
    return req.body?.scope === 'mine' ? 'mine' : 'all';
  }

  /** POST /api/community/topFeed — ranked by votes this week. */
  async topFeed(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const language = await this.resolveLanguage(req, userId);
      const { excludeAuthors, excludeKeys, limit } = this.parsePaging(req);
      const designs = await this.service.getTopFeed(userId, language, this.parseScope(req), excludeAuthors, excludeKeys, limit);
      res.json({ designs });
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.topFeed');
    }
  }

  /** POST /api/community/newFeed — designed this week, newest first. */
  async newFeed(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const language = await this.resolveLanguage(req, userId);
      const { excludeAuthors, excludeKeys, limit } = this.parsePaging(req);
      const designs = await this.service.getNewFeed(userId, language, this.parseScope(req), excludeAuthors, excludeKeys, limit);
      res.json({ designs });
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.newFeed');
    }
  }

  /** POST /api/community/entryFeed — designs for one word, ranked by votes this week. */
  async entryFeed(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const entryKey = req.body?.entryKey;
      if (typeof entryKey !== 'string' || !entryKey.trim()) {
        res.status(400).json({ error: 'entryKey is required', code: 'ERR_INVALID_INPUT' });
        return;
      }
      const language = await this.resolveLanguage(req, userId);
      const { excludeAuthors, excludeKeys, limit } = this.parsePaging(req);
      const designs = await this.service.getDesignsForEntry(userId, language, entryKey.trim(), excludeAuthors, excludeKeys, limit);
      res.json({ designs });
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.entryFeed');
    }
  }

  /** GET /api/community/myVotes — design keys the viewer voted on this week. */
  async myVotes(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const votes = await this.service.getMyVotesThisWeek(userId);
      res.json({ votes });
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.myVotes');
    }
  }

  /** POST /api/community/vote */
  async vote(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { ownerUserId, entryKey } = req.body ?? {};
      if (typeof ownerUserId !== 'string' || typeof entryKey !== 'string' || !entryKey.trim()) {
        res.status(400).json({ error: 'ownerUserId and entryKey are required', code: 'ERR_INVALID_INPUT' });
        return;
      }
      const language = await this.resolveLanguage(req, userId);
      const result = await this.service.vote(userId, ownerUserId, entryKey.trim(), language);
      res.json({ result });
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.vote');
    }
  }

  /** POST /api/community/unvote — toggle a vote off (remove this week's vote for the design). */
  async unvote(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { ownerUserId, entryKey } = req.body ?? {};
      if (typeof ownerUserId !== 'string' || typeof entryKey !== 'string' || !entryKey.trim()) {
        res.status(400).json({ error: 'ownerUserId and entryKey are required', code: 'ERR_INVALID_INPUT' });
        return;
      }
      const language = await this.resolveLanguage(req, userId);
      const removed = await this.service.unvote(userId, ownerUserId, entryKey.trim(), language);
      res.json({ removed });
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.unvote');
    }
  }

  // Shared body parse for the three design-library writes: the design identity.
  private parseDesignKey(req: Request, res: Response): { ownerUserId: string; entryKey: string } | null {
    const { ownerUserId, entryKey } = req.body ?? {};
    if (typeof ownerUserId !== 'string' || typeof entryKey !== 'string' || !entryKey.trim()) {
      res.status(400).json({ error: 'ownerUserId and entryKey are required', code: 'ERR_INVALID_INPUT' });
      return null;
    }
    return { ownerUserId, entryKey: entryKey.trim() };
  }

  /**
   * POST /api/community/designs/add — "Add to Designs"; `use: true` also links the viewer's
   * card ("Add to Design and use", the editor's use-mode Save, the tray's Undo). Migration 210.
   */
  async addDesign(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const key = this.parseDesignKey(req, res);
      if (!key) return;
      const language = await this.resolveLanguage(req, userId);
      const result = await this.service.addDesign(userId, key.ownerUserId, key.entryKey, language, req.body?.use === true);
      res.json(result);
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.addDesign');
    }
  }

  /** POST /api/community/designs/remove — remove from the library (unlinks the card if using it). */
  async removeDesign(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const key = this.parseDesignKey(req, res);
      if (!key) return;
      const language = await this.resolveLanguage(req, userId);
      const result = await this.service.removeDesign(userId, key.ownerUserId, key.entryKey, language);
      res.json(result);
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.removeDesign');
    }
  }

  /** POST /api/community/designs/forEntry — the viewer's saved designs for one word (use tray). */
  async designsForEntry(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const entryKey = req.body?.entryKey;
      if (typeof entryKey !== 'string' || !entryKey.trim()) {
        res.status(400).json({ error: 'entryKey is required', code: 'ERR_INVALID_INPUT' });
        return;
      }
      const language = await this.resolveLanguage(req, userId);
      const designs = await this.service.getDesignLibraryForEntry(userId, entryKey.trim(), language);
      res.json({ designs });
    } catch (error) {
      handleControllerError(error, res, 'CommunityLayoutController.designsForEntry');
    }
  }
}
