import { Router } from 'express';
import { authenticateToken } from '../authMiddleware.js';
import { onDeckVocabController } from '../dal/setup.js';
import { handle } from './asyncHandler.js';

/**
 * OnDeck vocab set routes — /api/onDeck/*
 *
 * LAYER: HTTP route layer (registration only). Split out of server.ts; paths unchanged.
 * "library" in these paths is the internal name for the user-facing "Learning"
 * bucket — backend contract, do not rename (see CLAUDE.md).
 */
const router = Router();

// Get all library cards (vocab entries from *-library OnDeck sets)
router.get('/api/onDeck/libraryCards', authenticateToken, handle(onDeckVocabController.getLibraryCards, onDeckVocabController));

// The contents of one built-in collection (?collection=all|learn-now|mastered|
// mastered-reading|mastered-writing) — the Deck Tower's card library reads `all`.
router.get('/api/onDeck/collectionCards', authenticateToken, handle(onDeckVocabController.getCollectionCards, onDeckVocabController));

// Get distributed working loop (1 Mastered, 2 Comfortable, 2 Unfamiliar, 5 Target)
router.get('/api/onDeck/distributedWorkingLoop', authenticateToken, handle(onDeckVocabController.getDistributedWorkingLoop, onDeckVocabController));

// Replacements for the loop cards an flp game break cleared (docs/FLP_GAME_BREAKS.md § 4a)
router.get('/api/onDeck/loopRefill', authenticateToken, handle(onDeckVocabController.getLoopRefill, onDeckVocabController));

// Per-category library card counts (the card library's band figures, the Account page)
router.get('/api/onDeck/categoryCounts', authenticateToken, handle(onDeckVocabController.getCategoryCounts, onDeckVocabController));
// Mastered counts per mastery bar (migration 143).
router.get('/api/onDeck/masteredCounts', authenticateToken, handle(onDeckVocabController.getMasteredCounts, onDeckVocabController));
router.get('/api/onDeck/masteredCounts/allLanguages', authenticateToken, handle(onDeckVocabController.getCoreMasteredAllLanguages, onDeckVocabController));
// Off-cooldown counts per band of one bar — the Deck Tower's Learning deck.
router.get('/api/onDeck/flpReadyCounts', authenticateToken, handle(onDeckVocabController.getFlpReadyCounts, onDeckVocabController));

// Bubble-match game pool (15 Target + 10 Comfortable by default)
router.get('/api/onDeck/gamePool', authenticateToken, handle(onDeckVocabController.getGamePool, onDeckVocabController));

// Word Search game grid (2 Unfamiliar + 10 Target + 6 Comfortable + 2 Mastered by default)
router.get('/api/onDeck/wordSearchGrid', authenticateToken, handle(onDeckVocabController.getWordSearchGrid, onDeckVocabController));

export default router;
