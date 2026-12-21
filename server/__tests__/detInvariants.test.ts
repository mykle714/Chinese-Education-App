/**
 * Unit tests for the det row-invariant contract:
 *   scripts/backfill/shared/lib/detInvariants.js → checkDetRowInvariants
 *
 * The same function gates promotion in scripts/backfill/promote-discoverable.js and
 * scripts/backfill/run-lazy-enrichment.js, and drives the read-only report
 * scripts/backfill/shared/check-det-invariants.js. Pure — no DB.
 * Documented in docs/DEFINITION_CLUSTERS.md § "Row invariants (the promotion contract)".
 *
 * The frequency invariant's REPAIR (reconcileFrequencyScore) is covered by
 * frequencyInvariant.test.ts; this file only covers its DETECTION.
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — plain-JS backfill lib, no type declarations
import { checkDetRowInvariants, DET_INVARIANTS, DET_INVARIANT_COLUMNS } from '../scripts/backfill/shared/lib/detInvariants';

/** A clean multi-char noun row (shaped like dev's 苹果), every invariant satisfied. */
function cleanRow(): Record<string, any> {
  return {
    id: 1,
    word1: '苹果',
    tone: '23',
    numberedPinyin: 'ping2 guo3',
    difficulty: 1,
    frequencyScore: 5,
    definitions: ['apple'],
    partsOfSpeech: ['noun'],
    definitionClusters: [
      { sense: 'apple', reading: 'ping2 guo3', pos: ['noun'], frequencyScore: 5, glosses: ['apple'] },
      { sense: 'Apple Inc.', reading: 'ping2 guo3', pos: ['proper noun'], frequencyScore: 3, glosses: ['Apple (company)'] },
    ],
    longDefinition: [
      { sense: 'apple', pos: 'noun', definition: 'The round, firm fruit with crisp flesh.' },
      { sense: 'Apple Inc.', pos: 'noun', definition: 'The American technology company.' },
    ],
    longDefinitionCitations: [],
    exampleSentences: [
      { sense: 'apple', english: 'This apple is sweet.', foreignText: '这个苹果很甜。', segments: ['这个', '苹果', '很', '甜', '。'] },
    ],
    wordForms: { noun: 'apple', noun_plural: 'apples' },
    breakdown: { 苹: { sense: 'duckweed', definition: 'duckweed' }, 果: { definition: 'fruit' } },
    classifier: ['个'],
    components: null,
  };
}

const codes = (row: any) => checkDetRowInvariants(row).map((v: any) => v.code);

describe('checkDetRowInvariants — clean rows', () => {
  it('a fully-enriched row has no violations', () => {
    expect(checkDetRowInvariants(cleanRow())).toEqual([]);
  });

  it('accepts the documented empty-but-decided values: [] citations, {} wordForms, [] classifier', () => {
    expect(codes({ ...cleanRow(), longDefinitionCitations: [], wordForms: {}, classifier: [] })).toEqual([]);
  });

  it('accepts jsonb delivered as raw JSON text', () => {
    const r = cleanRow();
    for (const k of ['definitions', 'partsOfSpeech', 'definitionClusters', 'longDefinition', 'exampleSentences', 'wordForms', 'breakdown', 'classifier']) {
      r[k] = JSON.stringify(r[k]);
    }
    expect(codes(r)).toEqual([]);
  });

  it('a single-char row needs components (an atomic character stores [])', () => {
    const r = { ...cleanRow(), word1: '人', tone: '2', breakdown: null, components: [] };
    expect(codes(r)).toEqual([]);
    expect(codes({ ...r, components: null })).toEqual(['components.shape']);
  });

  it('classifier is only required on nouns', () => {
    const r = { ...cleanRow(), partsOfSpeech: ['verb'], classifier: null };
    expect(codes(r)).toEqual([]);
  });

  it('cluster pos is an open vocabulary (proper noun, idiom …) and may be null', () => {
    const r = cleanRow();
    r.definitionClusters[1].pos = null;
    expect(codes(r)).toEqual([]);
  });

  it('every DET_INVARIANTS code is unique and DET_INVARIANT_COLUMNS includes word1 + id', () => {
    const all = DET_INVARIANTS.map((d: any) => d.code);
    expect(new Set(all).size).toBe(all.length);
    expect(DET_INVARIANT_COLUMNS).toEqual(expect.arrayContaining(['id', 'word1']));
  });
});

