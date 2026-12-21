import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  barCooldownRemainingMs,
  barReadyAt,
  COOLDOWN_MS_BY_CATEGORY,
  isMarkOnCooldown,
  lastMarkOnBar,
  queueArrivalAt,
  rankCardQueue,
  rankCardQueueCooled,
  RECENT_MARK_WINDOW_MS,
  type RankableCard,
} from '../services/cardQueueRanking.js';
import { sortSeedTypedMarkHistory, SORT_BUCKETS_SEEDED_RESTED } from '../contracts/cooldown.js';
import { barCategory, SORT_BUCKET_CORE_POSITIVES } from '../contracts/mastery.js';
import type { MasteryWorldId, ReviewMark, TypedMarkHistory } from '../contracts/wire.js';

/**
 * PROPERTY-BASED tests for the cooldown clock and the two-tier card queue
 * (`server/contracts/cooldown.ts`, `server/services/cardQueueRanking.ts`;
 * docs/MASTERY_REWORK.md § 6, docs/MEMORY_MAP_GAME.md § 13.1). Rules asserted:
 *   - the clock is per BAR; recognition and production share the know (core) clock;
 *   - remaining cooldown is 0 for a never-marked bar, never negative, never longer than
 *     the bar's band window, and only runs down as time passes;
 *   - `rankCardQueue` (rested) and `rankCardQueueCooled` (still cooling) PARTITION the
 *     cards;
 *   - rested queue = RECENT tier (mark within 30 days, arrival ASC) then STALE tier
 *     (own before lent, then easiest first, unknown ease last); ties keep input order;
 *   - cooled queue = least remaining cooldown first;
 *   - an acp sort seed into a rested bucket is ready exactly `now`.
 */

const NOW = Date.UTC(2026, 11, 20, 12);
const DAY = 86_400_000;
const WORLDS: MasteryWorldId[] = ['core', 'reading', 'writing'];

/** Marks spread over the last ~400 days, so every band's window and the 30-day tier edge occur. */
const markArb = (writing: boolean): fc.Arbitrary<ReviewMark> =>
  fc.record(
    {
      timestamp: fc.integer({ min: -400 * DAY, max: 0 }).map((d) => new Date(NOW + d).toISOString()),
      isCorrect: fc.boolean(),
      ...(writing ? { clockOnly: fc.boolean(), viaWord: fc.boolean() } : {}),
    },
    { requiredKeys: ['timestamp', 'isCorrect'] }
  ) as fc.Arbitrary<ReviewMark>;

const historyArb: fc.Arbitrary<TypedMarkHistory> = fc.record(
  {
    recognition: fc.array(markArb(false), { maxLength: 8 }),
    production: fc.array(markArb(false), { maxLength: 8 }),
    reading: fc.array(markArb(false), { maxLength: 8 }),
    writing: fc.array(markArb(true), { maxLength: 8 }),
  },
  { requiredKeys: [] }
);

interface TestCard extends RankableCard {
  id: number;
}

const cardsArb: fc.Arbitrary<TestCard[]> = fc
  .array(
    fc.record({
      typedMarkHistory: historyArb,
      // A multi-char word's averaged writing mastery sets the WRITING bar's window.
      writingMastery: fc.option(fc.integer({ min: 0, max: 16 }).map((n) => n / 2), { nil: null }),
      difficulty: fc.option(fc.integer({ min: 1, max: 6 }), { nil: null }),
      maxCharStrokeCount: fc.option(fc.integer({ min: 1, max: 30 }), { nil: null }),
      starterPackBucket: fc.constantFrom(null, 'library', 'provisional'),
    }),
    { maxLength: 25 }
  )
  .map((cards) => cards.map((c, id) => ({ ...c, id })));

const worldArb = fc.constantFrom(...WORLDS);
const MAX_WINDOW = Math.max(...Object.values(COOLDOWN_MS_BY_CATEGORY));

describe('cooldown clock properties', () => {
  it('remaining cooldown is 0 with no correct mark, else in [0, the band window]', async () => {
    await fc.assert(
      fc.property(historyArb, worldArb, (h, world) => {
        const remaining = barCooldownRemainingMs(h, world, NOW);
        expect(remaining).toBeGreaterThanOrEqual(0);
        const window = COOLDOWN_MS_BY_CATEGORY[barCategory(h, world)];
        expect(remaining).toBeLessThanOrEqual(window);
        if (barReadyAt(h, world) === null) expect(remaining).toBe(0);
      }),
      { numRuns: 300 }
    );
  });

  it('the clock only runs down: remaining at a later instant is never greater', async () => {
    await fc.assert(
      fc.property(historyArb, worldArb, fc.integer({ min: 0, max: MAX_WINDOW }), (h, world, dt) => {
        const a = barCooldownRemainingMs(h, world, NOW);
        const b = barCooldownRemainingMs(h, world, NOW + dt);
        expect(b).toBeLessThanOrEqual(a);
        expect(b).toBe(Math.max(0, a - dt));
      }),
      { numRuns: 300 }
    );
  });

  it('know merge: a recognition mark and a production mark ask the same clock', async () => {
    await fc.assert(
      fc.property(historyArb, fc.integer({ min: -DAY, max: 200 * DAY }), (h, dt) => {
        const now = NOW + dt;
        expect(isMarkOnCooldown(h, 'recognition', now)).toBe(isMarkOnCooldown(h, 'production', now));
      }),
      { numRuns: 300 }
    );
  });
});

