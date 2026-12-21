import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  bucketCandidates,
  chunk,
  clusterBucket,
  commonGeoPrefix,
  orderByLocality,
} from '../services/arenaClustering.js';
import type { ArenaCandidate } from '../dal/interfaces/IArenaDAL.js';
import { ARENA_SIZE } from '../contracts/wire.js';

/**
 * PROPERTY-BASED tests for arena formation's sort-and-chunk
 * (`server/services/arenaClustering.ts`; docs/ARENA_FEATURE.md § 5). Rules asserted:
 *   - (timezone, division) is a HARD partition — `bucketCandidates`.
 *   - every candidate is seated exactly once; a swap moves, it never drops.
 *   - "fill each arena to 25 with humans before opening the next" (§ 5.4).
 *   - "Determinism: total. Same candidates → same arenas" (§ 5.1), whatever order the
 *     DAL hands them over in.
 *   - location-less candidates form their own group after the located ones (§ 5.2a).
 *   - Q18: the same human never appears twice on one board (when there is another
 *     board to move them to — a lone chunk is a documented, tested exception).
 */

const GEO_ALPHABET = '0123456789bcdefghjkmnpqrstuvwxyz'.split('');
const geoCellArb = fc
  .array(fc.constantFrom(...GEO_ALPHABET.slice(0, 4)), { minLength: 5, maxLength: 5 })
  .map((cs) => cs.join(''));
const TIMEZONES = ['UTC', 'Asia/Shanghai', 'America/New_York'];

/**
 * A population of users, each holding 1 or 2 memberships (zh and/or es). Both of a
 * user's memberships share ONE geoCell — `users."geoCell"` is per user (§ 5.2), which
 * is what makes the duplicate-human pass necessary in the first place.
 */
function populationArb(opts: { minUsers: number; maxUsers: number; oneBucket: boolean }) {
  return fc
    .array(
      fc.record({
        geoCell: fc.option(geoCellArb, { nil: null, freq: 4 }),
        languages: fc.constantFrom(['zh'], ['es'], ['zh', 'es']),
        timezone: opts.oneBucket ? fc.constant('UTC') : fc.constantFrom(...TIMEZONES),
        division: opts.oneBucket ? fc.constant(1) : fc.integer({ min: 1, max: 3 }),
      }),
      { minLength: opts.minUsers, maxLength: opts.maxUsers }
    )
    .map((users) =>
      users.flatMap((u, i): ArenaCandidate[] =>
        u.languages.map((language) => ({
          userId: `u${String(i).padStart(3, '0')}`,
          language,
          division: u.division,
          timezone: u.timezone,
          geoCell: u.geoCell,
          optInWeek: '2026-12-15',
        }))
      )
    );
}

/** A membership's identity: one per (user, language). */
const key = (c: ArenaCandidate) => `${c.userId}/${c.language}`;

describe('bucketCandidates properties', () => {
  it('partitions candidates: each in exactly one bucket, each bucket one (timezone, division)', async () => {
    await fc.assert(
      fc.property(populationArb({ minUsers: 0, maxUsers: 60, oneBucket: false }), (cands) => {
        const buckets = bucketCandidates(cands);
        expect(buckets.flatMap((b) => b.candidates).map(key).sort()).toEqual(cands.map(key).sort());
        const seen = new Set<string>();
        for (const b of buckets) {
          const id = `${b.timezone}|${b.division}`;
          expect(seen.has(id)).toBe(false);
          seen.add(id);
          for (const c of b.candidates) {
            expect(c.timezone).toBe(b.timezone);
            expect(c.division).toBe(b.division);
          }
        }
      }),
      { numRuns: 200 }
    );
  });
});

