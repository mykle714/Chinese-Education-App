/**
 * superposition.test.ts — the deal's word picking (server/contracts/superposition.ts,
 * docs/SUPERPOSITION_GAME.md § Deal).
 */
import { describe, expect, it, vi } from 'vitest';
import { pickSuperpositionWords, type SuperpositionCandidate } from '../contracts/superposition.js';

const word = (entryKey: string, over: Partial<SuperpositionCandidate> = {}): SuperpositionCandidate => ({
  entryKey, pinyin: null, definition: null, cooled: false, preferred: false, ...over,
});
const charsOf = (picked: SuperpositionCandidate[]) => picked.flatMap((w) => Array.from(w.entryKey));

describe('pickSuperpositionWords', () => {
  it('builds exactly four distinct characters from mixed lengths', () => {
    const picked = pickSuperpositionWords([word('天气'), word('人'), word('水'), word('大学生'), word('图书馆里'), word('山')]);
    expect(charsOf(picked)).toHaveLength(4);
    expect(new Set(charsOf(picked)).size).toBe(4);
  });

  it('accepts one four-character word', () => {
    expect(pickSuperpositionWords([word('图书馆里')]).map((w) => w.entryKey)).toEqual(['图书馆里']);
  });

  it('refuses a word that repeats a character, and overlap between words', () => {
    const picked = pickSuperpositionWords([word('谢谢'), word('天气'), word('气温')]);
    expect(picked.map((w) => w.entryKey).includes('谢谢')).toBe(false);
    expect(new Set(charsOf(picked)).size).toBe(charsOf(picked).length);
  });

  it('refuses a one-stroke character, which would start finished', () => {
    expect(pickSuperpositionWords([word('一起'), word('天气')]).map((w) => w.entryKey)).toEqual(['天气']);
  });

  it('draws fresh preferred words first and cooled ones last', () => {
    const picked = pickSuperpositionWords([
      word('天气', { cooled: true, preferred: true }),
      word('人民', { preferred: true }),
      word('山水'),
      word('学生', { cooled: true }),
    ]);
    expect(picked.map((w) => w.entryKey)).toEqual(['人民', '山水']);
  });

  it('returns the fullest board when four characters cannot be reached', () => {
    expect(charsOf(pickSuperpositionWords([word('天气'), word('人')]))).toHaveLength(3);
  });
});

describe('SuperpositionService.deal — lent words', () => {
  it('flags a word lent to fill the board, and only that word', async () => {
    const { SuperpositionService } = await import('../services/SuperpositionService.js');
    // The learner owns 大学 (two characters); the board needs four, so 2 more are lent.
    const own = { id: 1, entryKey: '大学', pinyin: 'dà xué', definition: 'university', definitionClusters: null, selectedSense: null, lent: false };
    const lent = { id: 2, entryKey: '朋友', pinyin: 'péng you', definition: 'friend', definitionClusters: null, selectedSense: null, lent: true };
    const dal = {
      findCandidateWords: vi.fn(async (_userId: string, extraIds: number[]) => (extraIds.includes(2) ? [own, lent] : [own])),
      findCandidateCharacters: vi.fn(async () => []),
      ensureCharacterRows: vi.fn(async (_userId: string, chars: string[]) => new Map(chars.map((c, i) => [c, 100 + i]))),
      findSuperpositionGroups: vi.fn(async () => new Map()),
    };
    const lending = { acquireLentCards: vi.fn(async () => ({ lentIds: [2] })) };
    const service = new SuperpositionService(dal as never, lending as never, () => 0.5);

    const words = await service.deal('user-1');

    expect(lending.acquireLentCards).toHaveBeenCalledWith('user-1', 'zh', 2);
    expect(words.find((w) => w.entryKey === '朋友')?.lent).toBe(true);
    // Sent only when true: the learner's own word carries no `lent` key at all.
    expect('lent' in (words.find((w) => w.entryKey === '大学') ?? {})).toBe(false);
  });
});
