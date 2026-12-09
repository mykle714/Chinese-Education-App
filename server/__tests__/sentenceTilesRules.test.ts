import { describe, expect, it } from 'vitest';
import { ALL_TILES, authoredReading, bagOf, bagWords, coreShare, dealRack, drawWeight, drawWord, refillInPlace, tilePoints } from '../services/sentenceTiles/bag.js';
import { PlayRuleError, lineKey, resolvePlay, scoreLine } from '../services/sentenceTiles/rules.js';
import { advanceTurn } from '../services/SentenceTilesService.js';
import { ZH_TILES } from '../services/sentenceTiles/tileSet.zh.js';
import {
  SENTENCE_TILES_CENTRE as C,
  SENTENCE_TILES_FREE_WORDS,
  SENTENCE_TILES_LONG_LINE_BONUS,
  SENTENCE_TILES_MAX_WORD_CHARS,
  SENTENCE_TILES_RACK_SIZE,
  SENTENCE_TILES_RACK_SPLIT,
  SENTENCE_TILES_TURNS_PER_PLAYER,
} from '../contracts/sentenceTiles.js';
import type { SentenceTilesBoardTile, SentenceTilesRackTile } from '../contracts/sentenceTiles.js';
import type { SentenceTilesGameRow, SentenceTilesGameState } from '../dal/interfaces/ISentenceTilesDAL.js';

/**
 * Sentence Tiles pure logic: the POS bags and racks, placement rules, scoring, endings.
 * Docs: docs/SENTENCE_TILES_GAME.md § "Rules", § "Tiles and the bags".
 */

/** Deterministic RandomInt (a small LCG) so bag tests are reproducible. */
function seeded(seed: number) {
  let s = seed;
  return (max: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s % max;
  };
}

const rack: SentenceTilesRackTile[] = [
  { id: 1, word: '我' }, { id: 2, word: '喜欢' }, { id: 3, word: '你' }, { id: 4, word: '吗' },
];
const tile = (row: number, col: number, word: string, tileId = 90 + row * 13 + col): SentenceTilesBoardTile =>
  ({ row, col, word, tileId, turn: 1 });

