import { describe, expect, it } from 'vitest';
import { StickerService } from '../services/StickerService.js';
import type { ICalendarStickersDAL } from '../dal/interfaces/ICalendarStickersDAL.js';
import type { IUserMinutePointsDAL } from '../dal/interfaces/IUserMinutePointsDAL.js';
import type { PlacedSticker } from '../contracts/stickers.js';
import { streakDateOf } from '../utils/streakDate.js';

/**
 * StickerService (docs/CALENDAR_STICKERS.md): what is owed is derived from the day ledger
 * against the placed tier, and a placement is never moved except by an upgrade.
 */

/** In-memory stickers DAL honouring the same compare-and-set as the SQL. */
function memoryStickers(): ICalendarStickersDAL & { rows: PlacedSticker[] } {
  const rows: PlacedSticker[] = [];
  let nextId = 1;
  return {
    rows,
    async listBetween(_u, _l, from, to) { return rows.filter((r) => r.streakDate >= from && r.streakDate <= to); },
    async findFlame(_u, _l, d) { return rows.find((r) => r.streakDate === d && r.kind === 'flame') ?? null; },
    async writeFlame(_u, _l, d, previousTier, p) {
      const cur = rows.find((r) => r.streakDate === d && r.kind === 'flame');
      if (previousTier === null) {
        if (cur) return null;
        const row: PlacedSticker = { id: nextId++, streakDate: d, kind: 'flame', placedAt: new Date().toISOString(), ...p };
        rows.push(row);
        return row;
      }
      if (!cur || cur.tier !== previousTier) return null;
      Object.assign(cur, p);
      return cur;
    },
  };
}

/** Minutes ledger stub: only `getMinutesForDateAndLanguage` is read. */
function ledger(byDate: Record<string, number>): IUserMinutePointsDAL {
  return { getMinutesForDateAndLanguage: async (_u: string, d: string) => byDate[d] ?? 0 } as unknown as IUserMinutePointsDAL;
}

const TZ = 'UTC';
const today = streakDateOf(new Date(), TZ);
const place = { language: 'zh', streakDate: today, kind: 'flame' as const, x: 0.5, y: 0.5, angle: 0, size: 0.4 };

describe('StickerService', () => {
  it('owes nothing under the 3-minute goal', async () => {
    const svc = new StickerService(memoryStickers(), ledger({ [today]: 2 }));
    expect(await svc.listPending('u', 'zh', TZ)).toEqual([]);
  });

  it('skips straight to the earned tier', async () => {
    const svc = new StickerService(memoryStickers(), ledger({ [today]: 12 }));
    expect(await svc.listPending('u', 'zh', TZ)).toEqual([{ streakDate: today, kind: 'flame', tier: 'bright', replacesId: null }]);
  });

  it('places once, then refuses a second placement of the same tier', async () => {
    const svc = new StickerService(memoryStickers(), ledger({ [today]: 5 }));
    const placed = await svc.place('u', place, TZ);
    expect(placed.tier).toBe('lit');
    expect(await svc.listPending('u', 'zh', TZ)).toEqual([]);
    await expect(svc.place('u', { ...place, x: 0.1 }, TZ)).rejects.toThrow(/owed/);
  });

  it('an upgrade replaces the placed flame in place', async () => {
    const dal = memoryStickers();
    const minutes: Record<string, number> = { [today]: 4 };
    const svc = new StickerService(dal, ledger(minutes));
    const lit = await svc.place('u', place, TZ);
    minutes[today] = 25;
    expect(await svc.listPending('u', 'zh', TZ)).toEqual([{ streakDate: today, kind: 'flame', tier: 'blazing', replacesId: lit.id }]);
    const blazing = await svc.place('u', { ...place, x: 0.9, angle: 30 }, TZ);
    expect(blazing).toMatchObject({ id: lit.id, tier: 'blazing', x: 0.9, angle: 30 });
    expect(dal.rows).toHaveLength(1);
  });

  it('rejects a point outside the cell', async () => {
    const svc = new StickerService(memoryStickers(), ledger({ [today]: 5 }));
    await expect(svc.place('u', { ...place, x: 1.2 }, TZ)).rejects.toThrow(/within the cell/);
  });
});
