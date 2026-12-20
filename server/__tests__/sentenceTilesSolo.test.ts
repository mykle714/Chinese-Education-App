import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SentenceTilesService } from '../services/SentenceTilesService.js';
import { judgeLine } from '../services/sentenceTiles/sentenceJudge.js';
import { judgeTopic } from '../services/sentenceTiles/topicJudge.js';
import { proposeLines } from '../services/sentenceTiles/lineFinder.js';
import { describeSlot, findLineSlots, placeLine, type LineSlot } from '../services/sentenceTiles/lineSlots.js';
import { resolvePlay } from '../services/sentenceTiles/rules.js';
import {
  SENTENCE_TILES_BOARD_SIZE,
  SENTENCE_TILES_CREDITS_PER_TURN as PER_TURN,
  SENTENCE_TILES_SOLO_BOARD_SIZE as SIZE,
  SENTENCE_TILES_SOLO_TURNS,
  sentenceTilesCentre,
} from '../contracts/sentenceTiles.js';
import type { SentenceTilesBoardTile, SentenceTilesPlacement } from '../contracts/sentenceTiles.js';
import type { ISentenceTilesDAL, SentenceTilesGameRow } from '../dal/interfaces/ISentenceTilesDAL.js';

/**
 * Solo mode (docs/SENTENCE_TILES_GAME.md § 3b) and its AI button (§ 4b): the turn cycle with one
 * player, the two endings, and which proposed line is offered. The three model calls are mocked.
 */
vi.mock('../services/sentenceTiles/sentenceJudge.js', async (orig) => ({ ...(await orig<object>()), judgeLine: vi.fn() }));
vi.mock('../services/sentenceTiles/topicJudge.js', async (orig) => ({ ...(await orig<object>()), judgeTopic: vi.fn() }));
vi.mock('../services/sentenceTiles/lineFinder.js', async (orig) => ({ ...(await orig<object>()), proposeLines: vi.fn() }));

const ME = '11111111-1111-4111-8111-111111111111';
const THEM = '22222222-2222-4222-8222-222222222222';
const GAME = '33333333-3333-4333-8333-333333333333';
const DAY = '2026-12-19';
const C = sentenceTilesCentre(SIZE);

const tile = (row: number, col: number, word: string): SentenceTilesBoardTile => ({ row, col, word, turn: 1 });
const verdict = (legal: boolean) => ({
  kind: 'verdict' as const, legal, reason: 'r', naturalPhrasing: null, grammarTip: null, model: 'm', judgeVersion: 1,
});
const rating = (n: number) => ({ kind: 'rating' as const, rating: n, reason: 'r', model: 'm', judgeVersion: 1 });

