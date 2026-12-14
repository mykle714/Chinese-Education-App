import { describe, expect, it } from 'vitest';
import { isTooLongForMultiCardPack, MULTI_CARD_PACK_MAX_WORD_CHARS, isExcludedFromAcp, acpExcludedWords } from '../utils/sortPackRules.js';

// The short-word rule for multi-card sort packs (server/utils/sortPackRules.ts).
describe('isTooLongForMultiCardPack', () => {
  it('allows zh words up to the cap', () => {
    expect(MULTI_CARD_PACK_MAX_WORD_CHARS).toBe(2);
    expect(isTooLongForMultiCardPack('酷', 'zh')).toBe(false);
    expect(isTooLongForMultiCardPack('咖啡', 'zh')).toBe(false);
  });

  it('rejects zh words of 3+ characters', () => {
    expect(isTooLongForMultiCardPack('巧克力', 'zh')).toBe(true);
    expect(isTooLongForMultiCardPack('什么时候', 'zh')).toBe(true);
  });

  it('counts by code point (an astral hanzi is one character)', () => {
    expect(isTooLongForMultiCardPack('𠀀好', 'zh')).toBe(false);
  });

  it('does not apply to Spanish', () => {
    expect(isTooLongForMultiCardPack('chocolate', 'es')).toBe(false);
  });
});

describe('ACP_EXCLUDED_WORDS', () => {
  it('excludes grammatical words whose dd is jargon', () => {
    expect(isExcludedFromAcp('吗', 'zh')).toBe(true);
    expect(isExcludedFromAcp('儿', 'zh')).toBe(true);
    expect(acpExcludedWords('zh')).toContain('了');
  });

  it('does not exclude ordinary words, or words in another language', () => {
    expect(isExcludedFromAcp('土豆', 'zh')).toBe(false);
    expect(isExcludedFromAcp('吗', 'es')).toBe(false);
    expect(acpExcludedWords('es')).toEqual([]);
  });

  it('is not fooled by inherited object keys', () => {
    expect(isExcludedFromAcp('constructor', 'zh')).toBe(false);
    expect(isExcludedFromAcp('toString', 'zz')).toBe(false);
  });
});
