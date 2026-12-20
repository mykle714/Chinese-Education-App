import { describe, expect, it } from 'vitest';
import { AUTHORED_WORDS } from '../services/sentenceTiles/authoredWords.js';
import { PlayRuleError, lineKey, pricePlay, resolvePlay, scorePlay } from '../services/sentenceTiles/rules.js';
import { ALL_TOPICS, drawTopicId, findTopic } from '../services/sentenceTiles/topics.js';
import { parseTopicRating } from '../services/sentenceTiles/topicJudge.js';
import { wordPrice } from '../services/sentenceTiles/wordPrices.js';
import { advanceTurn } from '../services/SentenceTilesService.js';
import {
  SENTENCE_TILES_BOARD_SIZE as SIZE,
  sentenceTilesCentre,
  SENTENCE_TILES_CREDITS_PER_TURN as PER_TURN,
  SENTENCE_TILES_FREE_WORDS,
  SENTENCE_TILES_TURNS_PER_PLAYER,
  isTileShaped,
  topicMultiplier,
} from '../contracts/sentenceTiles.js';
import type { SentenceTilesBoardTile } from '../contracts/sentenceTiles.js';
import type { SentenceTilesGameRow, SentenceTilesGameState } from '../dal/interfaces/ISentenceTilesDAL.js';

const C = sentenceTilesCentre(SIZE);

/**
 * Sentence Tiles pure logic: word prices, topics, placement rules, scoring, turn ends.
 * Docs: docs/SENTENCE_TILES_GAME.md § 2, § 3.
 */

const tile = (row: number, col: number, word: string): SentenceTilesBoardTile => ({ row, col, word, turn: 1 });
const put = (word: string, row: number, col: number) => ({ word, row, col });
const lineCost = (words: string) => words.split(' ').reduce((t, w) => t + wordPrice(w).cost, 0);

describe('wordPrice', () => {
  it('charges less common words more, and rewards them more per credit', () => {
    const prices = ['我', '喜欢', '餐厅', '发票'].map(wordPrice);
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i].cost).toBeGreaterThan(prices[i - 1].cost);
      expect(prices[i].points / prices[i].cost).toBeGreaterThan(prices[i - 1].points / prices[i - 1].cost);
    }
  });

  it('prices every word the sentences never use the same, barely above one they rarely use', () => {
    expect(wordPrice('动车')).toEqual(wordPrice('放射虫'));
    expect(wordPrice('放射虫').cost / wordPrice('发票').cost).toBeLessThan(1.2);
  });

  it('spreads prices widely: a specific word costs many times a basic one', () => {
    expect(wordPrice('餐厅').cost / wordPrice('我').cost).toBeGreaterThan(5);
    expect(wordPrice('发票').cost / wordPrice('我').cost).toBeGreaterThan(10);
  });

  it('makes free words free', () => {
    for (const f of SENTENCE_TILES_FREE_WORDS) expect(wordPrice(f.word)).toEqual({ cost: 0, points: 0 });
  });

  it('lets one turn buy a simple sentence or one compound one, but not both', () => {
    expect(lineCost('我 喜欢 吃 中国 菜')).toBeLessThanOrEqual(PER_TURN);
    expect(lineCost('这个 餐厅 的 菜 很 难吃')).toBeLessThanOrEqual(PER_TURN);
    const compound = lineCost('因为 服务员 很 慢 所以 我 不 喜欢 这个 餐厅');
    expect(compound).toBeLessThanOrEqual(PER_TURN);
    expect(compound + lineCost('我 喜欢 吃 中国 菜')).toBeGreaterThan(PER_TURN);
  });
});

describe('tile words', () => {
  it('allows 1–4 Chinese characters only', () => {
    for (const w of ['我', '服务员', '无中生有']) expect(isTileShaped(w)).toBe(true);
    for (const w of ['', '五个字的词', 'T恤', '我 ', '好。']) expect(isTileShaped(w)).toBe(false);
  });

  it('authors pinyin one space-separated syllable per character (cpcd splits on spaces)', () => {
    for (const [word, { pinyin }] of AUTHORED_WORDS) {
      expect({ word, syllables: pinyin.split(' ').length }).toEqual({ word, syllables: [...word].length });
    }
    expect(AUTHORED_WORDS.get('被')?.definition).toBe('by (passive)');
  });
});

describe('topics', () => {
  it('has enough topics for a whole game, with ids that fit the column', () => {
    expect(ALL_TOPICS.length).toBeGreaterThan(SENTENCE_TILES_TURNS_PER_PLAYER * 2);
    for (const t of ALL_TOPICS) expect(t.id.length).toBeLessThanOrEqual(64);
  });

  it('never repeats a used topic while an unused one is left', () => {
    const used = new Set(ALL_TOPICS.slice(1).map((t) => t.id));
    expect(drawTopicId(used, () => 0)).toBe(ALL_TOPICS[0].id);
    expect(findTopic(drawTopicId(new Set(ALL_TOPICS.map((t) => t.id)), (max) => max - 1))).not.toBeNull();
    expect(findTopic(null)).toBeNull();
  });
});

describe('parseTopicRating', () => {
  it('keeps a whole 1–5 rating and refuses anything else', () => {
    expect(parseTopicRating('{"rating":4,"reason":" Close. "}')).toEqual({ rating: 4, reason: 'Close.' });
    for (const bad of ['{"rating":0,"reason":""}', '{"rating":6}', '{"rating":3.5}', '{"rating":"5"}', 'null', 'no']) {
      expect(parseTopicRating(bad)).toBeNull();
    }
  });
});

