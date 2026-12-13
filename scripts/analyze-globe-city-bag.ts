// analyze-globe-city-bag.ts — which of the home globe's BAG cities (globe-labels.json → bag;
// src/features/deckTower/home/globeCityBag.ts) can never or only rarely show, because of a
// really major (always-shown) city nearby. docs/HOME_SCREEN.md § "The globe" → "Labels".
//
// A bag city is lost to proximity in two ways:
//  1. CONTESTED: it lies within CITY_BAG_MIN_SEP_DEG of an always-shown city, so it shows only in a
//     session where that city yields its spot (contestAlwaysCities, CONTESTED_YIELD_CHANCE) —
//     the share of sessions is measured by running the real draw many times; 0% = never;
//  2. BOXED OUT: it is drawn, but whenever it is on screen its label box overlaps an always-shown
//     city's (placed before it; globeLabels.ts → drawLabels hides it).
// For (2) the spin is simulated like scripts/score-globe-orbits.ts: every GLOBE_ORBITS preset, a
// full revolution (the path repeats after one), three phone screens, the real camera and rotation,
// label boxes estimated from character counts. Each bag city is tested ALONE against the
// always-shown cities (the other bag cities vary per session; country names and island cities
// are placed after the bag). It also lists
// the bag cities no preset path ever brings on screen.
//
// Run from the repo root: server/node_modules/.bin/tsx scripts/analyze-globe-city-bag.ts   (~10 s)
import { makeProjector } from "../src/features/deckTower/iso/geometry";
import { globeCamera, globeRotation, orbitFrame, geoVector, GLOBE_ARC_DEG, GLOBE_ORBITS, dot, type Vec3 } from "../src/features/deckTower/home/globeGeometry";
import { CITY_BAG_MIN_SEP_DEG, contestAlwaysCities, drawCityBag } from "../src/features/deckTower/home/globeCityBag";
import labels from "../src/features/deckTower/home/globe-labels.json";

type Row = [string, number, number, string];
const asset = labels as unknown as { cities: Row[]; bag: Row[]; islands: Row[]; countries: [string, number, number][] };

const SCREENS = [
  { W: 390, H: 844, FOOTER: 90, UNDER_Y: 684 },
  { W: 430, H: 932, FOOTER: 90, UNDER_Y: 742 },
  { W: 390, H: 844, FOOTER: 90, UNDER_Y: 640 },
];
const cam = globeCamera(makeProjector(20));
const sq = cam.scaleY / cam.scaleX;
const upV2 = -dot(cam.down, [0, 0, 1]);
const SPIN_MS = 240000, STEP_MS = 500, GAP = 4;

type L = { p: Vec3; at: Vec3; w: number; h: number; ax: number; ay: number; name: string; country: string };
const pin = ([n, lon, lat, c]: Row): L => {
  const chars = Math.max(n.length, c ? c.length : 0); // the country is on a second line
  const p = geoVector(lon, lat);
  return { p, at: p, w: 14 + chars * 7.4 + 10, h: 30, ax: 6, ay: 27, name: n, country: c };
};
const always = asset.cities.map(pin);
const bag = asset.bag.map(pin);
const deg = (a: Vec3, b: Vec3) => (Math.acos(Math.min(1, dot(a, b))) * 180) / Math.PI;

// (1) Never drawn.
const fixed = always;
const nearest = (c: L) => fixed.reduce((best, a) => (deg(a.p, c.p) < deg(best.p, c.p) ? a : best));
const neverDrawn = bag.filter((c) => deg(nearest(c).p, c.p) < CITY_BAG_MIN_SEP_DEG);
// How often each bag city is pinned, over SESSIONS runs of the real draw (as globeData.ts →
// buildLabels runs it).
const SESSIONS = 2000;
const shownIn = new Map<L, number>();
for (let k = 0; k < SESSIONS; k++) {
  const pinned = contestAlwaysCities(always, bag);
  const drawn = drawCityBag(bag.filter((c) => !pinned.includes(c)), pinned.map((c) => c.p));
  for (const c of [...pinned, ...drawn]) shownIn.set(c, (shownIn.get(c) ?? 0) + 1);
}
const sessionPct = (c: L) => Math.round((100 * (shownIn.get(c) ?? 0)) / SESSIONS);

