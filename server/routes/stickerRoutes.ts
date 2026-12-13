import { Router } from 'express';
import { authenticateToken } from '../authMiddleware.js';
import { stickerController } from '../dal/setup.js';
import { handle } from './asyncHandler.js';

/**
 * Calendar sticker routes — /api/stickers/* (docs/CALENDAR_STICKERS.md § 6b).
 * LAYER: HTTP route layer (registration only). Mounted in server/server.ts.
 */
const router = Router();
const c = stickerController;

router.get('/api/stickers', authenticateToken, handle(c.listMonth, c));
router.get('/api/stickers/pending', authenticateToken, handle(c.listPending, c));
router.post('/api/stickers/place', authenticateToken, handle(c.place, c));

export default router;
