import { describe, expect, it } from 'vitest';
import { StickerService } from '../services/StickerService.js';
import type { ICalendarStickersDAL, OwedStickerRow } from '../dal/interfaces/ICalendarStickersDAL.js';
import type { PlacedSticker } from '../contracts/stickers.js';

/**
 * StickerService (docs/CALENDAR_STICKERS.md § 3b, § 6): an earned sticker is QUEUED in
 * owed_stickers, waits there (never lapsing) until placed, and a placement dequeues it.
 * A placement is never moved except by an upgrade.
 */

type Owed = { streakDate: string; kind: OwedStickerRow['kind']; tier: OwedStickerRow['tier'] };

/** In-memory DAL honouring the same queue upsert, compare-and-set and dequeue as the SQL. */
function memory(): ICalendarStickersDAL & { rows: PlacedSticker[]; owed: Owed[] } {
  const rows: PlacedSticker[] = [];
  const owed: Owed[] = [];
  let nextId = 1;
  const join = (o: Owed): OwedStickerRow => {
    // Like the SQL's LEFT JOIN: only a queued flame joins the day's placed flame.
    const placed = o.kind === 'flame' ? rows.find((r) => r.streakDate === o.streakDate && r.kind === 'flame') : undefined;
    return { ...o, placedId: placed?.id ?? null, placedTier: placed?.tier ?? null };
  };
  return {
    rows,
    owed,
    async listOwed() { return [...owed].sort((a, b) => a.streakDate.localeCompare(b.streakDate)).map(join); },
    async findOwed(_u, _l, d, k) { const o = owed.find((x) => x.streakDate === d && x.kind === k); return o ? join(o) : null; },
    async enqueueOwed(_u, _l, d, kind, tier, order) {
      const cur = owed.find((x) => x.streakDate === d && x.kind === kind);
      if (!cur) { owed.push({ streakDate: d, kind, tier }); return; }
      if (tier && order.indexOf(tier) > (cur.tier ? order.indexOf(cur.tier) : -1)) cur.tier = tier;
    },
    async listBetween(_u, _l, from, to) { return rows.filter((r) => r.streakDate >= from && r.streakDate <= to); },
    async findFlame(_u, _l, d) { return rows.find((r) => r.streakDate === d && r.kind === 'flame') ?? null; },
    async writeTierless(_u, _l, d, kind, p) {
      const i = owed.findIndex((x) => x.streakDate === d && x.kind === kind);
      if (i < 0) return null;
      owed.splice(i, 1);
      const written: PlacedSticker = { id: nextId++, streakDate: d, kind, tier: null, placedAt: new Date().toISOString(), ...p };
      rows.push(written);
      return written;
    },
    async writeFlame(_u, _l, d, previousTier, p) {
      const cur = rows.find((r) => r.streakDate === d && r.kind === 'flame');
      let written: PlacedSticker | null = null;
      if (previousTier === null) {
        if (cur) return null;
        written = { id: nextId++, streakDate: d, kind: 'flame', placedAt: new Date().toISOString(), ...p };
        rows.push(written);
      } else {
        if (!cur || cur.tier !== previousTier) return null;
        written = Object.assign(cur, p);
      }
      const i = owed.findIndex((x) => x.streakDate === d && x.kind === 'flame' && x.tier === p.tier);
      if (i >= 0) owed.splice(i, 1);
      return written;
    },
  };
}

const DAY = '2026-12-13';
const place = { language: 'zh', streakDate: DAY, kind: 'flame' as const, x: 0.5, y: 0.5, angle: 0, size: 0.4 };

