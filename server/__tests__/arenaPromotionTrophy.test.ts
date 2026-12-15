import { describe, it, expect } from 'vitest';
import { ArenaService, type ArenaStickerQueue } from '../services/ArenaService.js';
import type { IArenaDAL } from '../dal/interfaces/IArenaDAL.js';
import type { Arena, ArenaMember } from '../types/arena.js';

/**
 * The arena promotion trophy (docs/CALENDAR_STICKERS.md § 2a): ArenaService.resolveDue
 * queues a 'trophy' sticker for every HUMAN who promoted, on the streak day of the close in
 * the arena's zone, and only from the run that stamped the arena.
 */

const CLOSE = new Date('2026-12-13T16:00:00-05:00'); // Sunday 16:00 New York

function member(i: number, minutes: number, userId: string | null): ArenaMember {
  return {
    id: `m${i}`, arenaId: 'a1', userId, language: 'zh',
    syntheticName: userId ? null : `bot${i}`, syntheticAvatarIconId: null,
    syntheticSeed: userId ? null : i, syntheticTarget: userId ? null : 0,
    minutesEarned: minutes, finalRank: null, divisionChange: null, isLive: true,
    updatedAt: new Date(CLOSE.getTime() - 1000 * i), createdAt: CLOSE,
  };
}

function setup(division: number, opts: { alreadyResolved?: boolean } = {}) {
  const arena: Arena = {
    id: 'a1', division: division as Arena['division'], timezone: 'America/New_York', geoCellPrefix: null,
    formationKind: 'batch', weekStartsAt: CLOSE, closesAt: CLOSE, resolvedAt: null, createdAt: CLOSE,
  };
  // Humans u1..u6 with falling scores, then bots at 0 (a bot with target 0 scores 0).
  const members = [
    ...[60, 50, 40, 30, 20, 10].map((m, i) => member(i + 1, m, `u${i + 1}`)),
    ...Array.from({ length: 19 }, (_, i) => member(i + 7, 0, null)),
  ];
  const dal: Partial<IArenaDAL> = {
    async listUnresolvedArenas() { return [arena]; },
    async listMembers() { return members; },
    async setDivision() {},
    async resolveArena() { return !opts.alreadyResolved; },
  };
  const queued: Array<[string, string, string, string]> = [];
  const stickers: ArenaStickerQueue = {
    async enqueue(userId, language, streakDate, kind) { queued.push([userId, language, streakDate, kind]); },
  };
  const svc = new ArenaService(dal as IArenaDAL, { async findById() { return null; } }, stickers);
  return { svc, queued };
}

describe('ArenaService.resolveDue → promotion trophy', () => {
  it('queues a trophy for each promoted human, on the close day in the arena zone', async () => {
    const { svc, queued } = setup(3);
    await svc.resolveDue(new Date(CLOSE.getTime() + 3600_000));
    expect(queued).toEqual(['u1', 'u2', 'u3', 'u4', 'u5'].map((u) => [u, 'zh', '2026-12-13', 'trophy']));
  });

  it('the top division cannot promote, so it earns no trophy', async () => {
    const { svc, queued } = setup(12);
    await svc.resolveDue(new Date(CLOSE.getTime() + 3600_000));
    expect(queued).toEqual([]);
  });

  it('a run that did not stamp the arena queues nothing', async () => {
    const { svc, queued } = setup(3, { alreadyResolved: true });
    await svc.resolveDue(new Date(CLOSE.getTime() + 3600_000));
    expect(queued).toEqual([]);
  });
});