function setup(over: Partial<SentenceTilesGameRow> = {}, completedTurns = 2) {
  const now = new Date();
  let game: SentenceTilesGameRow = {
    id: GAME, language: 'zh', playerAId: ME, playerBId: null, status: 'active', turnUserId: ME, board: [],
    creditsA: PER_TURN, creditsB: PER_TURN, currentTopicId: 'cat', scoreA: 0, scoreB: 0, version: 1,
    judgeStartedAt: null, winnerId: null, matchLevel: null, createdAt: now, updatedAt: now, finishedAt: null, ...over,
  };
  const verdicts = new Map<string, object>();
  const dal = {
    findGame: async () => game,
    lockUsers: async () => {},
    deleteDrafts: async () => 0,
    countUnfinishedGames: async () => 0,
    findActiveSolo: vi.fn(async (): Promise<SentenceTilesGameRow | null> => null),
    insertGame: vi.fn(async (g: object) => { game = { ...game, ...g, status: 'draft' }; return game; }),
    bestSoloScore: async () => 900,
    countCompletedTurns: async () => completedTurns,
    findVerdict: async (_l: string, line: string) => verdicts.get(line) ?? null,
    findTopicVerdict: async () => null,
    saveVerdict: async (v: { line: string }) => { const row = { id: 7, ...v }; verdicts.set(v.line, row); return row; },
    saveTopicVerdict: async (v: object) => ({ id: 8, ...v }),
    countVerdictsLastDay: async () => 0,
    claimJudge: async () => true,
    releaseJudge: vi.fn(async () => {}),
    reserveJudgeCall: vi.fn(async () => true),
    refundJudgeCall: vi.fn(async () => {}),
    insertMove: async () => 1,
    listMoves: async () => [],
    saveState: async (_id: string, s: object) => { game = { ...game, ...s, version: game.version + 1 }; return game; },
    getPlayerIdentities: async (ids: string[]) => ids.map((userId) => ({ userId, name: userId, username: 'u' })),
    getJudgeUsage: async () => 1,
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
  const opening: SentenceTilesPlacement[] = ['我', '喜欢', '猫'].map((word, i) => ({ word, row: C, col: C - 1 + i }));
  return { dal, service, game: () => game, play: () => service.playTiles(ME, GAME, opening, 'across', DAY) };
}

beforeEach(() => {
  vi.mocked(judgeLine).mockReset().mockResolvedValue(verdict(true));
  vi.mocked(judgeTopic).mockReset().mockResolvedValue(rating(5));
  vi.mocked(proposeLines).mockReset();
});

describe('solo game', () => {
  it('starts as a draft with no opponent, and reopens the game in progress', async () => {
    const fresh = setup();
    expect(await fresh.service.startSolo(ME, DAY)).toMatchObject({
      isSolo: true, status: 'draft', isYourTurn: true, opponent: { userId: null }, turnLimit: SENTENCE_TILES_SOLO_TURNS, boardSize: SIZE, soloBest: 900,
    });
    const going = setup();
    going.dal.findActiveSolo.mockResolvedValue(going.game());
    expect((await going.service.startSolo(ME, DAY)).status).toBe('active');
    expect(going.dal.insertGame).not.toHaveBeenCalled();
  });

  it('goes straight from the opening to the next turn, with a new topic and credits', async () => {
    const { play, game } = setup({ status: 'draft' }, 0);
    const res = await play();
    expect(res.game).toMatchObject({ status: 'active', isYourTurn: true });
    expect(res.game.topic).toBeTruthy();
    expect(game().currentTopicId).not.toBe('cat');
    expect(game().creditsA).toBe(PER_TURN * 2 - res.verdict!.creditsSpent);
  });

  it('ends on the last turn without a winner', async () => {
    const before = setup({}, SENTENCE_TILES_SOLO_TURNS - 2);
    expect((await before.play()).game.status).toBe('active');
    const last = setup({}, SENTENCE_TILES_SOLO_TURNS - 1);
    const res = await last.play();
    expect(res.game).toMatchObject({ status: 'finished', winnerId: null });
    expect(res.game.you.score).toBeGreaterThan(0);
  });

  it('is played on the smaller board: its last square is in, the next one is not', async () => {
    const across = (over: Partial<SentenceTilesGameRow>, col: number) =>
      setup({ board: [tile(0, col - 1, '我')], ...over }).service.playTiles(ME, GAME, [{ word: '喜欢', row: 0, col }], 'across', DAY);
    expect((await across({}, SIZE - 1)).outcome).toBe('accepted');
    await expect(across({}, SIZE)).rejects.toThrow(/off the board/);
    expect((await across({ playerBId: THEM }, SIZE)).game.boardSize).toBe(SENTENCE_TILES_BOARD_SIZE);
  });

  it('can be finished early, but not resigned, and a versus game cannot be finished', async () => {
    const solo = setup({ scoreA: 1200 });
    await expect(solo.service.resign(ME, GAME, DAY)).rejects.toThrow(/against someone/);
    expect((await solo.service.finishSolo(ME, GAME, DAY)).game).toMatchObject({ status: 'finished', winnerId: null, you: { score: 1200 } });
    await expect(setup({ playerBId: THEM }).service.finishSolo(ME, GAME, DAY)).rejects.toThrow(/solo/);
  });
});

describe('suggestLine', () => {
  const opening: LineSlot = findLineSlots([], SIZE)[0];
  const propose = (...lines: string[][]) =>
    vi.mocked(proposeLines).mockResolvedValue({ kind: 'lines', lines: lines.map((words) => ({ slot: opening, words })) });

  it('skips unplayable and rejected lines, for one daily check, and playing the result takes none', async () => {
    propose(['猫我', '好'], ['猫', '书', '水'], ['我', '喜欢', '猫']);
    vi.mocked(judgeLine).mockImplementation(async (words) => verdict(words.includes('我')));
    const { service, dal, game } = setup();
    const res = await service.suggestLine(ME, GAME, DAY);
    expect(res.placements.map((p) => p.word)).toEqual(['我', '喜欢', '猫']);
    expect(res.words['猫']).toMatchObject({ cost: expect.any(Number) });
    expect(judgeLine).toHaveBeenCalledTimes(2); // 猫我 isn't a word, so it never reached the judge
    expect(dal.reserveJudgeCall).toHaveBeenCalledTimes(1);
    expect(dal.releaseJudge).toHaveBeenCalled();
    expect(game()).toMatchObject({ version: 1, board: [], creditsA: PER_TURN });
  });

  it('keeps looking past an off-topic line, and offers it when nothing better turns up', async () => {
    propose(['我', '喜欢', '书'], ['我', '喜欢', '猫']);
    vi.mocked(judgeTopic).mockResolvedValueOnce(rating(1)).mockResolvedValueOnce(rating(5));
    expect((await setup().service.suggestLine(ME, GAME, DAY)).placements[2].word).toBe('猫');
    vi.mocked(judgeTopic).mockResolvedValue(rating(1));
    expect((await setup().service.suggestLine(ME, GAME, DAY)).placements[2].word).toBe('书');
  });

  it('frees the game when nothing is found, and refunds the check when the model was never reached', async () => {
    propose();
    const none = setup();
    await expect(none.service.suggestLine(ME, GAME, DAY)).rejects.toThrow(/couldn't find/);
    expect(none.dal.releaseJudge).toHaveBeenCalled();
    expect(none.dal.refundJudgeCall).not.toHaveBeenCalled();
    vi.mocked(proposeLines).mockResolvedValue({ kind: 'unavailable', billed: false });
    const down = setup();
    await expect(down.service.suggestLine(ME, GAME, DAY)).rejects.toThrow(/unavailable/);
    expect(down.dal.refundJudgeCall).toHaveBeenCalledTimes(1);
  });

  it('is refused outside solo', async () => {
    await expect(setup({ playerBId: THEM }).service.suggestLine(ME, GAME, DAY)).rejects.toThrow(/solo/);
    expect(proposeLines).not.toHaveBeenCalled();
  });
});

describe('line slots', () => {
  it('leaves a square before the next tile, and bridges a short gap', () => {
    const across = findLineSlots([tile(6, 5, '我'), tile(6, 8, '猫')], 13).filter((s) => s.direction === 'across');
    expect(across).toEqual([
      { direction: 'across', fixed: 6, start: 5, pattern: ['我'], before: 5, after: 1 },
      { direction: 'across', fixed: 6, start: 5, pattern: ['我', null, null, '猫'], before: 5, after: 4 },
      { direction: 'across', fixed: 6, start: 8, pattern: ['猫'], before: 1, after: 4 },
    ]);
    expect(describeSlot(across[1])).toBe('up to 5 words, then [我], then exactly 2 words, then [猫], then up to 4 words');
  });

  it('places only the new words, and refuses a line that does not fit', () => {
    const board = [tile(6, 5, '我'), tile(6, 8, '猫')];
    const bridge = findLineSlots(board, 13)[1];
    const line = ['我', '很', '喜欢', '猫'];
    const placed = placeLine(bridge, line)!;
    expect(placed).toEqual([{ word: '很', row: 6, col: 6 }, { word: '喜欢', row: 6, col: 7 }]);
    expect(resolvePlay(board, placed, 'across', 2, 13).lineWords).toEqual(line);
    expect(placeLine(bridge, ['我', '喜欢', '猫'])).toBeNull();
    expect(placeLine(bridge, ['他', '很', '喜欢', '猫'])).toBeNull();
    expect(placeLine(findLineSlots(board, 13)[0], ['我', '很', '好'])).toBeNull(); // room for one word after 我
  });

  it('covers the centre on an empty board, at any length', () => {
    for (let n = 2; n <= SIZE; n++) {
      const words = Array.from({ length: n }, () => '猫');
      const placed = placeLine(findLineSlots([], SIZE)[0], words)!;
      expect(resolvePlay([], placed, 'across', 1, SIZE).lineWords).toHaveLength(n);
    }
  });
});

describe('segmentText', () => {
  it('returns the sentence words in order with prices, without punctuation, letters or unknown words', async () => {
    const { service } = setup();
    const dict = (service as unknown as { dictionaryDAL: { segmentTexts: unknown } }).dictionaryDAL;
    dict.segmentTexts = async () => [[
      { type: 'foreign', foreignText: '我喜欢猫，我', _segments: ['我', '喜欢', '猫', '，', '我', '猫我'] },
      { type: 'text', value: 'chi' },
    ]];
    const { words } = await service.segmentText(ME, '我喜欢猫，我猫我chi');
    expect(words.map((w) => w.word)).toEqual(['我', '喜欢', '猫', '我']);
    expect(words[1]).toMatchObject({ playable: true, cost: expect.any(Number) });
    expect(await service.segmentText(ME, '  ')).toEqual({ words: [] });
  });
});