describe('StickerService', () => {
  it('queues nothing under the 3-minute goal, or within a bracket', async () => {
    const dal = memory();
    const svc = new StickerService(dal);
    await svc.noteMinutesEarned('u', 'zh', DAY, 1, 2);
    await svc.noteMinutesEarned('u', 'zh', DAY, 4, 5);
    expect(await svc.listPending('u', 'zh')).toEqual([]);
  });

  it('queues the flame when a minute crosses a bracket floor', async () => {
    const svc = new StickerService(memory());
    await svc.noteMinutesEarned('u', 'zh', DAY, 2, 3);
    expect(await svc.listPending('u', 'zh')).toEqual([{ streakDate: DAY, kind: 'flame', tier: 'lit', replacesId: null }]);
  });

  it('an unplaced flame never lapses, and a later bracket raises its queued tier', async () => {
    const svc = new StickerService(memory());
    await svc.noteMinutesEarned('u', 'zh', '2026-01-02', 2, 3);
    await svc.noteMinutesEarned('u', 'zh', '2026-01-02', 9, 10);
    await svc.noteMinutesEarned('u', 'zh', DAY, 2, 3);
    expect((await svc.listPending('u', 'zh')).map((p) => [p.streakDate, p.tier])).toEqual([
      ['2026-01-02', 'bright'],
      [DAY, 'lit'],
    ]);
    await expect(svc.place('u', { ...place, streakDate: '2026-01-02' })).resolves.toMatchObject({ tier: 'bright' });
  });

  it('places once (dequeuing it), then refuses a second placement', async () => {
    const dal = memory();
    const svc = new StickerService(dal);
    await svc.noteMinutesEarned('u', 'zh', DAY, 2, 5);
    expect((await svc.place('u', place)).tier).toBe('lit');
    expect(dal.owed).toEqual([]);
    expect(await svc.listPending('u', 'zh')).toEqual([]);
    await expect(svc.place('u', { ...place, x: 0.1 })).rejects.toThrow(/owed/);
  });

  it('an upgrade replaces the placed flame in place', async () => {
    const dal = memory();
    const svc = new StickerService(dal);
    await svc.noteMinutesEarned('u', 'zh', DAY, 2, 4);
    const lit = await svc.place('u', place);
    await svc.noteMinutesEarned('u', 'zh', DAY, 19, 25);
    expect(await svc.listPending('u', 'zh')).toEqual([{ streakDate: DAY, kind: 'flame', tier: 'blazing', replacesId: lit.id }]);
    const blazing = await svc.place('u', { ...place, x: 0.9, angle: 30 });
    expect(blazing).toMatchObject({ id: lit.id, tier: 'blazing', x: 0.9, angle: 30 });
    expect(dal.rows).toHaveLength(1);
    expect(dal.owed).toEqual([]);
  });

  it('never offers a queued row the placement already covers', async () => {
    const dal = memory();
    const svc = new StickerService(dal);
    await svc.noteMinutesEarned('u', 'zh', DAY, 2, 12);
    await svc.place('u', place);
    dal.owed.push({ streakDate: DAY, kind: 'flame', tier: 'lit' }); // a stale row (a missed dequeue)
    expect(await svc.listPending('u', 'zh')).toEqual([]);
    await expect(svc.place('u', place)).rejects.toThrow(/owed/);
  });

  it('a queued trophy (the arena promotion) places once, beside the day\'s flame', async () => {
    const dal = memory();
    const svc = new StickerService(dal);
    await svc.noteMinutesEarned('u', 'zh', DAY, 2, 3);
    await svc.place('u', place);
    await svc.enqueue('u', 'zh', DAY, 'trophy', null);
    await svc.enqueue('u', 'zh', DAY, 'trophy', null); // a repeat queues nothing more
    expect(await svc.listPending('u', 'zh')).toEqual([{ streakDate: DAY, kind: 'trophy', tier: null, replacesId: null }]);
    const trophy = await svc.place('u', { ...place, kind: 'trophy' });
    expect(trophy).toMatchObject({ kind: 'trophy', tier: null });
    expect(dal.rows.map((r) => r.kind)).toEqual(['flame', 'trophy']);
    await expect(svc.place('u', { ...place, kind: 'trophy' })).rejects.toThrow(/owed/);
  });

  it('rejects a point outside the cell', async () => {
    const svc = new StickerService(memory());
    await svc.noteMinutesEarned('u', 'zh', DAY, 2, 5);
    await expect(svc.place('u', { ...place, x: 1.2 })).rejects.toThrow(/within the cell/);
  });
});
