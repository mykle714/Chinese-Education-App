import { Router } from 'express';
import { authenticateToken } from '../authMiddleware.js';
import { followsController } from '../dal/setup.js';
import { handle } from './asyncHandler.js';

/**
 * Follow + block routes — /api/follows/*, /api/blocks/* (migration 219).
 *
 * LAYER: HTTP route layer (registration only). See docs/FOLLOW_FEATURE.md § "Endpoints".
 *
 * ⚠️ ORDERING: the fixed-segment GETs (leaderboard / following / followers / search) are
 * declared ABOVE the `:userId` routes. Today `:userId` takes only PUT/DELETE, so nothing
 * collides, but a future `GET /api/follows/:userId` would otherwise swallow them.
 *
 * Follow and block are PUT/DELETE on the target's id rather than POSTs of a request body:
 * each is an idempotent "make this edge exist / not exist", so a retried tap is harmless.
 */
const router = Router();

router.get('/api/follows/leaderboard', authenticateToken, handle(followsController.getLeaderboard, followsController));
router.get('/api/follows/following', authenticateToken, handle(followsController.getFollowing, followsController));
router.get('/api/follows/followers', authenticateToken, handle(followsController.getFollowers, followsController));
router.get('/api/follows/followers/new-count', authenticateToken, handle(followsController.getNewFollowerCount, followsController));
router.get('/api/follows/search', authenticateToken, handle(followsController.search, followsController));
router.put('/api/follows/:userId', authenticateToken, handle(followsController.follow, followsController));
router.delete('/api/follows/:userId', authenticateToken, handle(followsController.unfollow, followsController));

router.get('/api/blocks', authenticateToken, handle(followsController.getBlocked, followsController));
router.put('/api/blocks/:userId', authenticateToken, handle(followsController.block, followsController));
router.delete('/api/blocks/:userId', authenticateToken, handle(followsController.unblock, followsController));

export default router;
