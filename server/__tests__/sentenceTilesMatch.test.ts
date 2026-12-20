import { describe, expect, it } from 'vitest';
import { SentenceTilesService } from '../services/SentenceTilesService.js';
import { SENTENCE_TILES_CREDITS_PER_TURN, SENTENCE_TILES_MAX_ACTIVE_GAMES } from '../contracts/sentenceTiles.js';
import type { ISentenceTilesDAL, SentenceTilesGameRow } from '../dal/interfaces/ISentenceTilesDAL.js';

/**
 * "vs Strangers" (SentenceTilesService.matchStranger, docs/SENTENCE_TILES_GAME.md § "vs
 * Strangers"): hunt for an open game at the player's level, then their own waiting game, then a
 * new one. The SQL half of the hunt (claimOpenSeat) needs a database and is not covered here.
 */

const ME = '11111111-1111-4111-8111-111111111111';
const THEM = '22222222-2222-4222-8222-222222222222';
const DAY = '2026-12-19';

function row(over: Partial<SentenceTilesGameRow>): SentenceTilesGameRow {
  const now = new Date();
  return {
    id: 'game', language: 'zh', playerAId: ME, playerBId: null, status: 'draft', turnUserId: ME,
    board: [], creditsA: 500, creditsB: 500, currentTopicId: null, scoreA: 0, scoreB: 0, version: 1,
    judgeStartedAt: null, winnerId: null, matchLevel: 4, createdAt: now, updatedAt: now, finishedAt: null,
    ...over,
  };
}

function setup(opts: { open?: SentenceTilesGameRow; own?: SentenceTilesGameRow; unfinished?: number }) {
  const calls: string[] = [];
  const dal = {
    lockMatchmaking: async () => { calls.push('lockMatchmaking'); },
    lockUsers: async () => { calls.push('lockUsers'); },
    deleteDrafts: async () => 0,
    countUnfinishedGames: async () => opts.unfinished ?? 0,
    claimOpenSeat: async (_u: string, _l: string, level: number) => { calls.push(`claim:${level}`); return opts.open ?? null; },
    findOwnOpenSeat: async () => opts.own ?? null,
    insertGame: async (g: Partial<SentenceTilesGameRow>) => { calls.push('insert'); return row(g); },
    getPlayerIdentities: async (ids: string[]) => ids.map((userId) => ({ userId, name: userId, username: 'u' })),
    listMoves: async () => [],
    getJudgeUsage: async () => 0,
    listMessages: async () => [],
  } as unknown as ISentenceTilesDAL;
  const service = new SentenceTilesService(
    dal,
    {} as never,
    { findMultipleByWord1: async () => [] } as never,
    { findById: async () => ({ isFeatureTester: true }) },
    { estimateLevel: async () => 4 },
    {} as never,
    { executeInTransaction: async (fn: (tx: unknown) => unknown) => fn({ getClient: () => ({}) }) } as never
  );
  return { service, calls };
}

describe('SentenceTilesService.matchStranger', () => {
  it('joins an open game at the player level and plays second', async () => {
    const { service, calls } = setup({ open: row({ playerAId: THEM, playerBId: ME, status: 'active', turnUserId: ME }) });
    const res = await service.matchStranger(ME, DAY);
    expect(res.outcome).toBe('joined');
    expect(res.game).toMatchObject({ isYourTurn: true, youAreChallenger: false, opponent: { userId: THEM } });
    expect(calls).toEqual(['lockMatchmaking', 'lockUsers', 'claim:4']);
  });

  it('starts an open-seat game, caller first, when none is open', async () => {
    const { service } = setup({});
    const res = await service.matchStranger(ME, DAY);
    expect(res.outcome).toBe('created');
    expect(res.game).toMatchObject({ status: 'draft', isYourTurn: true, youAreChallenger: true, opponent: { userId: null }, credits: SENTENCE_TILES_CREDITS_PER_TURN });
    expect(res.game.topic).toBeTruthy();
  });

  it('returns the waiting game instead of opening a second one', async () => {
    const { service, calls } = setup({ own: row({ status: 'pending', turnUserId: null }) });
    const res = await service.matchStranger(ME, DAY);
    expect(res.outcome).toBe('waiting');
    expect(res.game.isYourTurn).toBe(false);
    expect(calls).not.toContain('insert');
  });

  it('neither joins nor creates at the active-games cap', async () => {
    const { service, calls } = setup({ open: row({}), unfinished: SENTENCE_TILES_MAX_ACTIVE_GAMES });
    await expect(service.matchStranger(ME, DAY)).rejects.toThrow(/games going/);
    expect(calls).toEqual(['lockMatchmaking', 'lockUsers']);
  });
});
