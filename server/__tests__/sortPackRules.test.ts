import { describe, expect, it } from 'vitest';
import { isTooLongForMultiCardPack, MULTI_CARD_PACK_MAX_WORD_CHARS } from '../utils/sortPackRules.js';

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
