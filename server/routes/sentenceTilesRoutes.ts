import { Router } from 'express';
import { authenticateToken } from '../authMiddleware.js';
import { sentenceTilesController } from '../dal/setup.js';
import { handle } from './asyncHandler.js';

/**
 * Sentence Tiles routes — /api/sentenceTiles/*
 *
 * LAYER: HTTP route layer (registration only). Mounted in server.ts behind
 * FEATURE_FLAGS.sentenceTiles. See docs/SENTENCE_TILES_GAME.md § "Endpoints"; the controller
 * header lists the request/response shapes. Writes also pass the global writeLimiter.
 */
const router = Router();
const c = sentenceTilesController;

router.get('/api/sentenceTiles/games', authenticateToken, handle(c.listGames, c));
router.post('/api/sentenceTiles/games', authenticateToken, handle(c.createGame, c));
// "vs Strangers" (migration 221): join an open game at the caller's level, else start one.
router.post('/api/sentenceTiles/match', authenticateToken, handle(c.matchStranger, c));
// Solo (migration 223): reopen the caller's game in progress, else start one.
router.post('/api/sentenceTiles/solo', authenticateToken, handle(c.startSolo, c));
// The quick dictionary: dictionary search with each word's price.
router.get('/api/sentenceTiles/words', authenticateToken, handle(c.lookupWords, c));
// The sentence box: typed text split into tiles (gsa).
router.get('/api/sentenceTiles/segment', authenticateToken, handle(c.segmentText, c));
router.get('/api/sentenceTiles/games/:id', authenticateToken, handle(c.getGame, c));
router.delete('/api/sentenceTiles/games/:id', authenticateToken, handle(c.discardDraft, c));
router.get('/api/sentenceTiles/games/:id/moves/:moveId/verdict', authenticateToken, handle(c.getMoveVerdict, c));
router.post('/api/sentenceTiles/games/:id/play', authenticateToken, handle(c.play, c));
router.post('/api/sentenceTiles/games/:id/pass', authenticateToken, handle(c.pass, c));
router.post('/api/sentenceTiles/games/:id/resign', authenticateToken, handle(c.resign, c));
router.post('/api/sentenceTiles/games/:id/decline', authenticateToken, handle(c.decline, c));
router.post('/api/sentenceTiles/games/:id/cancel', authenticateToken, handle(c.cancel, c));
router.post('/api/sentenceTiles/games/:id/finish', authenticateToken, handle(c.finishSolo, c));
router.post('/api/sentenceTiles/games/:id/suggest', authenticateToken, handle(c.suggestLine, c));
// Chat (migration 217): free text between the two players; never bumps the game's version.
router.post('/api/sentenceTiles/games/:id/messages', authenticateToken, handle(c.sendMessage, c));

export default router;
