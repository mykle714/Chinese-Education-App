// score-globe-orbits.ts — generates the home globe's starting orbits (src/features/deckTower/home/
// globeGeometry.ts → GLOBE_ORBITS; docs/HOME_SCREEN.md § "The globe" → "The spin").
//
// Scores candidate orbits (start, heading) by how many labels SHOW in the spin's first 15 s, with
// td's real camera and rotation (globeCamera, globeRotation) and an approximation of the rest:
//  - the screen: three phone sizes, the point under the platform at an estimated height (UNDER_Y;
//    td's private fitScene places it, ~70 px over the footer); a label counts only if its whole
//    box is on screen above the footer and its place is out of the horizon fade (depth ≥ 0.3);
//  - the labels' boxes: sizes estimated from character counts (globeLabels.ts draws the real ones);
//  - placement: the same no-overlap and city-pin-spacing rules as globeLabels.ts → drawLabels,
//    but re-run greedily every sample (drawLabels decides once per pass, with a look-ahead), so
//    it overcounts a little — fine for RANKING orbits;
//  - "shown": placed for at least MIN_SAMPLES × STEP_MS (1 s) of the first WINDOW_MS.
// Prints the baseline and the best starts at least 30° apart; GLOBE_ORBITS is hand-thinned from
// that list (one or two per region). Re-run when the label set or GLOBE_ARC_DEG changes.
//
// Run from the repo root: server/node_modules/.bin/tsx scripts/score-globe-orbits.ts   (~45 s)
import { makeProjector } from "../src/features/deckTower/iso/geometry";
import { globeCamera, globeRotation, orbitFrame, geoVector, GLOBE_ARC_DEG, dot, type Vec3 } from "../src/features/deckTower/home/globeGeometry";
import labels from "../src/features/deckTower/home/globe-labels.json";

// Screens scored (the platform's exact height on screen is approximated: UNDER_Y).
const SCREENS = [
  { W: 390, H: 844, FOOTER: 90, UNDER_Y: 684 },
  { W: 430, H: 932, FOOTER: 90, UNDER_Y: 742 },
  { W: 390, H: 844, FOOTER: 90, UNDER_Y: 640 },
];
let W = 0, H = 0, FOOTER = 0, UNDER_Y = 0, R = 0, cy = 0;
function applyScreen(s: typeof SCREENS[0]) { ({ W, H, FOOTER, UNDER_Y } = s); R = W / ((GLOBE_ARC_DEG * Math.PI) / 180); cy = UNDER_Y + R * sq * upV2; }
const cam = globeCamera(makeProjector(20));
const sq = cam.scaleY / cam.scaleX;
const upV2 = -dot(cam.down, [0, 0, 1]);
const SPIN_MS = 300000, // mirrors HomeGlobe.tsx → SPIN_PERIOD_MS
      WINDOW_MS = 15000, STEP_MS = 250, MIN_SAMPLES = 4;

type L = { kind: "city" | "country"; p: Vec3; w: number; h: number; ax: number; ay: number; name: string };
const L: L[] = [];
// Placement order as globeData → buildLabels: cities, countries, then the island cities.
const pushPin = ([n, lon, lat, c]: [string, number, number, string]) => {
  const chars = Math.max(n.length, c ? c.length : 0); // the country is on a second line
  const w = 14 + chars * 7.4 + 10;
  L.push({ kind: "city", p: geoVector(lon, lat), w, h: 30, ax: 6, ay: 27, name: n });
};
// Shape of globe-labels.json: pins are [name, lon, lat, country]; countries are [name, lon, lat].
type LabelsJson = { cities: [string, number, number, string][]; countries: [string, number, number][]; islands: [string, number, number, string][] };
const labelsJson = labels as unknown as LabelsJson;
labelsJson.cities.forEach(pushPin);
for (const [n, lon, lat] of labelsJson.countries) {
  const w = n.length * 9.6;
  L.push({ kind: "country", p: geoVector(lon, lat), w, h: 14, ax: w / 2, ay: 7, name: n });
}
labelsJson.islands.forEach(pushPin);
const GAP = 4;
const CITY_PIN_SPACING = 160; // mirrors globeLabels.ts → CITY_PIN_SPACING_PX

export function score(start: [number, number], heading: number, names = false) {
  let total = 0, cities = 0, countries = 0, nm: string[] | undefined;
  for (const sc of SCREENS) { applyScreen(sc); const r = score1(start, heading, names); total += r.score; cities += r.cities; countries += r.countries; nm ??= r.names; }
  const n = SCREENS.length;
  return { score: +(total / n).toFixed(1), cities: +(cities / n).toFixed(1), countries: +(countries / n).toFixed(1), names: nm };
}
function score1(start: [number, number], heading: number, names = false) {
  const orbit = orbitFrame({ start, headingDeg: heading });
  const B = orbit.B;
  const near = L.map((l, i) => i).filter((i) => dot(L[i].p, B) > 0.3);
  const seen = new Map<number, number>();
  for (let t = 0; t <= WINDOW_MS; t += STEP_MS) {
    const f = globeRotation(cam, orbit, (t / SPIN_MS) * 2 * Math.PI);
    const placed: number[][] = [];
    const pins: number[][] = [];
    for (const i of near) {
      const l = L[i];
      const depth = dot(f[0], l.p);
      if (depth < 0.3) continue;
      const x = W / 2 + R * dot(f[1], l.p) - l.ax;
      const y = cy - R * sq * dot(f[2], l.p) - l.ay;
      const b = [x - GAP, y - GAP, x + l.w + GAP, y + l.h + GAP];
      if (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H - FOOTER) continue;
      if (placed.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue;
      const px = x + l.ax, py = y + l.ay;
      if (l.kind === "city" && pins.some(([qx, qy]) => Math.hypot(qx - px, qy - py) < CITY_PIN_SPACING)) continue;
      placed.push(b);
      if (l.kind === "city") pins.push([px, py]);
      seen.set(i, (seen.get(i) ?? 0) + 1);
    }
  }
  const shown = [...seen].filter(([, n]) => n >= MIN_SAMPLES).map(([i]) => i);
  const cities = shown.filter((i) => L[i].kind === "city").length;
  return { score: shown.length, cities, countries: shown.length - cities, names: names ? shown.map((i) => L[i].name) : undefined };
}

const results: { start: [number, number]; heading: number; score: number; cities: number; countries: number }[] = [];
for (let lat = -50; lat <= 66; lat += 4)
  for (let lon = -180; lon < 180; lon += 4)
    for (let h = 0; h < 360; h += 15) {
      const r = score([lon, lat], h);
      if (r.score >= 6) results.push({ start: [lon, lat], heading: h, ...r });
    }
results.sort((a, b) => b.score - a.score || b.cities - a.cities);
// Diverse picks: starts at least 30° apart.
const picks: typeof results = [];
const ang = (a: [number, number], b: [number, number]) => Math.acos(Math.min(1, dot(geoVector(...a), geoVector(...b)))) * 180 / Math.PI;
for (const r of results) {
  if (picks.every((p) => ang(p.start, r.start) > 30)) picks.push(r);
  if (picks.length >= 14) break;
}
console.log("baseline Beijing 95:", score([116.4, 39.9], 95, true));
for (const p of picks) console.log(JSON.stringify(p), score(p.start, p.heading, true).names?.join(", "));