describe('POS bags', () => {
  it('sorts every word into its bag by POS, and keeps the free grammar words out', () => {
    expect(bagOf('书')).toBe('noun');
    expect(bagOf('喜欢')).toBe('verb');
    expect(bagOf('很')).toBe('describer'); // adverb
    expect(bagOf('我')).toBe('noun'); // pronouns share the noun bag
    const free = new Set(SENTENCE_TILES_FREE_WORDS.map((f) => f.word));
    for (const bag of ['noun', 'verb', 'describer', 'misc'] as const) {
      expect(bagWords(bag).length).toBeGreaterThan(0);
      expect(bagWords(bag).some((w) => free.has(w))).toBe(false);
    }
  });

  it('never deals a word longer than SENTENCE_TILES_MAX_WORD_CHARS', () => {
    for (const bag of ['noun', 'verb', 'describer', 'misc'] as const) {
      expect(bagWords(bag).every((w) => [...w].length <= SENTENCE_TILES_MAX_WORD_CHARS)).toBe(true);
    }
    // The generated tile set still lists longer words (e.g. 不可能); the bags skip them.
    expect(ZH_TILES.some((t) => [...t.word].length > SENTENCE_TILES_MAX_WORD_CHARS)).toBe(true);
    expect(bagWords('describer')).not.toContain('不可能');
  });

  it('misc deals the hand-authored words, never interjections or particles', () => {
    expect(bagOf('但是')).toBe('misc');
    expect(bagOf('跟')).toBe('misc');
    expect(bagOf('个')).toBe('misc');
    expect(bagWords('misc')).toEqual(expect.arrayContaining(['和', '或者', '还是', '跟', '把', '一', '那个']));
    // Measure words are free tiles since 2026-12-09: never dealt, worth 0.
    for (const w of ['个', '本', '只', '杯', '次', '些']) expect(bagWords('misc')).not.toContain(w);
    expect(tilePoints('个')).toBe(0);
    for (const w of ['你好', '再见', '对了', '有了', '哈哈', '等等']) expect(bagWords('misc')).not.toContain(w);
    // Still known, so a rack dealt before keeps showing and scoring them.
    expect(tilePoints('你好')).toBeGreaterThan(0);
    expect(tilePoints('和')).toBe(4);
    expect(tilePoints('所以')).toBe(8);
  });

  it('deals no bolt-on reply or clause connector (UNDEALT_WORDS), but still scores them', () => {
    const dealt = new Set((['noun', 'verb', 'describer', 'misc'] as const).flatMap((b) => [...bagWords(b)]));
    for (const w of ['对', '谢谢', '没事', '不行', '加油', '行', '算了', '但是', '所以', '然后', '因为', '如果', '而且']) {
      expect(dealt.has(w)).toBe(false);
      expect(tilePoints(w)).toBeGreaterThan(0);
    }
    // Kept by the owner (2026-12-08).
    expect(dealt.has('快点')).toBe(true);
    expect(dealt.has('早')).toBe(true);
  });

  it('authors the reading of hand-added misc words, where det\'s first sense is wrong', () => {
    expect(authoredReading('和')).toEqual({ pinyin: 'hé', definition: 'and (joins nouns)' });
    expect(authoredReading('被')?.definition).toBe('by (passive)');
    expect(authoredReading('是')).toBeNull();
  });

  it('writes authored pinyin one space-separated syllable per character (cpcd splits on spaces)', () => {
    // 'zhǐyào' (no space) once rendered as one blob coloured by the first tone, centred over 只要.
    for (const { word } of ALL_TILES) {
      const pinyin = authoredReading(word)?.pinyin;
      if (pinyin) expect({ word, syllables: pinyin.split(' ').length }).toEqual({ word, syllables: [...word].length });
    }
  });

  it('lets a rack hold any number of conjunctions (no per-rack cap)', () => {
    // rand = total − 1 lands on a bag's last pool entry; for misc that is the last authored word
    // (这个), so this only checks the draw no longer redraws or throws. Tile ids get a counter.
    let nextId = 0;
    const last = (max: number) => (max > 100_000_000 ? nextId++ : max - 1);
    const r = dealRack(new Set(), last);
    const miscSlots = SENTENCE_TILES_RACK_SPLIT.find((s) => s.bag === 'misc')?.count ?? 0;
    expect(r.filter((t) => bagOf(t.word) === 'misc').map((t) => t.word)).toEqual(Array(miscSlots).fill('这个'));
  });

  it('weights easy words above hard ones', () => {
    expect(drawWeight(1)).toBe(10);
    expect(drawWeight(10)).toBe(1);
    // A rand that always returns 0 picks the bag's first word; total - 1 picks its last.
    expect(bagWords('noun')).toContain(drawWord('noun', () => 0));
  });

  it('gives core words the share the old 100-tile bag dealt them per rack', () => {
    expect(coreShare('是')).toBeCloseTo((2 * 12) / 100 / 3); // 8% of verb draws
    expect(coreShare('我')).toBeCloseTo((3 * 12) / 100 / 4); // 9% of noun draws (4 noun slots)
    expect(coreShare('书')).toBe(0); // not core
    expect(coreShare('了')).toBe(0); // free grammar word: in no bag
    // Measured: 是 is ~8% of verb draws.
    let rngState = 7;
    const rand = (max: number) => { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState % max; };
    let hits = 0;
    for (let i = 0; i < 20000; i++) if (drawWord('verb', rand) === '是') hits++;
    expect(hits / 20000).toBeGreaterThan(0.065);
    expect(hits / 20000).toBeLessThan(0.095);
  });

  it('deals a rack in the split order, with unique fresh ids', () => {
    const taken = new Set<number>([5]);
    const rack = dealRack(taken, seeded(9));
    expect(rack).toHaveLength(SENTENCE_TILES_RACK_SIZE);
    const expected = SENTENCE_TILES_RACK_SPLIT.flatMap(({ bag, count }) => Array(count).fill(bag));
    expect(rack.map((t) => bagOf(t.word))).toEqual(expected);
    expect(new Set(rack.map((t) => t.id)).size).toBe(rack.length);
    expect(rack.some((t) => t.id === 5)).toBe(false);
    expect(taken.size).toBe(rack.length + 1);
  });
});

