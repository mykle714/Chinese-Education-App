import { describe, it, expect } from 'vitest';
import { progressBracketFor, PROGRESS_BRACKETS, STREAK_RETENTION_MINUTES } from '../../../server/contracts/wire';
import { figureInkFor, flameToneFor } from '../progressBracket';
import { COLORS } from '../../theme/colors';

// Bracketed progress — docs/MINUTE_POINTS_SYSTEM.md § "Bracketed progress".

describe('progressBracketFor', () => {
  it('puts each boundary in the higher band', () => {
    expect(progressBracketFor(0)).toBe('penalty');
    expect(progressBracketFor(2)).toBe('penalty');
    expect(progressBracketFor(3)).toBe('lit');
    expect(progressBracketFor(9)).toBe('lit');
    expect(progressBracketFor(10)).toBe('bright');
    expect(progressBracketFor(19)).toBe('bright');
    expect(progressBracketFor(20)).toBe('blazing');
    expect(progressBracketFor(59)).toBe('blazing');
    expect(progressBracketFor(60)).toBe('radiant');
    expect(progressBracketFor(500)).toBe('radiant');
  });

  it('treats junk input as an empty day', () => {
    expect(progressBracketFor(NaN)).toBe('penalty');
    expect(progressBracketFor(-5)).toBe('penalty');
  });

  it('starts the lit band at the streak threshold', () => {
    expect(PROGRESS_BRACKETS.find((b) => b.id === 'lit')?.minMinutes).toBe(STREAK_RETENTION_MINUTES);
  });
});

describe('flameToneFor', () => {
  it('splits a 20-minute day into 2 grey, 7 orange, 10 blue and 1 purple minute', () => {
    const tones = Array.from({ length: 20 }, (_, i) => flameToneFor(i + 1));
    expect(tones.filter((t) => t === COLORS.textSecondary)).toHaveLength(2);
    expect(tones.filter((t) => t === COLORS.fireActive)).toHaveLength(7);
    expect(tones.filter((t) => t === COLORS.fireBlue)).toHaveLength(10);
    expect(tones.filter((t) => t === COLORS.firePurple)).toHaveLength(1);
  });

  it('turns gold at the 60th minute', () => {
    const tones = Array.from({ length: 60 }, (_, i) => flameToneFor(i + 1));
    expect(tones.filter((t) => t === COLORS.firePurple)).toHaveLength(40);
    expect(tones.filter((t) => t === COLORS.fireGold)).toHaveLength(1);
  });
});

describe('figureInkFor', () => {
  it('is the flame colour, except gold figures take the bronze rim', () => {
    expect(figureInkFor(20)).toBe(COLORS.firePurple);
    expect(figureInkFor(60)).toBe(COLORS.fireGoldRim);
  });
});