describe('orderByLocality properties', () => {
  it('located members come first, sorted by (geoCell, userId); location-less after, by userId', async () => {
    await fc.assert(
      fc.property(populationArb({ minUsers: 0, maxUsers: 40, oneBucket: true }), (cands) => {
        const ordered = orderByLocality(cands);
        expect(ordered.map(key).sort()).toEqual(cands.map(key).sort());
        const firstUnlocated = ordered.findIndex((c) => !c.geoCell);
        if (firstUnlocated >= 0) for (const c of ordered.slice(firstUnlocated)) expect(c.geoCell).toBeNull();
        for (let i = 1; i < ordered.length; i++) {
          const a = ordered[i - 1];
          const b = ordered[i];
          if (a.geoCell && b.geoCell) {
            expect(a.geoCell < b.geoCell || (a.geoCell === b.geoCell && a.userId <= b.userId)).toBe(true);
          } else if (!a.geoCell && !b.geoCell) {
            expect(a.userId <= b.userId).toBe(true);
          }
        }
      }),
      { numRuns: 200 }
    );
  });
});

describe('clusterBucket properties', () => {
  const bucketArb = populationArb({ minUsers: 0, maxUsers: 80, oneBucket: true }).map((candidates) => ({
    timezone: 'UTC',
    division: 1,
    candidates,
  }));

  it('seats every candidate exactly once', async () => {
    await fc.assert(
      fc.property(bucketArb, (bucket) => {
        const seated = clusterBucket({ ...bucket, candidates: [...bucket.candidates] }).flat();
        expect(seated.map(key).sort()).toEqual(bucket.candidates.map(key).sort());
      }),
      { numRuns: 200 }
    );
  });

  it('fills each arena to 25 before opening the next: all full except a non-empty last one', async () => {
    await fc.assert(
      fc.property(bucketArb, (bucket) => {
        const arenas = clusterBucket({ ...bucket, candidates: [...bucket.candidates] });
        expect(arenas.length).toBe(Math.ceil(bucket.candidates.length / ARENA_SIZE));
        arenas.forEach((a, i) => {
          if (i < arenas.length - 1) expect(a.length).toBe(ARENA_SIZE);
          else {
            expect(a.length).toBeGreaterThan(0);
            expect(a.length).toBeLessThanOrEqual(ARENA_SIZE);
          }
        });
      }),
      { numRuns: 200 }
    );
  });

  it('is deterministic in the input order: any shuffle seats the same humans together', async () => {
    await fc.assert(
      fc.property(
        bucketArb.chain((b) => fc.tuple(fc.constant(b), fc.shuffledSubarray(b.candidates, { minLength: b.candidates.length }))),
        ([bucket, shuffled]) => {
          // Compared by userId per arena: a user's two memberships are indistinguishable
          // to the sort (same geoCell, same userId), so WHICH language of theirs moves in
          // a Q18 swap may follow the input order — who sits with whom may not.
          const seat = (cands: ArenaCandidate[]) =>
            clusterBucket({ ...bucket, candidates: cands }).map((a) => a.map((c) => c.userId).sort());
          expect(seat([...shuffled])).toEqual(seat([...bucket.candidates]));
        }
      ),
      { numRuns: 200 }
    );
  });

  // Q18 — "May the same human appear twice on one board: No — forbidden".
  //
  // Whether that is even POSSIBLE depends on the chunk sizes, which § 5.4 fixes
  // ("fill each arena to 25 before opening the next"). A bilingual user needs seats in
  // two different arenas, so with chunk sizes fixed a duplicate-free seating exists iff
  //   #bilingual users ≤ #memberships − 25   (the seats outside the one full arena)
  // (Gale–Ryser with every user's demand ≤ 2). Stated under that precondition, the
  // repair pass always succeeds:
  it('Q18: whenever a duplicate-free seating exists at these chunk sizes, the pass finds it', async () => {
    await fc.assert(
      fc.property(populationArb({ minUsers: 13, maxUsers: 70, oneBucket: true }), (candidates) => {
        const bilingual = new Set(
          candidates.filter((c, i) => candidates.findIndex((d) => d.userId === c.userId) !== i).map((c) => c.userId)
        ).size;
        fc.pre(candidates.length > ARENA_SIZE && bilingual <= candidates.length - ARENA_SIZE);
        for (const a of clusterBucket({ timezone: 'UTC', division: 1, candidates })) {
          const ids = a.map((c) => c.userId);
          expect(new Set(ids).size).toBe(ids.length);
        }
      }),
      { numRuns: 300 }
    );
  });

  // ⚠️ SPEC CONFLICT (it.fails): unconditionally, Q18 does NOT hold — it collides with
  // § 5.4's fill-to-25 rule whenever the bucket's short LAST arena has fewer seats than
  // there are bilingual users in the bucket. The lone-chunk case (≤ 25 memberships) is
  // the documented, tested face of this (arenaClustering.test.ts → "leaves a lone chunk
  // alone"); this is the same thing with 2+ chunks, which the docs do not mention.
  // Minimal counterexample: 24 users without a location, 2 of them bilingual → 26
  // memberships → arenas of 25 + 1. The 1-seat arena can take only one of the two
  // duplicates out, so one learner meets themselves. `separateDuplicateHumans` is not
  // at fault (see the property above); the fix is a policy choice — let the last two
  // arenas rebalance (e.g. 24 + 2) or seat the leftover duplicate in a new arena.
  it.fails('Q18 (unconditional): with 2+ arenas, no human sits on the same board twice', async () => {
    await fc.assert(
      fc.property(
        populationArb({ minUsers: 13, maxUsers: 40, oneBucket: true }).filter((c) => c.length > ARENA_SIZE),
        (candidates) => {
          for (const a of clusterBucket({ timezone: 'UTC', division: 1, candidates })) {
            const ids = a.map((c) => c.userId);
            expect(new Set(ids).size).toBe(ids.length);
          }
        }
      ),
      { numRuns: 300 }
    );
  });

  it('Q18 counterexample, pinned: 26 memberships (2 bilingual users) → one self-meeting', () => {
    const candidates: ArenaCandidate[] = [];
    for (let i = 0; i < 24; i++) {
      for (const language of i < 2 ? ['zh', 'es'] : ['zh']) {
        candidates.push({
          userId: `u${String(i).padStart(2, '0')}`,
          language,
          division: 1,
          timezone: 'UTC',
          geoCell: null,
          optInWeek: '2026-12-15',
        });
      }
    }
    const arenas = clusterBucket({ timezone: 'UTC', division: 1, candidates });
    expect(arenas.map((a) => a.length)).toEqual([25, 1]);
    const dupes = arenas[0].length - new Set(arenas[0].map((c) => c.userId)).size;
    // Documents CURRENT behaviour. Flip to `toBe(0)` once the policy is decided.
    expect(dupes).toBe(1);
  });
});

describe('commonGeoPrefix properties', () => {
  it('is a prefix of every located member’s cell, and cannot be extended', async () => {
    await fc.assert(
      fc.property(populationArb({ minUsers: 0, maxUsers: 30, oneBucket: true }), (members) => {
        const prefix = commonGeoPrefix(members);
        const cells = members.map((m) => m.geoCell).filter((c): c is string => !!c);
        if (prefix === null) {
          // Null means no located member, or no shared first character.
          if (cells.length > 0) expect(new Set(cells.map((c) => c[0])).size).toBeGreaterThan(1);
          return;
        }
        for (const c of cells) expect(c.startsWith(prefix)).toBe(true);
        const next = cells[0][prefix.length];
        if (next !== undefined) expect(cells.every((c) => c[prefix.length] === next)).toBe(false);
      }),
      { numRuns: 200 }
    );
  });
});

describe('chunk properties', () => {
  it('concatenating the chunks gives back the ordered list', async () => {
    await fc.assert(
      fc.property(populationArb({ minUsers: 0, maxUsers: 80, oneBucket: true }), (cands) => {
        expect(chunk(cands).flat()).toEqual(cands);
      }),
      { numRuns: 100 }
    );
  });
});