describe('resolvePlay', () => {
  it('accepts an opening line across the centre', () => {
    const r = resolvePlay([], rack, [
      { tileId: 1, row: C, col: C - 1 }, { tileId: 2, row: C, col: C }, { tileId: 3, row: C, col: C + 1 },
    ], 'across', 1);
    expect(r.lineWords).toEqual(['我', '喜欢', '你']);
  });

  it('rejects an opening that misses the centre or is a single tile', () => {
    expect(() => resolvePlay([], rack, [{ tileId: 1, row: 0, col: 0 }, { tileId: 3, row: 0, col: 1 }], 'across', 1))
      .toThrow(PlayRuleError);
    expect(() => resolvePlay([], rack, [{ tileId: 1, row: C, col: C }], 'across', 1)).toThrow(/at least 2/);
  });

  it('extends the line through board tiles and requires touching one', () => {
    const board = [tile(C, C, '我'), tile(C, C + 1, '喜欢')];
    const r = resolvePlay(board, rack, [{ tileId: 3, row: C, col: C + 2 }, { tileId: 4, row: C, col: C + 3 }], 'across', 2);
    expect(r.lineWords).toEqual(['我', '喜欢', '你', '吗']);
    expect(r.line.filter((t) => !t.isNew)).toHaveLength(2);
    expect(() => resolvePlay(board, rack, [{ tileId: 3, row: 0, col: 0 }, { tileId: 4, row: 0, col: 1 }], 'across', 2))
      .toThrow(/through a tile already on the board/);
  });

  it('reads a down line top to bottom through a board tile', () => {
    const board = [tile(C, C, '喜欢')];
    const r = resolvePlay(board, rack, [{ tileId: 1, row: C - 1, col: C }, { tileId: 3, row: C + 1, col: C }], 'down', 2);
    expect(r.lineWords).toEqual(['我', '喜欢', '你']);
  });

  it('rejects gaps, bends, taken squares, foreign and repeated tiles', () => {
    const board = [tile(C, C, '喜欢')];
    expect(() => resolvePlay(board, rack, [{ tileId: 1, row: C, col: C - 2 }, { tileId: 3, row: C, col: C + 1 }], 'across', 2))
      .toThrow(/gap/);
    expect(() => resolvePlay(board, rack, [{ tileId: 1, row: C, col: C - 1 }, { tileId: 3, row: C + 1, col: C }], 'across', 2))
      .toThrow(/straight line/);
    expect(() => resolvePlay(board, rack, [{ tileId: 1, row: C, col: C }], 'across', 2)).toThrow(/taken/);
    expect(() => resolvePlay(board, rack, [{ tileId: 99, row: C, col: C + 1 }], 'across', 2)).toThrow(/not in your rack/);
    expect(() => resolvePlay(board, rack, [{ tileId: 1, row: C, col: C - 1 }, { tileId: 1, row: C, col: C + 1 }], 'across', 2))
      .toThrow(/twice/);
  });
});

describe('resolvePlay — free grammar tiles', () => {
  it('places free words alongside rack tiles, any number of copies', () => {
    const board = [tile(C, C, '我')];
    const r = resolvePlay(board, rack, [
      { tileId: 2, row: C, col: C + 1 }, { freeWord: '了', row: C, col: C + 2 },
      { tileId: 3, row: C, col: C + 3 }, { freeWord: '了', row: C, col: C + 4 },
    ], 'across', 2);
    expect(r.lineWords).toEqual(['我', '喜欢', '了', '你', '了']);
    expect(r.placed.filter((t) => t.tileId === null).map((t) => t.word)).toEqual(['了', '了']);
  });

  it('requires at least one rack tile', () => {
    const board = [tile(C, C, '我'), tile(C, C + 1, '喜欢'), tile(C, C + 2, '你')];
    expect(() => resolvePlay(board, rack, [{ freeWord: '吗', row: C, col: C + 3 }], 'across', 2))
      .toThrow(/at least one tile from your rack/);
  });

  it('refuses a word that is not on the free list, or a placement claiming both', () => {
    const board = [tile(C, C, '我')];
    expect(() => resolvePlay(board, rack, [{ tileId: 2, row: C, col: C + 1 }, { freeWord: '猫', row: C, col: C + 2 }], 'across', 2))
      .toThrow(/Bad placement/);
    expect(() => resolvePlay(board, rack, [{ tileId: 2, freeWord: '了', row: C, col: C + 1 }], 'across', 2))
      .toThrow(/Bad placement/);
  });
});

