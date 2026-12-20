import { Request, Response } from 'express';
import { SentenceTilesService } from '../services/SentenceTilesService.js';
import { requireUserId, handleControllerError } from '../utils/controllerUtils.js';
import { resolveTimezone, streakDateOf } from '../utils/streakDate.js';
import type {
  SentenceTilesChatResponse,
  SentenceTilesCreateBody,
  SentenceTilesListResponse,
  SentenceTilesPlayBody,
  SentenceTilesSendMessageBody,
} from '../contracts/sentenceTiles.js';

/**
 * Sentence Tiles HTTP layer (docs/SENTENCE_TILES_GAME.md § "Endpoints").
 *
 *   GET  /api/sentenceTiles/games                       → SentenceTilesListResponse
 *   POST /api/sentenceTiles/games {opponentId}          → SentenceTilesGameView (a draft; you move first)
 *   POST /api/sentenceTiles/match                       → SentenceTilesMatchResponse ("vs Strangers": joined / created / waiting)
 *   POST /api/sentenceTiles/solo                        → SentenceTilesGameView (your solo game in progress, else a new draft)
 *   POST /api/sentenceTiles/games/:id/suggest           → SentenceTilesSuggestResponse (solo: the AI finds a line; nothing is played)
 *   POST /api/sentenceTiles/games/:id/finish            → SentenceTilesMoveResponse (solo: call the game done)
 *   GET  /api/sentenceTiles/words?term=&page=           → SentenceTilesLookupResponse (the quick dictionary, with prices)
 *   GET  /api/sentenceTiles/segment?text=               → SentenceTilesSegmentResponse (the sentence box: text → tiles)
 *   GET  /api/sentenceTiles/games/:id[?since=N[&chatSince=M]] → SentenceTilesGameView, or 204 when still at
 *                                                          version N (and, with chatSince, newest chat message M)
 *   POST /api/sentenceTiles/games/:id/messages {body}   → SentenceTilesChatResponse (the whole thread)
 *   GET  /api/sentenceTiles/games/:id/moves/:moveId/verdict → SentenceTilesVerdictView (the moves log's popup)
 *   POST /api/sentenceTiles/games/:id/play              → SentenceTilesMoveResponse
 *   POST /api/sentenceTiles/games/:id/pass              → SentenceTilesMoveResponse
 *   POST /api/sentenceTiles/games/:id/resign            → SentenceTilesMoveResponse
 *   POST /api/sentenceTiles/games/:id/decline           → SentenceTilesMoveResponse (opponent, unaccepted)
 *   POST /api/sentenceTiles/games/:id/cancel            → SentenceTilesMoveResponse (challenger, pending)
 *   DELETE /api/sentenceTiles/games/:id                 → 204 (scrap your draft; no-op otherwise)
 *
 * Every request may carry `tz` (query on GET, body on POST): the caller's IANA zone, which
 * decides the local day the judge budget counts against — the dictionary AI cap's convention.
 *
 * LAYER: controller. Extracts the caller + inputs, hands off to SentenceTilesService, maps DAL
 * errors via handleControllerError. No policy here.
 */
export class SentenceTilesController {
  constructor(private service: SentenceTilesService) {}

  /** The local streak-day for the caller's timezone (falls back to the server default). */
  private usageDate(tz: unknown): string {
    return streakDateOf(new Date(), resolveTimezone(typeof tz === 'string' ? tz : undefined));
  }

