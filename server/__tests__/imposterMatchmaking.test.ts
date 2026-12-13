import { describe, it, expect } from 'vitest';
import {
  MAX_LEVEL_GAP,
  TARGET_WAIT_MS,
  allowedLevelGap,
  botFillAfterMs,
  DEFAULT_BOT_FILL_AFTER_MS,
  drawTarget,
  foldArrivals,
  formRooms,
  hourOfWeek,
  roomLevel,
  type QueueUnit,
} from '../services/imposter/matchmaking.js';
import {
  checkEmittedWord,
  checkGuess,
  chatDraftMentionsTarget,
  warningPhrasesFromGlosses,
} from '../contracts/imposter.js';
import type { ImposterObject } from '../services/imposter/objectList.zh.js';

/** Imposter matchmaking + the shared word rules (docs/IMPOSTER_GAME.md § 2b, § 2f, § 3, § 4a). */

function solo(id: string, level: number, joinedAt: number): QueueUnit {
  return { unitId: `solo:${id}`, playerIds: [id], levels: [level], anchorLevel: level, joinedAt };
}

describe('allowedLevelGap', () => {
  it('starts at 0 and is "any level" by the target wait', () => {
    expect(allowedLevelGap(0, 0, 6)).toBe(0);
    expect(allowedLevelGap(TARGET_WAIT_MS, 100, 6)).toBe(MAX_LEVEL_GAP);
  });
  it('widens faster when the slot is thin than when it is busy', () => {
    expect(allowedLevelGap(12_000, 0, 6)).toBeGreaterThan(allowedLevelGap(12_000, 60, 6));
  });
});

describe('formRooms', () => {
  it('forms a full room of compatible levels, oldest first', () => {
    const units = Array.from({ length: 8 }, (_, i) => solo(`u${i}`, 3, i));
    const rooms = formRooms(units, 10, 0, 45_000);
    expect(rooms).toHaveLength(1);
    expect(rooms[0].bots).toBe(0);
    expect(rooms[0].units.map((u) => u.unitId)).toEqual(units.slice(0, 7).map((u) => u.unitId));
  });

  it('keeps far levels apart early, then mixes them once the gap widens', () => {
    const units = [...Array.from({ length: 4 }, (_, i) => solo(`a${i}`, 1, 0)), ...Array.from({ length: 3 }, (_, i) => solo(`b${i}`, 6, 0))];
    expect(formRooms(units, 1_000, 0, 45_000)).toHaveLength(0);
    expect(formRooms(units, TARGET_WAIT_MS, 0, 45_000)).toHaveLength(1);
  });

  it('fills with bots only after the bot-fill threshold', () => {
    const units = [solo('u0', 2, 0), solo('u1', 2, 0)];
    expect(formRooms(units, 44_999, 0, 45_000)).toHaveLength(0);
    const rooms = formRooms(units, 45_000, 0, 45_000);
    expect(rooms).toHaveLength(1);
    expect(rooms[0].bots).toBe(5);
  });

  it('never splits a Play-again group', () => {
    const group: QueueUnit = { unitId: 'room:r', playerIds: ['g1', 'g2', 'g3', 'g4', 'g5'], levels: [2, 2, 2, 2, 2], anchorLevel: 2, joinedAt: 0 };
    const units = [group, solo('s1', 2, 1), solo('s2', 2, 2), solo('s3', 2, 3)];
    const rooms = formRooms(units, 10, 0, 45_000);
    expect(rooms).toHaveLength(1);
    expect(rooms[0].units.map((u) => u.unitId)).toEqual(['room:r', 'solo:s1', 'solo:s2']);
  });
});

describe('room level and the target draw', () => {
  it('rounds the mean of the human levels', () => {
    expect(roomLevel([1, 2, 2])).toBe(2);
    expect(roomLevel([3, 4])).toBe(4);
    expect(roomLevel([])).toBe(1);
  });

  it('draws levels 1 and 2 from one pool', () => {
    const objects: ImposterObject[] = [
      { word: 'A', level: 1, hints: ['x'] },
      { word: 'B', level: 2, hints: ['x'] },
      { word: 'C', level: 3, hints: ['x'] },
    ];
    expect(drawTarget(1, () => 0.99, objects).word).toBe('B');
    expect(drawTarget(2, () => 0, objects).word).toBe('A');
    expect(drawTarget(3, () => 0.5, objects).word).toBe('C');
  });
});

describe('usage history', () => {
  it('slots Monday 00:00 UTC as 0 and Sunday 23:00 as 167', () => {
    expect(hourOfWeek(Date.UTC(2026, 11, 7, 0))).toBe(0); // a Monday
    expect(hourOfWeek(Date.UTC(2026, 11, 13, 23))).toBe(167); // the Sunday after
  });
  it('folds an hour with an EWMA', () => {
    expect(foldArrivals(undefined, 60)).toBe(1);
    expect(foldArrivals(1, 0)).toBeCloseTo(0.7);
  });
  it('reads the bot-fill override', () => {
    expect(botFillAfterMs('5000')).toBe(5000);
    expect(botFillAfterMs(undefined)).toBe(DEFAULT_BOT_FILL_AFTER_MS);
    expect(botFillAfterMs('nope')).toBe(DEFAULT_BOT_FILL_AFTER_MS);
  });
});

describe('emitted-word and guess rules (§ 2b, § 2e)', () => {
  it('applies the zh rules', () => {
    expect(checkEmittedWord('  ', '杯子')).toBe('empty');
    expect(checkEmittedWord('一二三四五', '杯子')).toBe('tooLong');
    expect(checkEmittedWord('cup', '杯子')).toBe('notChinese');
    expect(checkEmittedWord('杯子', '杯子')).toBe('isTarget');
    expect(checkEmittedWord('杯子套', '杯子')).toBe('containsTarget');
    expect(checkEmittedWord('杯', '杯子')).toBeNull();
    // The client checks an imposter's word without the target.
    expect(checkEmittedWord('杯子', null)).toBeNull();
    expect(checkGuess('杯子')).toBeNull();
    expect(checkGuess('一二三四五')).toBe('tooLong');
  });
});

describe('the crew warning (§ 2f)', () => {
  const phrases = warningPhrasesFromGlosses(['cup (for tea)', 'glass', 'Cup']);
  it('strips notes and duplicates', () => {
    expect(phrases).toEqual(['cup', 'glass']);
  });
  it('matches the target or a gloss as whole words, case-insensitively', () => {
    expect(chatDraftMentionsTarget('is it a CUP?', '杯子', phrases)).toBe(true);
    expect(chatDraftMentionsTarget('cupboard', '杯子', phrases)).toBe(false);
    expect(chatDraftMentionsTarget('我的杯子', '杯子', phrases)).toBe(true);
    expect(chatDraftMentionsTarget('hello', '杯子', phrases)).toBe(false);
  });
});