// (2) Boxed out: per bag city, samples on screen and samples clear of the labels placed before it.
const onScreen = new Map<L, number>(), clear = new Map<L, number>(), blocker = new Map<L, Map<string, number>>();
for (const s of SCREENS) {
  const R = s.W / ((GLOBE_ARC_DEG * Math.PI) / 180);
  const cy = s.UNDER_Y + R * sq * upV2;
  for (const preset of GLOBE_ORBITS) {
    const orbit = orbitFrame(preset);
    for (let t = 0; t < SPIN_MS; t += STEP_MS) {
      const f = globeRotation(cam, orbit, (t / SPIN_MS) * 2 * Math.PI);
      const box = (l: L) => {
        if (dot(f[0], l.p) < 0.3) return null; // behind, or in the horizon fade
        const x = s.W / 2 + R * dot(f[1], l.p) - l.ax;
        const y = cy - R * sq * dot(f[2], l.p) - l.ay;
        const b = [x - GAP, y - GAP, x + l.w + GAP, y + l.h + GAP];
        return b[0] < 0 || b[2] > s.W || b[1] < 0 || b[3] > s.H - s.FOOTER ? null : b;
      };
      const hit = (b: number[], q: number[]) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1];
      const placed: { b: number[]; name: string }[] = [];
      for (const l of always) {
        const b = box(l);
        if (b && !placed.some((q) => hit(b, q.b))) placed.push({ b, name: l.name });
      }
      for (const c of bag) {
        const b = box(c);
        if (!b) continue;
        onScreen.set(c, (onScreen.get(c) ?? 0) + 1);
        const by = placed.find((q) => hit(b, q.b));
        if (!by) clear.set(c, (clear.get(c) ?? 0) + 1);
        else {
          const m = blocker.get(c) ?? new Map();
          m.set(by.name, (m.get(by.name) ?? 0) + 1);
          blocker.set(c, m);
        }
      }
    }
  }
}
const drawable = bag.filter((c) => !neverDrawn.includes(c));
const top = (c: L) => [...(blocker.get(c) ?? new Map())].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
const pct = (c: L) => Math.round((100 * (clear.get(c) ?? 0)) / (onScreen.get(c) ?? 1));

console.log(`bag: ${bag.length} cities; separation ${CITY_BAG_MIN_SEP_DEG}°\n`);
console.log(`1. CONTESTED (within ${CITY_BAG_MIN_SEP_DEG}° of an always-shown city; % of sessions pinned): ${neverDrawn.length}`);
for (const c of neverDrawn) console.log(`   ${c.name} (${c.country}) — ${deg(nearest(c).p, c.p).toFixed(1)}° from ${nearest(c).name}, ${sessionPct(c)}%`);
console.log(`   never pinned: ${neverDrawn.filter((c) => !shownIn.has(c)).map((c) => c.name).join(", ") || "none"}`);
const boxedOut = drawable.filter((c) => onScreen.has(c) && pct(c) === 0);
console.log(`\n2. BOXED OUT (drawn, but always covered when on a preset path): ${boxedOut.length}`);
for (const c of boxedOut) console.log(`   ${c.name} (${c.country}) — by ${top(c)}`);
const rarely = drawable.filter((c) => onScreen.has(c) && pct(c) > 0 && pct(c) < 25);
console.log(`\n3. RARELY CLEAR (< 25% of its on-screen time): ${rarely.length}`);
for (const c of rarely) console.log(`   ${c.name} (${c.country}) — ${pct(c)}% clear, mostly by ${top(c)}`);
const offPath = drawable.filter((c) => !onScreen.has(c));
console.log(`\n4. ON NO PRESET PATH (never on screen, whatever the draw): ${offPath.length}`);
console.log(`   ${offPath.map((c) => c.name).join(", ")}`);