  async listGames(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const body: SentenceTilesListResponse = { games: await this.service.listGames(userId) };
      res.json(body);
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.listGames');
    }
  }

  async createGame(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const body = (req.body ?? {}) as SentenceTilesCreateBody & { tz?: string };
      res.status(201).json(await this.service.createGame(userId, body.opponentId, this.usageDate(body.tz)));
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.createGame');
    }
  }

  /** "vs Strangers": 201 when it made a new game, 200 when it found one. */
  async matchStranger(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const out = await this.service.matchStranger(userId, this.usageDate(req.body?.tz));
      res.status(out.outcome === 'created' ? 201 : 200).json(out);
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.matchStranger');
    }
  }

  /** Solo: reopen the caller's game in progress, or start one. */
  async startSolo(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      res.json(await this.service.startSolo(userId, this.usageDate(req.body?.tz)));
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.startSolo');
    }
  }

  /** Solo: the AI button. */
  async suggestLine(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      res.json(await this.service.suggestLine(userId, req.params.id, this.usageDate(req.body?.tz)));
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.suggestLine');
    }
  }

  /** The heartbeat poll and the initial load share this: `?since=` turns it into a 204 check. */
  async getGame(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const sinceRaw = req.query.since;
      const since = typeof sinceRaw === 'string' && /^\d+$/.test(sinceRaw) ? Number(sinceRaw) : undefined;
      const chatRaw = req.query.chatSince;
      const chatSince = typeof chatRaw === 'string' && /^\d+$/.test(chatRaw) ? Number(chatRaw) : undefined;
      const view = await this.service.getGame(userId, req.params.id, this.usageDate(req.query.tz), since, chatSince);
      if (!view) {
        res.status(204).end();
        return;
      }
      res.json(view);
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.getGame');
    }
  }

  /** Post a chat message; answers with the whole thread. */
  async sendMessage(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const body = (req.body ?? {}) as SentenceTilesSendMessageBody;
      const out: SentenceTilesChatResponse = { chat: await this.service.sendMessage(userId, req.params.id, body.body) };
      res.json(out);
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.sendMessage');
    }
  }

  /** Reopen one judged move's verdict popup (the moves log). */
  async getMoveVerdict(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const moveId = /^\d+$/.test(req.params.moveId ?? '') ? Number(req.params.moveId) : NaN;
      res.json(await this.service.getMoveVerdict(userId, req.params.id, moveId));
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.getMoveVerdict');
    }
  }

  async play(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const body = (req.body ?? {}) as SentenceTilesPlayBody;
      res.json(
        await this.service.playTiles(userId, req.params.id, body.placements, body.direction, this.usageDate(body.tz))
      );
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.play');
    }
  }

  /** The quick dictionary: a page of search results with their prices. */
  async lookupWords(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const term = typeof req.query.term === 'string' ? req.query.term : '';
      const page = typeof req.query.page === 'string' && /^\d{1,4}$/.test(req.query.page) ? Number(req.query.page) : 1;
      res.json(await this.service.lookupWords(userId, term, page));
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.lookupWords');
    }
  }

  /** The sentence box: the words of a typed sentence, with their prices. */
  async segmentText(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const text = typeof req.query.text === 'string' ? req.query.text : '';
      res.json(await this.service.segmentText(userId, text));
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.segmentText');
    }
  }

  async pass(req: Request, res: Response): Promise<void> {
    await this.simpleMove(req, res, 'pass');
  }

  async resign(req: Request, res: Response): Promise<void> {
    await this.simpleMove(req, res, 'resign');
  }

  /** Solo: call the game done. */
  async finishSolo(req: Request, res: Response): Promise<void> {
    await this.simpleMove(req, res, 'finishSolo');
  }

  async decline(req: Request, res: Response): Promise<void> {
    await this.simpleMove(req, res, 'decline');
  }

  async cancel(req: Request, res: Response): Promise<void> {
    await this.simpleMove(req, res, 'cancel');
  }

  /** Scrap the caller's draft (fired on leaving the page). Always 204 — it is a no-op on anything else. */
  async discardDraft(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      await this.service.discardDraft(userId, req.params.id);
      res.status(204).end();
    } catch (error) {
      handleControllerError(error, res, 'SentenceTilesController.discardDraft');
    }
  }

  /** The body-less moves share one shape. */
  private async simpleMove(req: Request, res: Response, move: 'pass' | 'resign' | 'decline' | 'cancel' | 'finishSolo'): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const usageDate = this.usageDate(req.body?.tz);
      res.json(await this.service[move](userId, req.params.id, usageDate));
    } catch (error) {
      handleControllerError(error, res, `SentenceTilesController.${move}`);
    }
  }
}
