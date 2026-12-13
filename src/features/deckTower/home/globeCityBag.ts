import { dot, type Vec3 } from "./globeGeometry";

/**
 * globeCityBag.ts — the per-session draw from the home globe's BAG of cities (owner, 2026-12-13:
 * "another tier of cities that will be in a bag and then selected to be shown randomly (but also
 * make sure to not make any area too dense) … all the really major cities should be shown all the
 * time").
 *
 * The labels asset (globe-labels.json, built by scripts/build-globe-surface.sh) holds two city
 * tiers: ALWAYS (the megacities, pinned every session) and the BAG (the other major cities plus a
 * capital for every country). Each session the bag is shuffled and walked once: a bag city is
 * KEPT only if it lies at least CITY_BAG_MIN_SEP_DEG (great-circle) from every always-shown city
 * and at least CITY_BAG_BAG_SEP_DEG from every bag city kept before it (not from the island cities:
 * they are placed last and yield to everything). So the bag adds no more than one pin per
 * ~CITY_BAG_BAG_SEP_DEG, and which neighbour wins (Shanghai's Hangzhou or Nanjing,
 * say) changes from session to session. A bag city closer than that to an always-shown city is
 * kept only in a session where that city yields to it (below; scripts/analyze-globe-city-bag.ts
 * lists them).
 *
 * Before the draw, contestAlwaysCities lets an always-shown city sometimes yield to a bag city
 * fighting it for the same spot (CONTESTED_YIELD_CHANCE), so a never-drawn bag city still shows
 * some sessions; `pinned` is then that session's list (its substitutes taken out of the bag).
 *
 * The draw only chooses WHICH pins exist; the per-frame overlap rule (globeLabels.ts →
 * drawLabels) still hides any label whose box would cover one placed before it, and any city
 * whose pin lands within CITY_PIN_SPACING_PX of a placed city's pin on screen.
 *
 * Layer: feature page logic (src/features/deckTower/home), pure. Used by globeData.ts →
 * buildLabels (both functions) and scripts/analyze-globe-city-bag.ts. Docs: docs/HOME_SCREEN.md § "The globe" →
 * "Labels".
 */

/** The least great-circle distance between a kept bag city and an ALWAYS-shown city, degrees
 *  (~4° ≈ 450 km ≈ 60 px at the globe's ~7.4 km/px; a city label is ~100 px wide, so the overlap
 *  rule still thins). Kept at 4° when the bag was thinned: raising it would only add to the bag
 *  cities a megacity blocks outright (43 at 4°, 87 at 6°). */
export const CITY_BAG_MIN_SEP_DEG = 4;

/** The least great-circle distance between two kept BAG cities, degrees (~7° ≈ 780 km ≈ 105 px).
 *  Raised from 4° to 6° (owner, 2026-12-13: "the cities are a little too dense"), then to 7°
 *  ("a little less dense please"): a session keeps ~90 of the bag instead of ~138, without
 *  blocking any more bag cities outright, since the bag-to-bag spacing only decides which
 *  neighbour wins this session. */
export const CITY_BAG_BAG_SEP_DEG = 7;

/** The chance, per session, that an always-shown city with a RIVAL (a bag city closer than
 *  CITY_BAG_MIN_SEP_DEG) yields its spot to one of them (owner, 2026-12-13: "close proximity
 *  cities (even if theyre major) can sometimes show the other, smaller city if they are fighting
 *  for a spot"). Without it those ~43 bag cities (Dhaka by Kolkata, Shenzhen by Hong Kong,
 *  Brussels by Paris…) could never show. */
export const CONTESTED_YIELD_CHANCE = 1 / 3;

/**
 * This session's pinned cities: `always`, except that each one with rivals in `bag` yields, with
 * CONTESTED_YIELD_CHANCE, to one of them picked at random. A rival qualifies only if it is not
 * also within CITY_BAG_MIN_SEP_DEG of another pinned city (so a yield never packs two pins
 * together) and has not already taken another city's spot. The order is kept, so a substitute is
 * placed with its major city's priority; drawCityBag then runs against the result.
 */
export function contestAlwaysCities<T extends { at: Vec3 }>(always: readonly T[], bag: readonly T[], rand: () => number = Math.random): T[] {
    const minDot = Math.cos((CITY_BAG_MIN_SEP_DEG * Math.PI) / 180);
    const pinned = [...always];
    const taken = new Set<T>();
    for (let i = 0; i < pinned.length; i++) {
        if (rand() >= CONTESTED_YIELD_CHANCE) continue;
        const major = pinned[i];
        const rivals = bag.filter(
            (c) =>
                !taken.has(c) &&
                dot(major.at, c.at) > minDot &&
                pinned.every((p, j) => j === i || dot(p.at, c.at) <= minDot),
        );
        if (rivals.length === 0) continue;
        const rival = rivals[Math.floor(rand() * rivals.length)];
        taken.add(rival);
        pinned[i] = rival;
    }
    return pinned;
}

/**
 * The bag cities kept this session, in the order drawn. `pinned` are the places already pinned
 * (the always-shown cities); `rand` is injectable so a script can draw reproducibly.
 */
export function drawCityBag<T extends { at: Vec3 }>(bag: readonly T[], pinned: readonly Vec3[], rand: () => number = Math.random): T[] {
    const toRad = Math.PI / 180;
    const minDotAlways = Math.cos(CITY_BAG_MIN_SEP_DEG * toRad);
    const minDotBag = Math.cos(CITY_BAG_BAG_SEP_DEG * toRad);
    // Fisher–Yates shuffle of a copy.
    const order = [...bag];
    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    const drawn: T[] = [];
    for (const city of order) {
        // Closer than a separation ⇔ the unit vectors' dot product is above cos(sep).
        if (pinned.some((p) => dot(p, city.at) > minDotAlways)) continue;
        if (drawn.some((d) => dot(d.at, city.at) > minDotBag)) continue;
        drawn.push(city);
    }
    return drawn;
}
