import { describe, expect, it } from 'vitest';
import { DICT_COLS, DICT_LIST_COLS } from '../dal/shared/dictJoin.js';

/**
 * Pins the split between the list and the full dictionary columns
 * (docs/CARD_LIBRARY.md § "What the library read returns"). The library read is unpaged,
 * so a heavy column slipping into the list half costs megabytes per request.
 */
const names = (cols: string): string[] =>
  cols.split(',').map((col) => col.trim().replace(/^de\./, '').replace(/"/g, ''));

const HEAVY = [
  'exampleSentences', 'longDefinition', 'longDefinitionCitations',
  'breakdown', 'breakdownElaboration', 'synonyms',
];

describe('dictionary column lists', () => {
  it('keeps the eip-only columns out of the list read', () => {
    for (const column of HEAVY) expect(names(DICT_LIST_COLS)).not.toContain(column);
  });

  it('keeps every field a card tile, search and sort resolve from', () => {
    expect(names(DICT_LIST_COLS)).toEqual(expect.arrayContaining([
      'definition', 'definitionClusters', 'pronunciation', 'iconId', 'frequencyScore',
    ]));
  });

  it('full columns are the list columns plus the eip-only ones, without repeats', () => {
    const full = names(DICT_COLS);
    expect([...full].sort()).toEqual([...names(DICT_LIST_COLS), ...HEAVY].sort());
    expect(new Set(full).size).toBe(full.length);
  });
});
