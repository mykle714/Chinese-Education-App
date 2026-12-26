import { describe, expect, it } from 'vitest';
import { FollowsService, type BlockSeveranceHook } from '../services/FollowsService.js';
import { ValidationError, NotFoundError } from '../types/dal.js';
import type { IFollowDAL } from '../dal/interfaces/IFollowDAL.js';
import type { IUserBlockDAL } from '../dal/interfaces/IUserBlockDAL.js';

/**
 * Tests for FollowsService — the follow-graph policy layer (docs/FOLLOW_FEATURE.md).
 *
 * Every rule worth testing here fails SILENTLY if it regresses:
 *   • a follow across a block would put a blocked user back on the blocker's lists;
 *   • answering "you are blocked" (rather than the unknown-account 404) discloses the block;
 *   • a block that dropped the follows but not the games (or vice versa) leaves half a pair;
 *   • scoring a followed person in the VIEWER's language shows a Spanish learner as a 0.
 * The DALs are hand-stubbed (no DB) because the rules live entirely in the service.
 */

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';
const CARLA = '44444444-4444-4444-8444-444444444444';

/** Every call a stub DAL received, as `method(arg, arg)` strings, in order. */
type CallLog = string[];

function makeFollowDAL(log: CallLog, overrides: Partial<IFollowDAL> = {}): IFollowDAL {
  return {
    follow: async (a, b) => { log.push(`follow(${a},${b})`); return true; },
    unfollow: async (a, b) => { log.push(`unfollow(${a},${b})`); return true; },
    deleteBetween: async (a, b, client) => { log.push(`deleteFollowsBetween(${a},${b},${client ? 'tx' : 'pool'})`); return 2; },
    isFollowing: async () => false,
    listFollowing: async () => [],
    listFollowers: async () => [],
    countFollowersSince: async () => ({ count: 0, latestFollowedAt: null }),
    searchUsers: async (viewer, prefix) => { log.push(`search(${viewer},${prefix})`); return []; },
    ...overrides,
  };
}

function makeBlockDAL(log: CallLog, blocks: Array<[string, string]> = [], overrides: Partial<IUserBlockDAL> = {}): IUserBlockDAL {
  const has = (a: string, b: string) => blocks.some(([x, y]) => x === a && y === b);
  return {
    block: async (a, b, client) => { log.push(`block(${a},${b},${client ? 'tx' : 'pool'})`); return true; },
    unblock: async (a, b) => { log.push(`unblock(${a},${b})`); return true; },
    hasBlocked: async (a, b) => has(a, b),
    isBlockedEitherWay: async (a, b) => has(a, b) || has(b, a),
    listBlocked: async () => [],
    ...overrides,
  };
}

/** A user DAL that knows ALICE, BOB and CARLA. */
const userDAL = {
  findById: async (id: string) => ([ALICE, BOB, CARLA].includes(id) ? { id, name: id, username: id } : null),
} as any;

/** Runs the callback inline against a marker client, recording that a transaction ran. */
function makeTx(log: CallLog) {
  return {
    executeInTransaction: async (fn: (tx: { getClient: () => unknown }) => Promise<unknown>) => {
      log.push('BEGIN');
      try {
        const out = await fn({ getClient: () => ({ marker: 'tx' }) });
        log.push('COMMIT');
        return out;
      } catch (error) {
        log.push('ROLLBACK');
        throw error;
      }
    },
  } as any;
}

function makeService(opts: {
  log?: CallLog;
  follow?: Partial<IFollowDAL>;
  blocks?: Array<[string, string]>;
  hooks?: BlockSeveranceHook[];
} = {}) {
  const log = opts.log ?? [];
  const service = new FollowsService(
    makeFollowDAL(log, opts.follow),
    makeBlockDAL(log, opts.blocks),
    userDAL,
    {} as any,
    {} as any,
    opts.hooks ?? [],
    makeTx(log)
  );
  return { service, log };
}