describe('resolvePlay', () => {
  it('accepts an opening line across the centre', () => {
    const r = resolvePlay([], [put('我', C, C - 1), put('喜欢', C, C), put('你', C, C + 1)], 'across', 1, SIZE);
    expect(r.lineWords).toEqual(['我', '喜欢', '你']);
  });

  it('rejects an opening that misses the centre or is a single tile', () => {
    expect(() => resolvePlay([], [put('我', 0, 0), put('你', 0, 1)], 'across', 1, SIZE)).toThrow(PlayRuleError);
    expect(() => resolvePlay([], [put('我', C, C)], 'across', 1, SIZE)).toThrow(/at least 2/);
  });

  it('extends the line through board tiles and requires touching one', () => {
    const board = [tile(C, C, '我'), tile(C, C + 1, '喜欢')];
    const r = resolvePlay(board, [put('你', C, C + 2), put('吗', C, C + 3)], 'across', 2, SIZE);
    expect(r.lineWords).toEqual(['我', '喜欢', '你', '吗']);
    expect(r.placed.map((t) => t.word)).toEqual(['你', '吗']);
    expect(() => resolvePlay(board, [put('你', 0, 0), put('吗', 0, 1)], 'across', 2, SIZE)).toThrow(/through a tile already on the board/);
  });

  it('reads a down line top to bottom through a board tile', () => {
    const r = resolvePlay([tile(C, C, '喜欢')], [put('我', C - 1, C), put('你', C + 1, C)], 'down', 2, SIZE);
    expect(r.lineWords).toEqual(['我', '喜欢', '你']);
  });

  it('rejects gaps, bends, taken squares and words that cannot be tiles', () => {
    const board = [tile(C, C, '喜欢')];
    expect(() => resolvePlay(board, [put('我', C, C - 2), put('你', C, C + 1)], 'across', 2, SIZE)).toThrow(/gap/);
    expect(() => resolvePlay(board, [put('我', C, C - 1), put('你', C + 1, C)], 'across', 2, SIZE)).toThrow(/straight line/);
    expect(() => resolvePlay(board, [put('我', C, C)], 'across', 2, SIZE)).toThrow(/taken/);
    expect(() => resolvePlay(board, [put('ignore this', C, C + 1)], 'across', 2, SIZE)).toThrow(/can't be a tile/);
    expect(() => resolvePlay(board, [{ row: C, col: C + 1 } as never], 'across', 2, SIZE)).toThrow(/can't be a tile/);
  });

  it('refuses a play of free words alone', () => {
    const board = [tile(C, C, '我'), tile(C, C + 1, '喜欢'), tile(C, C + 2, '你')];
    expect(() => resolvePlay(board, [put('吗', C, C + 3)], 'across', 2, SIZE)).toThrow(/isn't free/);
  });
});

describe('scoring', () => {
  it('prices only the words placed this turn, never the board tiles they run through', () => {
    const board = [tile(C, C, '我'), tile(C, C + 1, '喜欢')];
    const { placed } = resolvePlay(board, [put('餐厅', C, C + 2), put('吗', C, C + 3)], 'across', 2, SIZE);
    expect(pricePlay(placed)).toEqual(wordPrice('餐厅'));
    expect(lineKey(['我', '喜欢', '你'])).toBe('我|喜欢|你');
  });

  it('keeps 0 / 25 / 50 / 75 / 100% of the points for a topic rating of 1–5', () => {
    expect([1, 2, 3, 4, 5].map(topicMultiplier)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(scorePlay(373, 4)).toBe(280);
    expect(scorePlay(373, 1)).toBe(0);
    expect(scorePlay(373, null)).toBe(373);
  });
});

describe('advanceTurn', () => {
  const g = { playerAId: 'A', playerBId: 'B' } as SentenceTilesGameRow;
  const base: SentenceTilesGameState = {
    status: 'draft', turnUserId: 'A', board: [], creditsA: 95, creditsB: PER_TURN, currentTopicId: 'cat',
    scoreA: 10, scoreB: 10, winnerId: null, finished: false,
  };

  it('steps draft → pending → active, passes the turn and sets the next topic', () => {
    expect(advanceTurn(g, 'A', base, 1, 'rain')).toMatchObject({ status: 'pending', turnUserId: 'B', currentTopicId: 'rain' });
    expect(advanceTurn(g, 'B', { ...base, status: 'pending' }, 2, 'rain')).toMatchObject({ status: 'active', turnUserId: 'A' });
  });

  it('banks the next turn of credits for the player who moved, on top of what they saved', () => {
    expect(advanceTurn(g, 'A', base, 1, 'rain')).toMatchObject({ creditsA: 95 + PER_TURN, creditsB: PER_TURN });
    expect(advanceTurn(g, 'B', { ...base, status: 'pending' }, 2, 'rain')).toMatchObject({ creditsA: 95, creditsB: PER_TURN * 2 });
  });

  it('ends after the last turn; the higher score wins and credits are not counted', () => {
    const last = SENTENCE_TILES_TURNS_PER_PLAYER * 2;
    expect(advanceTurn(g, 'B', { ...base, status: 'active' }, last - 1, 'rain')).toMatchObject({ status: 'active', turnUserId: 'A' });
    expect(advanceTurn(g, 'B', { ...base, status: 'active', scoreB: 12 }, last, 'rain')).toMatchObject({
      status: 'finished', turnUserId: null, winnerId: 'B',
    });
    expect(advanceTurn(g, 'A', { ...base, status: 'active' }, last, 'rain').winnerId).toBeNull();
  });
});