describe('scoring', () => {
  it('scores free grammar words 0, wherever they sit', () => {
    for (const f of SENTENCE_TILES_FREE_WORDS) expect(tilePoints(f.word)).toBe(0);
    expect(scoreLine(['我', '喜欢', '了'])).toBe(tilePoints('我') + tilePoints('喜欢'));
  });

  it('sums every tile in the line and adds the long-line bonus at 6+', () => {
    const short = ['我', '喜欢', '你'];
    expect(scoreLine(short)).toBe(short.reduce((t, w) => t + tilePoints(w), 0));
    const long = ['我', '很', '喜欢', '你', '的', '书'];
    expect(scoreLine(long)).toBe(long.reduce((t, w) => t + tilePoints(w), 0) + SENTENCE_TILES_LONG_LINE_BONUS);
    expect(lineKey(short)).toBe('我|喜欢|你');
  });
});

describe('advanceTurn', () => {
  const g = { playerAId: 'A', playerBId: 'B' } as SentenceTilesGameRow;
  const base: SentenceTilesGameState = {
    status: 'draft', turnUserId: 'A', board: [], rackA: [{ id: 1, word: '我' }], rackB: [{ id: 2, word: '你' }],
    bag: [], scoreA: 10, scoreB: 10, scorelessTurns: 0, winnerId: null, finished: false,
  };

  it('steps draft → pending → active and passes the turn', () => {
    const afterOpening = advanceTurn(g, 'A', base, null);
    expect(afterOpening).toMatchObject({ status: 'pending', turnUserId: 'B' });
    const afterAccept = advanceTurn(g, 'B', { ...base, status: 'pending' }, null);
    expect(afterAccept).toMatchObject({ status: 'active', turnUserId: 'A' });
  });

  it('ends after the last turn; the higher score wins, racks are not counted', () => {
    const last = SENTENCE_TILES_TURNS_PER_PLAYER * 2;
    expect(advanceTurn(g, 'B', { ...base, status: 'active' }, last - 1)).toMatchObject({ status: 'active', turnUserId: 'A' });
    const done = advanceTurn(g, 'B', { ...base, status: 'active', scoreB: 12 }, last);
    expect(done).toMatchObject({ status: 'finished', turnUserId: null, scoreA: 10, scoreB: 12, winnerId: 'B' });
    expect(advanceTurn(g, 'A', { ...base, status: 'active' }, last).winnerId).toBeNull();
  });

  it('scoreless turns no longer end the game', () => {
    expect(advanceTurn(g, 'B', { ...base, status: 'active', scorelessTurns: 9 }, 5).status).toBe('active');
  });
});

describe('refillInPlace', () => {
  const t = (id: number, word: string): SentenceTilesRackTile => ({ id, word });
  it('refills each slot in place from the bag of the word that left; kept tiles do not move', () => {
    const rack = [t(1, '我'), t(2, '书'), t(3, '他'), t(4, '喜欢')];
    const taken = new Set([1, 2, 3, 4]);
    const out = refillInPlace(rack, new Set([2, 4]), taken, seeded(4));
    expect(out).toHaveLength(4);
    expect(out[0]).toEqual(rack[0]);
    expect(out[2]).toEqual(rack[2]);
    expect(bagOf(out[1].word)).toBe('noun');
    expect(bagOf(out[3].word)).toBe('verb');
    expect([1, 2, 3, 4]).not.toContain(out[1].id);
    expect(out[1].id).not.toBe(out[3].id);
  });
});
