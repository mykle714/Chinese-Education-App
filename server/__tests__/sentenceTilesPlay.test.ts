import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SentenceTilesService } from '../services/SentenceTilesService.js';
import { judgeLine } from '../services/sentenceTiles/sentenceJudge.js';
import { judgeTopic } from '../services/sentenceTiles/topicJudge.js';
import { pricePlay } from '../services/sentenceTiles/rules.js';
import { SENTENCE_TILES_BOARD_SIZE, sentenceTilesCentre, SENTENCE_TILES_CREDITS_PER_TURN as PER_TURN } from '../contracts/sentenceTiles.js';
import type { ISentenceTilesDAL, SentenceTilesGameRow } from '../dal/interfaces/ISentenceTilesDAL.js';

/**
 * SentenceTilesService.playTiles: the order of the two judges, and when credits, the turn and the
 * daily check are spent. Docs: docs/SENTENCE_TILES_GAME.md § 3, § 5, § 6. The judges are mocked.
 */
vi.mock('../services/sentenceTiles/sentenceJudge.js', async (orig) => ({ ...(await orig<object>()), judgeLine: vi.fn() }));
vi.mock('../services/sentenceTiles/topicJudge.js', async (orig) => ({ ...(await orig<object>()), judgeTopic: vi.fn() }));

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const GAME = '33333333-3333-4333-8333-333333333333';
const DAY = '2026-12-19';
const C = sentenceTilesCentre(SENTENCE_TILES_BOARD_SIZE);
const WORDS = ['我', '喜欢', '猫'];
const placements = WORDS.map((word, i) => ({ word, row: C, col: C - 1 + i }));
const price = pricePlay(placements);

const verdict = (legal: boolean) => ({
  kind: 'verdict' as const, legal, reason: 'r', naturalPhrasing: null, grammarTip: null, model: 'm', judgeVersion: 1,
});
const rating = (n: number) => ({ kind: 'rating' as const, rating: n, reason: 'r', model: 'm', judgeVersion: 1 });

function setup(over: Partial<SentenceTilesGameRow> = {}) {
  const now = new Date();
  let game: SentenceTilesGameRow = {
    id: GAME, language: 'zh', playerAId: A, playerBId: B, status: 'active', turnUserId: A, board: [],
    creditsA: PER_TURN, creditsB: PER_TURN, currentTopicId: 'cat', scoreA: 0, scoreB: 0, version: 1,
    judgeStartedAt: null, winnerId: null, matchLevel: null, createdAt: now, updatedAt: now, finishedAt: null, ...over,
  };
  const moves: any[] = [];
  const dal = {
    findGame: async () => game,
    countCompletedTurns: async () => 2,
    findVerdict: vi.fn(async () => null),
    findTopicVerdict: async () => null,
    saveVerdict: async (v: object) => ({ id: 7, ...v }),
    saveTopicVerdict: async (v: object) => ({ id: 8, ...v }),
    countVerdictsLastDay: async () => 0,
    claimJudge: async () => true,
    releaseJudge: vi.fn(async () => {}),
    reserveJudgeCall: vi.fn(async () => true),
    refundJudgeCall: vi.fn(async () => {}),
    insertMove: async (m: object) => { moves.push({ id: 1, createdAt: now, ...m }); return 1; },
    listMoves: async () => moves,
    saveState: async (_id: string, s: object) => { game = { ...game, ...s, version: game.version + 1 }; return game; },
    getPlayerIdentities: async (ids: string[]) => ids.map((userId) => ({ userId, name: userId, username: 'u' })),
    getJudgeUsage: async () => 0,
    listMessages: async () => [],
  };
  const service = new SentenceTilesService(
    dal as unknown as ISentenceTilesDAL,
    {} as never,
    {
      findMultipleByWord1: async (words: string[]) =>
        words.filter((w) => w !== '猫我').map((word1) => ({ word1, definitions: ['x'], pronunciation: 'x' })),
      segmentTexts: async (texts: string[]) => texts.map(() => null),
    } as never,
    { findById: async () => ({ isFeatureTester: true }) },
    { estimateLevel: async () => 4 },
    {} as never,
    { executeInTransaction: async (fn: (tx: unknown) => unknown) => fn({ getClient: () => ({}) }) } as never
  );
  return { dal, moves, play: (p = placements) => service.playTiles(A, GAME, p, 'across', DAY), game: () => game };
}