describe('FollowsService.follow', () => {
  it('follows an existing account, one way, with no request step', async () => {
    const { service, log } = makeService();
    await service.follow(ALICE, BOB);
    expect(log).toEqual([`follow(${ALICE},${BOB})`]);
  });

  it('rejects a malformed id before touching the database', async () => {
    const { service, log } = makeService();
    await expect(service.follow(ALICE, 'bob')).rejects.toBeInstanceOf(ValidationError);
    expect(log).toEqual([]);
  });

  it('rejects following yourself', async () => {
    const { service } = makeService();
    await expect(service.follow(ALICE, ALICE)).rejects.toBeInstanceOf(ValidationError);
  });

  it('404s on an id that belongs to no account', async () => {
    const { service } = makeService();
    await expect(service.follow(ALICE, '99999999-9999-4999-8999-999999999999')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('answers a block BY THE TARGET exactly like an unknown account — never disclosed', async () => {
    const { service, log } = makeService({ blocks: [[BOB, ALICE]] });
    await expect(service.follow(ALICE, BOB)).rejects.toBeInstanceOf(NotFoundError);
    expect(log).toEqual([]);
  });

  it('tells the caller when THEY are the blocker — it is their own setting', async () => {
    const { service } = makeService({ blocks: [[ALICE, BOB]] });
    await expect(service.follow(ALICE, BOB)).rejects.toThrow(/Unblock it in Settings/);
  });
});

describe('FollowsService.block', () => {
  it('ends shared games, drops follows both ways, then writes the block — one transaction, one client', async () => {
    const log: CallLog = [];
    const hook: BlockSeveranceHook = {
      endSharedStateForBlock: async (a, b, client) => {
        log.push(`endGames(${a},${b},${(client as any)?.marker})`);
      },
    };
    const { service } = makeService({ log, hooks: [hook] });
    await service.block(ALICE, BOB);
    expect(log).toEqual([
      'BEGIN',
      `endGames(${ALICE},${BOB},tx)`,
      `deleteFollowsBetween(${ALICE},${BOB},tx)`,
      `block(${ALICE},${BOB},tx)`,
      'COMMIT',
    ]);
  });

  it('writes nothing when a severance hook throws (the transaction rolls back)', async () => {
    const log: CallLog = [];
    const hook: BlockSeveranceHook = { endSharedStateForBlock: async () => { throw new Error('boom'); } };
    const { service } = makeService({ log, hooks: [hook] });
    await expect(service.block(ALICE, BOB)).rejects.toThrow('boom');
    expect(log).toEqual(['BEGIN', 'ROLLBACK']);
  });

  it('rejects blocking yourself', async () => {
    const { service } = makeService();
    await expect(service.block(ALICE, ALICE)).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('FollowsService.searchUsers', () => {
  it('normalises the query like a username: trim, drop "@", lowercase', async () => {
    const { service, log } = makeService();
    await service.searchUsers(ALICE, '  @BoB ');
    expect(log).toEqual([`search(${ALICE},bob)`]);
  });

  it('does not query below two characters, so the client can call on every keystroke', async () => {
    const { service, log } = makeService();
    expect(await service.searchUsers(ALICE, '@b')).toEqual([]);
    expect(await service.searchUsers(ALICE, undefined)).toEqual([]);
    expect(log).toEqual([]);
  });
});

/**
 * Leaderboard tests. The interesting rules are all SCOPING rules:
 *   • scoring a person in the VIEWER's language shows a Spanish learner as a 0;
 *   • counting a bar whose goal is off credits a skill the learner never chose;
 *   • summing net minutes across languages over-reports a bilingual account.
 */

/** An account row as findScoringProfilesByIds returns it. */
function profile(id: string, name: string, over: Record<string, unknown> = {}) {
  return {
    userId: id, username: name.toLowerCase(), name, avatarIconId: null,
    selectedLanguage: 'zh', readingGoal: false, writingGoal: false, ...over,
  };
}

function makeLeaderboardService(opts: {
  following: string[];
  profiles: any[];
  buckets?: any[];
  netPoints?: Record<string, Record<string, number>>;
}) {
  const log: CallLog = [];
  const followDAL = makeFollowDAL(log, {
    listFollowing: async () => opts.following.map((userId) => ({
      userId, name: null, username: '', avatarIconId: null, viewerFollows: true, followsViewer: false,
    })),
  });
  const scoringUserDAL = {
    // Echo only the ids asked for, so a test proves WHO the board reads.
    findScoringProfilesByIds: async (ids: string[]) => opts.profiles.filter((p) => ids.includes(p.userId)),
  } as any;
  const promotionDAL = { getVelocityBuckets: async () => opts.buckets ?? [] } as any;
  const pointsDAL = {
    getNetPointsForUsers: async () => new Map(
      Object.entries(opts.netPoints ?? {}).map(([id, langs]) => [id, new Map(Object.entries(langs))])
    ),
  } as any;
  return new FollowsService(followDAL, makeBlockDAL(log), scoringUserDAL, promotionDAL, pointsDAL);
}

describe('FollowsService.getLeaderboard', () => {
  it('ranks the viewer and the people they FOLLOW — not their followers', async () => {
    const service = makeLeaderboardService({
      following: [BOB],
      // Carla exists (say she follows Alice) but Alice does not follow her.
      profiles: [profile(ALICE, 'Alice'), profile(BOB, 'Bob'), profile(CARLA, 'Carla')],
    });
    const { entries } = await service.getLeaderboard(ALICE);
    expect(entries.map((e) => e.userId).sort()).toEqual([ALICE, BOB].sort());
  });

  it('scores each person in their OWN selected language, not the viewer\'s', async () => {
    const service = makeLeaderboardService({
      following: [BOB],
      profiles: [profile(ALICE, 'Alice', { selectedLanguage: 'zh' }), profile(BOB, 'Bob', { selectedLanguage: 'es' })],
      buckets: [
        { userId: ALICE, language: 'zh', world: 'core', bandsClimbed: 3 },
        { userId: BOB, language: 'es', world: 'core', bandsClimbed: 9 },
      ],
      netPoints: { [BOB]: { es: 500, zh: 4000 } },
    });
    const { entries } = await service.getLeaderboard(ALICE);
    expect(entries.map((e) => e.userId)).toEqual([BOB, ALICE]);
    expect(entries[0]).toMatchObject({ velocity: 9, language: 'es', rank: 1, netMinutes: 500 });
  });

  it('counts only the bars the account pursues', async () => {
    const service = makeLeaderboardService({
      following: [BOB],
      profiles: [profile(ALICE, 'Alice', { readingGoal: true }), profile(BOB, 'Bob')],
      buckets: [
        { userId: ALICE, language: 'zh', world: 'core', bandsClimbed: 2 },
        { userId: ALICE, language: 'zh', world: 'reading', bandsClimbed: 5 },
        { userId: BOB, language: 'zh', world: 'core', bandsClimbed: 2 },
        { userId: BOB, language: 'zh', world: 'writing', bandsClimbed: 50 },
      ],
    });
    const { entries } = await service.getLeaderboard(ALICE);
    expect(entries.find((e) => e.userId === ALICE)?.velocity).toBe(7);
    expect(entries.find((e) => e.userId === BOB)?.velocity).toBe(2);
  });

  it('flags the viewer\'s own row', async () => {
    const service = makeLeaderboardService({ following: [BOB], profiles: [profile(ALICE, 'Alice'), profile(BOB, 'Bob')] });
    const { entries } = await service.getLeaderboard(ALICE);
    expect(entries.find((e) => e.userId === ALICE)?.isCurrentUser).toBe(true);
    expect(entries.find((e) => e.userId === BOB)?.isCurrentUser).toBe(false);
  });

  it('breaks a velocity tie on net minutes, then on name, so the order is total', async () => {
    const service = makeLeaderboardService({
      following: [BOB, CARLA],
      profiles: [profile(ALICE, 'Alice'), profile(BOB, 'Bob'), profile(CARLA, 'Carla')],
      netPoints: { [BOB]: { zh: 100 }, [CARLA]: { zh: 100 } },
    });
    const { entries } = await service.getLeaderboard(ALICE);
    expect(entries.map((e) => e.userId)).toEqual([BOB, CARLA, ALICE]);
    expect(entries.map((e) => e.rank)).toEqual([1, 2, 3]);
  });

  it('reports zero rather than throwing for someone who has never studied', async () => {
    const service = makeLeaderboardService({
      following: [BOB],
      profiles: [profile(ALICE, 'Alice'), profile(BOB, 'Bob', { selectedLanguage: null })],
    });
    const { entries, windowDays } = await service.getLeaderboard(ALICE);
    expect(entries.find((e) => e.userId === BOB)).toMatchObject({ velocity: 0, netMinutes: 0, language: 'zh' });
    expect(windowDays).toBe(7);
  });
});
