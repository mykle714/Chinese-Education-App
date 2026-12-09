import { geoArea } from "d3-geo";
import type { Polygon, Position } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
// The atlas file's URL only (a string): the file itself is emitted as a static asset.
import atlasUrl from "./countries-50m-s25.json?url";
import { boundingCap, geoVector, type GlobeCap } from "./globeGeometry";

/**
 * globeData — the home globe's country shapes, loaded on demand (docs/HOME_SCREEN.md § "The
 * globe" → "The data").
 *
 * Natural Earth's 1:50m admin-0 countries, simplified to 25% of their vertices
 * (`countries-50m-s25.json`, ~280 KB raw, ~97 KB gzipped, ~25k vertices drawn; owner, 2026-12-08:
 * "I like s12", then 2026-12-09, after s12 looked sharp and smoothing it looked unnatural: "can we
 * go to s25 now then"), turned into
 * GeoJSON by `topojson-client`. A GENERATED file, made from
 * `world-atlas/countries-50m.json` with topojson-simplify:
 *     npx -p topojson-simplify@3.0.3 toposimplify -S 0.25 -o countries-50m-s25.json \
 *         node_modules/world-atlas/countries-50m.json
 * Spherical weights (`-S`) and no filter, deliberately: it only drops points from the shared
 * arcs, so every ring keeps its winding and every polygon survives (the smallest states, e.g.
 * Vatican or the Marshall Islands, collapse to zero area and draw nothing). Do NOT use
 * mapshaper: its planar simplify flipped rings straddling ±180° (Wrangel Island then covered
 * the whole sea) and dropped Antarctica's pole-wrapping polygon.
 * Neither sits in the app's main bundle: the atlas is a static ASSET (Vite `?url`), fetched and
 * `JSON.parse`d (far cheaper than evaluating it as a JS module), and `topojson-client` is a
 * dynamic import. Both load the first time the home stage mounts (under the launch cover on a
 * cold start) and are kept for the session (`loadGlobeData` caches its promise). A static file,
 * not a server API call, so it does not go through src/api/http.ts.
 *
 * Every country is split into its POLYGONS (a MultiPolygon's islands and exclaves one by one),
 * because HomeGlobe culls and draws per polygon: France's mainland and French Guiana are far
 * apart, and one cap round both would never cull. Each polygon carries:
 *  - `geometry`: the GeoJSON polygon d3-geo fills;
 *  - `rings`: its rings as flat xyz unit-vector triples (closing vertex included), which
 *    HomeGlobe rotates itself to draw the outlines;
 *  - `cap`: a cap round all its vertices, for culling.
 *
 * Winding: world-atlas (and so the simplified file) follows d3's convention — exterior rings run
 * CLOCKWISE as projected (y down), holes anticlockwise — which d3-geo's clipping relies on.
 *
 * Layer: feature page logic (src/features/deckTower/home). Used by HomeGlobe.tsx.
 * Depends on: globeGeometry.ts. Docs: docs/HOME_SCREEN.md § "The globe".
 */

export interface GlobePolygon {
    geometry: Polygon;
    rings: Float64Array[];
    cap: GlobeCap;
}

export interface GlobeData {
    polygons: GlobePolygon[];
}

/**
 * Below this many steradians a ring counts as COLLAPSED (~0.04 km²; the smallest real polygon in
 * the unsimplified 50m atlas is far above it).
 */
const COLLAPSED_SR = 1e-9;

/**
 * Whether the simplify squashed `ring` to (near-)zero area — an island reduced to its arc's two
 * endpoints, or a sliver folded back on itself. d3-geo cannot tell the inside of such a ring from
 * its outside: its clipping then sometimes treats the polygon as covering the whole view and
 * emits the full clip rectangle, which joins the land's path and, under the nonzero fill, blanks
 * out every other country (owner, 2026-12-09: "weird clipping … to a lot of ocean").
 * A zero-area ring measures ≈ 0 or ≈ 4π depending on rounding, so both ends count.
 */
function isCollapsed(ring: Position[]): boolean {
    const a = geoArea({ type: "Polygon", coordinates: [ring] });
    return a < COLLAPSED_SR || a > 4 * Math.PI - COLLAPSED_SR;
}

/** One ring of [lon, lat] positions as flat xyz unit-vector triples. */
function ringVectors(ring: number[][]): Float64Array {
    const out = new Float64Array(ring.length * 3);
    ring.forEach(([lon, lat], i) => out.set(geoVector(lon, lat), i * 3));
    return out;
}

async function buildGlobeData(): Promise<GlobeData> {
    const [topo, res] = await Promise.all([import("topojson-client"), fetch(atlasUrl)]);
    if (!res.ok) throw new Error(`world atlas: HTTP ${res.status}`);
    // The TopoJSON shape world-atlas documents (kept by the simplify): one `countries` collection.
    const atlas = (await res.json()) as Topology<{ countries: GeometryCollection }>;
    const countries = atlas.objects.countries;
    const collection = topo.feature(atlas, countries);
    const polygons: GlobePolygon[] = [];
    collection.features.forEach((f) => {
        const g = f.geometry;
        if (!g) return;
        const parts = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
        for (const raw of parts) {
            // A collapsed exterior drops the polygon (it draws nothing anyway); a collapsed hole
            // drops just the hole. ~670 of s25's 1,616 polygons are collapsed islands; 942 remain.
            if (raw.length === 0 || isCollapsed(raw[0])) continue;
            const coordinates = raw.filter((ring, i) => i === 0 || !isCollapsed(ring));
            const rings = coordinates.map((r) => ringVectors(r as number[][]));
            if (rings.length === 0 || rings[0].length < 9) continue;
            polygons.push({ geometry: { type: "Polygon", coordinates }, rings, cap: boundingCap(rings[0]) });
        }
    });
    return { polygons };
}

let cached: Promise<GlobeData> | null = null;

/** The globe's data, loaded once per session. A failed load is forgotten, so the next mount retries. */
export function loadGlobeData(): Promise<GlobeData> {
    if (!cached) {
        cached = buildGlobeData().catch((err) => {
            cached = null;
            throw err;
        });
    }
    return cached;
}