describe('SentenceTilesService.playTiles', () => {
  beforeEach(() => {
    vi.mocked(judgeLine).mockReset().mockResolvedValue(verdict(true));
    vi.mocked(judgeTopic).mockReset().mockResolvedValue(rating(4));
  });

  it('spends the credits, scales the points by the topic rating and takes one daily check for both judges', async () => {
    const { dal, play, game, moves } = setup();
    const res = await play();
    const points = Math.round(price.points * 0.75);
    expect(res.verdict).toMatchObject({ points, basePoints: price.points, creditsSpent: price.cost, topicRating: { topic: 'Cats', rating: 4 } });
    expect(game()).toMatchObject({ scoreA: points, creditsA: PER_TURN - price.cost + PER_TURN, creditsB: PER_TURN, turnUserId: B });
    expect(game().currentTopicId).not.toBe('cat');
    expect(moves[0]).toMatchObject({ kind: 'play', topicId: 'cat', topicVerdictId: 8, verdictId: 7 });
    expect(dal.reserveJudgeCall).toHaveBeenCalledTimes(1);
    expect(res.game.topic).toBeNull(); // the next topic is the opponent's
  });

  it('spends nothing and never asks the topic judge when the line is rejected', async () => {
    vi.mocked(judgeLine).mockResolvedValue(verdict(false));
    const { play, game, moves } = setup();
    const res = await play();
    expect(res.outcome).toBe('rejected');
    expect(judgeTopic).not.toHaveBeenCalled();
    expect(game()).toMatchObject({ creditsA: PER_TURN, turnUserId: A, currentTopicId: 'cat', version: 1 });
    expect(moves[0]).toMatchObject({ kind: 'rejected', creditsSpent: 0, points: 0 });
  });

  it('still uses the turn and credits when the line is off topic', async () => {
    vi.mocked(judgeTopic).mockResolvedValue(rating(1));
    const { play, game } = setup();
    expect((await play()).verdict?.points).toBe(0);
    expect(game()).toMatchObject({ scoreA: 0, creditsA: PER_TURN * 2 - price.cost, turnUserId: B });
  });

  it('refuses a line the player cannot afford, or a word the dictionary lacks, before any judge', async () => {
    const poor = setup({ creditsA: price.cost - 1 });
    await expect(poor.play()).rejects.toThrow(/credits/);
    await expect(setup().play([...placements, { word: '猫我', row: C, col: C + 2 }])).rejects.toThrow(/dictionary/);
    expect(judgeLine).not.toHaveBeenCalled();
  });

  it('changes nothing when a judge is unavailable, refunding the check only if no call was billed', async () => {
    vi.mocked(judgeLine).mockResolvedValue({ kind: 'unavailable', billed: false });
    const first = setup();
    await expect(first.play()).rejects.toThrow(/unavailable/);
    expect(first.dal.refundJudgeCall).toHaveBeenCalledTimes(1);

    vi.mocked(judgeLine).mockResolvedValue(verdict(true));
    vi.mocked(judgeTopic).mockResolvedValue({ kind: 'unavailable', billed: false });
    const second = setup();
    await expect(second.play()).rejects.toThrow(/unavailable/);
    expect(second.dal.refundJudgeCall).not.toHaveBeenCalled();
    expect(second.dal.releaseJudge).toHaveBeenCalled();
    expect(second.moves).toHaveLength(0);
  });
});
