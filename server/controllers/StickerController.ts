import { Request, Response } from 'express';
import { StickerService } from '../services/StickerService.js';
import { requireUserId, handleControllerError } from '../utils/controllerUtils.js';
import { resolveLanguage, resolveWriteLanguage } from '../utils/languageParam.js';
import type { PlaceStickerRequest } from '../contracts/stickers.js';

/**
 * StickerController — HTTP handlers for calendar stickers (docs/CALENDAR_STICKERS.md § 6b).
 * LAYER: controller (parse + respond only). Every response is scoped to ONE language: the
 * sticker calendar is per language (owner, 2026-12-12), like the minutes it is earned from.
 */
export class StickerController {
  constructor(private readonly stickerService: StickerService) {}

  /** GET /api/stickers?language=<lang>&yearMonth=YYYY-MM — a month's placements. */
  async listMonth(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const language = resolveLanguage(req.query.language);
      const yearMonth = typeof req.query.yearMonth === 'string' ? req.query.yearMonth : '';
      res.json(await this.stickerService.listMonth(userId, language, yearMonth));
    } catch (error) {
      handleControllerError(error, res, 'StickerController.listMonth');
    }
  }

  /** GET /api/stickers/pending?language=<lang> — the owed queue (docs/CALENDAR_STICKERS.md § 3b). */
  async listPending(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const language = resolveLanguage(req.query.language);
      res.json(await this.stickerService.listPending(userId, language));
    } catch (error) {
      handleControllerError(error, res, 'StickerController.listPending');
    }
  }

  /**
   * POST /api/stickers/place
   * Body: PlaceStickerRequest. 200 with the placed row; 409 when nothing is queued for
   * that day (already placed, or not earned).
   */
  async place(req: Request, res: Response): Promise<void> {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const body = (req.body ?? {}) as Partial<PlaceStickerRequest>;
      // Required, not defaulted: a sticker placed on the wrong language's calendar is permanent.
      const language = resolveWriteLanguage(body.language);
      if (!language) {
        res.status(400).json({ error: 'language is required', code: 'ERR_INVALID_LANGUAGE' });
        return;
      }
      const placed = await this.stickerService.place(
        userId,
        {
          language,
          streakDate: String(body.streakDate ?? ''),
          kind: body.kind as PlaceStickerRequest['kind'],
          x: body.x as number,
          y: body.y as number,
          angle: body.angle as number,
          size: body.size as number,
        }
      );
      res.json(placed);
    } catch (error) {
      handleControllerError(error, res, 'StickerController.place');
    }
  }
}
