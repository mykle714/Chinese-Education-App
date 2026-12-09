import { describe, expect, it } from 'vitest';
import { parseVerdictText } from '../services/sentenceTiles/sentenceJudge.js';

/**
 * Sentence Tiles judge v4: parsing the structured answer into stored verdict fields
 * (`reason`, `naturalPhrasing`, `grammarTip`). Docs: docs/SENTENCE_TILES_GAME.md § 4.
 */
describe('parseVerdictText', () => {
  const json = (o: object) => JSON.stringify(o);

  it('keeps all three feedback fields of a full answer', () => {
    expect(
      parseVerdictText(json({ legal: true, reason: 'I like eating.', natural: '我喜欢吃饭', tip: 'Add 了 after 吃 — 我吃了饭.', tipWord: '了' }), '我喜欢吃')
    ).toEqual({ legal: true, reason: 'I like eating.', naturalPhrasing: '我喜欢吃饭', grammarTip: 'Add 了 after 吃 — 我吃了饭.' });
  });

  it('turns empty strings into null', () => {
    expect(parseVerdictText(json({ legal: false, reason: 'A fragment.', natural: '  ', tip: '' }))).toEqual({
      legal: false, reason: 'A fragment.', naturalPhrasing: null, grammarTip: null,
    });
  });

  it('drops a natural phrasing that only repeats the line (punctuation aside)', () => {
    expect(parseVerdictText(json({ legal: true, reason: 'x', natural: '你好，我很好。', tip: '' }), '你好我很好')?.naturalPhrasing).toBeNull();
  });

  it('drops a natural phrasing with no Chinese in it', () => {
    expect(parseVerdictText(json({ legal: true, reason: 'x', natural: 'I am fine', tip: '' }))?.naturalPhrasing).toBeNull();
  });

  it('tolerates a pre-v4 answer with no natural / tip fields', () => {
    expect(parseVerdictText(json({ legal: true, reason: 'Hello.' }))).toEqual({
      legal: true, reason: 'Hello.', naturalPhrasing: null, grammarTip: null,
    });
  });

  it('caps runaway lengths', () => {
    const v = parseVerdictText(json({ legal: true, reason: 'r'.repeat(999), natural: '好'.repeat(999), tip: '了' + 't'.repeat(999), tipWord: '了' }));
    expect(v?.reason).toHaveLength(300);
    expect(v?.naturalPhrasing).toHaveLength(60);
    expect(v?.grammarTip).toHaveLength(200);
  });

  it('drops a tip that is not about a free grammar word', () => {
    const tip = (t: object) => parseVerdictText(json({ legal: true, reason: 'x', natural: '', ...t }))?.grammarTip;
    // 非常 is a normal tile, never free (很 was the example until it became free, 2026-12-09).
    expect(tip({ tip: 'Add 非常 before 有趣 — 他同意了的地方非常有趣.', tipWord: '' })).toBeNull();
    expect(tip({ tip: 'Add 非常 before 有趣.', tipWord: '非常' })).toBeNull();
    expect(tip({ tip: 'Add 吗 at the end.', tipWord: '了' })).toBeNull(); // names a different word
    expect(tip({ tip: 'Add 吗 at the end.' })).toBeNull(); // pre-v5 answer: no tipWord
    expect(tip({ tip: 'Add 吗 at the end.', tipWord: '吗' })).toBe('Add 吗 at the end.');
  });

  it('returns null (nothing decided) for bad JSON or a missing verdict', () => {
    expect(parseVerdictText('not json')).toBeNull();
    expect(parseVerdictText(json({ reason: 'no verdict' }))).toBeNull();
    expect(parseVerdictText('null')).toBeNull();
  });
});