describe('checkDetRowInvariants — completeness', () => {
  it.each([
    ['tone', null, 'tone.missing'],
    ['tone', '2a', 'tone.missing'],
    ['numberedPinyin', '', 'numberedPinyin.missing'],
    ['difficulty', 0, 'difficulty.range'],
    ['difficulty', 7, 'difficulty.range'],
    ['frequencyScore', null, 'frequencyScore.range'],
    ['definitions', [], 'definitions.shape'],
    ['longDefinition', null, 'longDefinition.missing'],
    ['longDefinition', [], 'longDefinition.missing'],
    ['longDefinitionCitations', null, 'longDefinitionCitations.shape'],
    ['longDefinitionCitations', [{ zh: '苹果' }], 'longDefinitionCitations.shape'],
    ['exampleSentences', null, 'exampleSentences.missing'],
    ['wordForms', null, 'wordForms.shape'],
    ['wordForms', [], 'wordForms.shape'],
    ['breakdown', null, 'breakdown.shape'],
    ['breakdown', {}, 'breakdown.shape'],
    ['classifier', null, 'classifier.shape'],
  ])('%s = %j → %s', (col, value, code) => {
    expect(codes({ ...cleanRow(), [col]: value })).toContain(code);
  });

  it('partsOfSpeech must be non-empty, duplicate-free ALLOWED_POS_TAGS', () => {
    expect(codes({ ...cleanRow(), partsOfSpeech: [] })).toContain('partsOfSpeech.shape');
    expect(codes({ ...cleanRow(), partsOfSpeech: ['noun', 'noun'] })).toContain('partsOfSpeech.shape');
    expect(codes({ ...cleanRow(), partsOfSpeech: ['proper noun'] })).toContain('partsOfSpeech.shape');
  });

  it('flags the pre-v14 per-POS longDefinition object as legacy', () => {
    expect(codes({ ...cleanRow(), longDefinition: { noun: 'A fruit.' } })).toEqual(['longDefinition.legacyShape']);
  });

  it('a breakdown key must be a character of the word', () => {
    expect(codes({ ...cleanRow(), breakdown: { 苹: { definition: 'x' }, 梨: { definition: 'pear' } } })).toContain('breakdown.shape');
  });

  it('flags a legacy sentence without segments, and segments that do not spell foreignText', () => {
    const legacy = cleanRow();
    delete legacy.exampleSentences[0].segments;
    expect(codes(legacy)).toContain('exampleSentences.elementShape');
    const torn = cleanRow();
    torn.exampleSentences[0].segments = ['这个', '苹果', '甜', '。'];
    expect(codes(torn)).toEqual(['exampleSentences.segmentsJoin']);
  });

  it('rejects a phrase-bound base', () => {
    expect(codes({ ...cleanRow(), word1: '辈子', tone: '40' })).toContain('boundForm');
  });
});

describe('checkDetRowInvariants — definitionClusters', () => {
  it('flags NULL / empty clusters', () => {
    expect(codes({ ...cleanRow(), definitionClusters: null })).toContain('definitionClusters.missing');
    expect(codes({ ...cleanRow(), definitionClusters: [] })).toContain('definitionClusters.missing');
  });

  it('flags each malformed cluster field', () => {
    const r = cleanRow();
    r.definitionClusters[1] = { sense: 'apple', reading: '', pos: 'noun', frequencyScore: 6, glosses: [] };
    const c = codes(r);
    expect(c).toEqual(expect.arrayContaining([
      'definitionClusters.duplicateSense',
      'definitionClusters.reading',
      'definitionClusters.pos',
      'definitionClusters.frequencyScore',
      'definitionClusters.glosses',
    ]));
  });

  it('a null cluster score (scoring failed) is a violation', () => {
    const r = cleanRow();
    r.definitionClusters[1].frequencyScore = null;
    expect(codes(r)).toContain('definitionClusters.frequencyScore');
  });

  it('a cluster with no sense label is a violation', () => {
    const r = cleanRow();
    r.definitionClusters[1].sense = '  ';
    expect(codes(r)).toContain('definitionClusters.sense');
  });
});

describe('checkDetRowInvariants — cross-column joins', () => {
  it('flags word score ≠ max cluster score (讨论: word 3, only sense 5)', () => {
    expect(codes({ ...cleanRow(), frequencyScore: 3 })).toEqual(['frequencyInvariant']);
  });

  it('flags a long definition keyed to a sense no cluster carries, and a cluster with none', () => {
    const r = cleanRow();
    r.longDefinition[1].sense = 'Apple (company)';
    expect(codes(r)).toEqual(['longDefinition.orphanSense', 'longDefinition.uncoveredSense']);
  });

  it('flags a sentence whose sense is missing or matches no cluster label', () => {
    const r = cleanRow();
    r.exampleSentences[0].sense = 'apple (fruit)';
    expect(codes(r)).toEqual(['exampleSentences.sense']);
    delete r.exampleSentences[0].sense;
    expect(codes(r)).toEqual(['exampleSentences.sense']);
  });
});