describe('rankCardQueue / rankCardQueueCooled properties', () => {
  it('the rested and cooled queues partition the cards', async () => {
    await fc.assert(
      fc.property(cardsArb, worldArb, (cards, world) => {
        const rested = rankCardQueue(cards, NOW, { world }).map((r) => r.card.id);
        const cooled = rankCardQueueCooled(cards, NOW, { world }).map((c) => c.id);
        expect([...rested, ...cooled].sort((a, b) => a - b)).toEqual(cards.map((c) => c.id));
        for (const id of rested) {
          expect(barCooldownRemainingMs(cards[id].typedMarkHistory, world, NOW, cards[id].writingMastery)).toBe(0);
        }
      }),
      { numRuns: 300 }
    );
  });

  it('rested queue: recent tier (arrival ASC) precedes stale tier (own before lent, easiest first, unknown last)', async () => {
    await fc.assert(
      fc.property(cardsArb, worldArb, (cards, world) => {
        const ranked = rankCardQueue(cards, NOW, { world });
        const isRecent = (c: TestCard) => {
          const last = lastMarkOnBar(c.typedMarkHistory, world);
          return last !== null && last >= NOW - RECENT_MARK_WINDOW_MS;
        };
        const firstStale = ranked.findIndex((r) => !isRecent(r.card));
        const recent = firstStale < 0 ? ranked : ranked.slice(0, firstStale);
        const stale = firstStale < 0 ? [] : ranked.slice(firstStale);
        for (const r of stale) expect(isRecent(r.card)).toBe(false);

        for (const r of ranked) expect(r.readyAt).toBe(queueArrivalAt(r.card.typedMarkHistory, world, r.card.writingMastery));
        for (let i = 1; i < recent.length; i++) {
          expect(recent[i].readyAt).toBeGreaterThanOrEqual(recent[i - 1].readyAt);
          if (recent[i].readyAt === recent[i - 1].readyAt) expect(recent[i].card.id).toBeGreaterThan(recent[i - 1].card.id);
        }

        const lent = (c: TestCard) => c.starterPackBucket === 'provisional';
        const ease = (c: TestCard) => (world === 'writing' ? c.maxCharStrokeCount : c.difficulty) ?? Infinity;
        for (let i = 1; i < stale.length; i++) {
          const a = stale[i - 1].card;
          const b = stale[i].card;
          if (lent(a) !== lent(b)) {
            expect(lent(a)).toBe(false);
            continue;
          }
          expect(ease(b)).toBeGreaterThanOrEqual(ease(a));
          if (ease(a) === ease(b)) expect(b.id).toBeGreaterThan(a.id); // stable: caller order breaks ties
        }
      }),
      { numRuns: 300 }
    );
  });

  it('cooled queue: every card still cooling, least remaining first, ties in caller order', async () => {
    await fc.assert(
      fc.property(cardsArb, worldArb, (cards, world) => {
        const cooled = rankCardQueueCooled(cards, NOW, { world });
        const rem = (c: TestCard) => barCooldownRemainingMs(c.typedMarkHistory, world, NOW, c.writingMastery);
        for (const c of cooled) expect(rem(c)).toBeGreaterThan(0);
        for (let i = 1; i < cooled.length; i++) {
          expect(rem(cooled[i])).toBeGreaterThanOrEqual(rem(cooled[i - 1]));
          if (rem(cooled[i]) === rem(cooled[i - 1])) expect(cooled[i].id).toBeGreaterThan(cooled[i - 1].id);
        }
      }),
      { numRuns: 300 }
    );
  });
});

describe('sortSeedTypedMarkHistory properties', () => {
  const bucketArb = fc.constantFrom(...(Object.keys(SORT_BUCKET_CORE_POSITIVES) as (keyof typeof SORT_BUCKET_CORE_POSITIVES)[]));
  const nowArb = fc.integer({ min: Date.UTC(2024, 0, 1), max: Date.UTC(2032, 0, 1) });

  it('a rested bucket is ready exactly now; any other marked bucket rests its full window', async () => {
    await fc.assert(
      fc.property(bucketArb, nowArb, (bucket, now) => {
        const h = sortSeedTypedMarkHistory(bucket, now);
        const readyAt = barReadyAt(h, 'core');
        if (SORT_BUCKET_CORE_POSITIVES[bucket] === 0) {
          expect(readyAt).toBeNull();
        } else if (SORT_BUCKETS_SEEDED_RESTED.has(bucket)) {
          expect(readyAt).toBe(now);
          expect(barCooldownRemainingMs(h, 'core', now)).toBe(0);
          // Still inside the queue's recent tier, so it "just arrived" rather than being stale.
          expect(lastMarkOnBar(h, 'core')!).toBeGreaterThanOrEqual(now - RECENT_MARK_WINDOW_MS);
        } else {
          expect(barCooldownRemainingMs(h, 'core', now)).toBe(COOLDOWN_MS_BY_CATEGORY[barCategory(h, 'core')]);
        }
      }),
      { numRuns: 200 }
    );
  });
});
