import { Request, Response } from 'express';
import { FollowsService } from '../services/FollowsService.js';
import { requireUserId, handleControllerError } from '../utils/controllerUtils.js';

/**
 * Follow-graph HTTP layer (docs/FOLLOW_FEATURE.md § "Endpoints").
 *
 *   GET    /api/follows/leaderboard      → FollowLeaderboardResponse
 *   GET    /api/follows/following        → FollowUserSummary[]
 *   GET    /api/follows/followers        → FollowUserSummary[]
 *   GET    /api/follows/followers/new-count?since= → NewFollowerCountResponse
 *   GET    /api/follows/search?q=        → FollowUserSummary[]
 *   PUT    /api/follows/:userId          → 204 (follow; idempotent)
 *   DELETE /api/follows/:userId          → 204 (unfollow; idempotent)
 *   GET    /api/blocks                   → BlockedUserSummary[]
 *   PUT    /api/blocks/:userId           → 204 (block; idempotent)
 *   DELETE /api/blocks/:userId           → 204 (unblock; idempotent)
 *
 * LAYER: controller. Extracts the caller, hands off to FollowsService, maps thrown errors
 * to status codes via handleControllerError. No policy lives here.
 */
export class FollowsController {
  constructor(private followsService: FollowsService) {}

  /**
   * One GET handler shape for every read: resolve the caller, run `read`, send JSON.
   * The reads differ only in which service method they call.
   */
  private async sendRead(req: Request, res: Response, label: string, read: (userId: string) => Promise<unknown>) {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      res.json(await read(userId));
    } catch (error) {
      handleControllerError(error, res, `FollowsController.${label}`);
    }
  }

  /** The mutation twin of `sendRead`: run `write` against `:userId`, answer 204. */
  private async sendWrite(
    req: Request,
    res: Response,
    label: string,
    write: (userId: string, targetUserId: string) => Promise<void>
  ) {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      await write(userId, String(req.params.userId ?? ''));
      res.status(204).send();
    } catch (error) {
      handleControllerError(error, res, `FollowsController.${label}`);
    }
  }

  getLeaderboard(req: Request, res: Response) {
    return this.sendRead(req, res, 'getLeaderboard', (id) => this.followsService.getLeaderboard(id));
  }

  getFollowing(req: Request, res: Response) {
    return this.sendRead(req, res, 'getFollowing', (id) => this.followsService.listFollowing(id));
  }

  getFollowers(req: Request, res: Response) {
    return this.sendRead(req, res, 'getFollowers', (id) => this.followsService.listFollowers(id));
  }

  getNewFollowerCount(req: Request, res: Response) {
    return this.sendRead(req, res, 'getNewFollowerCount', (id) => this.followsService.countNewFollowers(id, req.query.since));
  }

  search(req: Request, res: Response) {
    return this.sendRead(req, res, 'search', (id) => this.followsService.searchUsers(id, req.query.q));
  }

  getBlocked(req: Request, res: Response) {
    return this.sendRead(req, res, 'getBlocked', (id) => this.followsService.listBlocked(id));
  }

  follow(req: Request, res: Response) {
    return this.sendWrite(req, res, 'follow', (id, target) => this.followsService.follow(id, target));
  }

  unfollow(req: Request, res: Response) {
    return this.sendWrite(req, res, 'unfollow', (id, target) => this.followsService.unfollow(id, target));
  }

  block(req: Request, res: Response) {
    return this.sendWrite(req, res, 'block', (id, target) => this.followsService.block(id, target));
  }

  unblock(req: Request, res: Response) {
    return this.sendWrite(req, res, 'unblock', (id, target) => this.followsService.unblock(id, target));
  }
}
